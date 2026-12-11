# -*- coding: utf-8 -*-
"""天级合并：把「一个整点槽」的采集结果折进「一天一份」的 raw。

磁盘上从此只有这三份，不再出现 <date>_<HHMM>-<HHMM>/ 目录与窗口归档：

    out/raw/<date>/<cluster>.json         env 记录（按 env_id 合并去重）
    out/raw/<date>/_capacity.json         容量快照（按 cluster + snapshot_time 累加）
    out/raw/<date>/_day.json              天级聚合归档（schema resource-day/1）

两个关键取舍
------------
1. 容量快照必须「累加」而不是覆盖：掉卡监控是逐帧比对 node_cards 的变化，
   每个槽都覆盖写 _capacity.json 就只剩最后一帧，掉卡永远看不出来。
2. env 记录按 env_id 合并，字段取「更完整的那份」（created_at 取最早、
   expires_at 取最晚、卡数取最大、node_ip 取非空），这样项目维度跨槽统计
   才等价于原来「跨窗口合并」的口径，但文件只留一份。

折库收尾会再对每个日期用 raw「重折」一遍集群占用（refold_clusters_from_raw）：
槽失败会让存活集冷启、逐槽折叠漏计跨槽 pod，raw 是跨槽合并的完整记录，
重折后天级的 occupied_card_hours / totals_by_hour 才与社区、机型口径一致。

重折前先跑 carry_forward：把前 CARRY_BACK_DAYS 天里仍未结束的 pod 复制进当天 raw，
让当天 raw 自包含跨天 pod；pod 真正结束时由 reconcile_release 把真实 expires_at
回填到它跨天的每一份历史副本，保证每一天的区间裁剪都精确。
"""
import datetime as dt
import glob
import json
import os
import shutil

import paths
import rawio

CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc
SLOT_MINUTES = 30
HOURS = 24


def parse_ts(value):
    if not value:
        return None
    txt = str(value).strip().replace("Z", "+00:00")
    try:
        ts = dt.datetime.fromisoformat(txt)
    except ValueError:
        return None
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=UTC)
    return ts.astimezone(UTC)


def hour_interval(day, h):
    start = dt.datetime(day.year, day.month, day.day, tzinfo=CST) + dt.timedelta(hours=h)
    return start, start + dt.timedelta(hours=1)


def overlap_seconds(a0, a1, b0, b1):
    lo = max(a0, b0)
    hi = min(a1, b1)
    return max(0.0, (hi - lo).total_seconds())


def env_id(env):
    """env 的去重键：优先 env_id，兜底 name+created_at。"""
    for key in ("env_id", "id", "name"):
        val = env.get(key)
        if val:
            return str(val)
    return "%s|%s" % (env.get("created_at"), env.get("cluster"))


def env_cards(env):
    """申请卡数：先累加 resource_summary.devices[].npu，为 0 才回退 npu_list 长度。"""
    total = 0
    for dev in (env.get("resource_summary") or {}).get("devices") or []:
        try:
            total += int(dev.get("npu") or 0)
        except (TypeError, ValueError):
            pass
    if total == 0:
        total = len(env.get("npu_list") or [])
    return total


TERMINAL_STATUS = {"released", "expired", "rejected", "failed", "deleted"}


def env_status(env):
    return str(env.get("status") or "").strip().lower()


def _absorb(base, new):
    """把 new 里更完整的信息吸收进 base（原地改，不新增记录）。"""
    if not (base.get("node_ip") or "").strip() and (new.get("node_ip") or "").strip():
        base["node_ip"] = new["node_ip"]
    bc, nc = parse_ts(base.get("created_at")), parse_ts(new.get("created_at"))
    if nc and (bc is None or nc < bc):
        base["created_at"] = new.get("created_at")
    be, ne = parse_ts(base.get("expires_at")), parse_ts(new.get("expires_at"))
    if env_status(new) in TERMINAL_STATUS and env_status(base) not in TERMINAL_STATUS:
        # 结束态优先：状态和真实结束时间整体取 new，避免被创建时的 TTL / 空值盖住
        base["status"] = new.get("status")
        if ne is not None:
            base["expires_at"] = new.get("expires_at")
    elif ne and (be is None or ne > be):
        base["expires_at"] = new.get("expires_at")
    if not (base.get("extend_env_comments") or {}) and (new.get("extend_env_comments") or {}):
        base["extend_env_comments"] = new["extend_env_comments"]
    # 申请卡数取最大：整块换 resource_summary，保证「卡数」和 devices 明细自洽
    if env_cards(new) > env_cards(base):
        for key in ("resource_summary", "npu_list"):
            if new.get(key) is not None:
                base[key] = new[key]


def merge_env_rows(path, rows):
    """把一批 env 记录合并进天级 raw 文件，返回 (新增条数, 合并后总条数)。"""
    existing = rawio.load_rows(path) if os.path.exists(path) else []
    index = {}
    for i, env in enumerate(existing):
        index.setdefault(env_id(env), i)
    added = 0
    for env in rows:
        key = env_id(env)
        i = index.get(key)
        if i is None:
            index[key] = len(existing)
            existing.append(env)
            added += 1
        else:
            _absorb(existing[i], env)
    rawio.write_rows(path, existing)
    return added, len(existing)


def capacity_latest(snaps):
    """每个集群最新一帧快照：{cluster: {total_cards, used_cards, snapshot_time, status}}。"""
    out = {}
    for snap in snaps or []:
        name = (snap.get("cluster") or "").strip()
        if not name:
            continue
        cur = out.get(name)
        if cur is None or str(snap.get("snapshot_time") or "") > str(cur.get("snapshot_time") or ""):
            out[name] = {
                "total_cards": snap.get("total_cards"),
                "used_cards": snap.get("used_cards"),
                "snapshot_time": snap.get("snapshot_time"),
                "status": snap.get("status"),
            }
    return out


def merge_capacity(path, doc):
    """容量快照累加：按 (cluster, snapshot_time) 去重，返回 (总帧数, 每集群最新帧)。"""
    old = {}
    if os.path.exists(path):
        try:
            old = rawio.load_json(path) or {}
        except (ValueError, OSError):
            old = {}
    frames = {}
    for snap in (old.get("snapshots") or []) + ((doc or {}).get("snapshots") or []):
        name = (snap.get("cluster") or "").strip()
        stamp = (snap.get("snapshot_time") or "").strip()
        if not name or not stamp:
            continue
        frames[(name, stamp)] = snap
    snaps = [frames[k] for k in sorted(frames)]
    out = {
        "count": len(snaps),
        "snapshots": snaps,
        "merged_at": dt.datetime.now(CST).isoformat(timespec="seconds"),
    }
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(out, fp, ensure_ascii=False, indent=2)
        fp.write("\n")
    return len(snaps), capacity_latest(snaps)


def hour_coverage(slots, date_str):
    """一天里每个小时被槽覆盖的秒数（多槽不重叠，重叠部分按并集截到 3600）。"""
    day = dt.date.fromisoformat(date_str)
    cov = [0.0] * HOURS
    for slot in slots or []:
        a = parse_ts(slot.get("start_cst"))
        b = parse_ts(slot.get("end_cst"))
        if not a or not b or b <= a:
            continue
        for h in range(HOURS):
            h0, h1 = hour_interval(day, h)
            cov[h] += overlap_seconds(a, b, h0, h1)
    return [min(v, 3600.0) for v in cov]


def new_day(date_str):
    return {
        "schema": "resource-day/1",
        "date": date_str,
        "window": {
            "start_utc": None, "end_utc": None,
            "start_cst": None, "end_cst": None,
            "hours": 0.0, "slots": [], "last_minutes": None,
        },
        "capacity": {"total_cards": 0, "total_card_hours": 0.0, "clusters": {}},
        "heatmap": {
            "hours": ["%02d" % h for h in range(HOURS)],
            "clusters": [],
            "totals_by_hour": [0.0] * HOURS,
            "totals_avg_by_hour": [None] * HOURS,
            "hour_coverage_seconds": [0.0] * HOURS,
            "occupied_card_hours": 0.0,
            "capacity_card_hours": 0.0,
            "avg_occupied_cards": None,
            "utilization": None,
        },
        "meta": {
            "source": "pod-history-api",
            "match_mode": "created+released(delta)",
            "fetch_mode": "per-cluster-delta",
            "slots_merged": 0,
            "sources": {},
            "failed": [],
            "generated_at": None,
            "card_hours_formula": "Σ over pods: cards × overlap(pod, slot window) seconds / 3600",
        },
    }


def _blank_row(name):
    return {
        "cluster": name,
        "total_cards": None,
        "used_cards_now": None,
        "capacity_card_hours": None,
        "occupied_card_hours": 0.0,
        "occupied_by_hour": [0.0] * HOURS,
        "occupied_avg_by_hour": [None] * HOURS,
        "coverage_seconds": [0.0] * HOURS,
        "pods": 0,
        "pods_with_cards": 0,
        "status": "ok",
    }


def recompute(day, date_str):
    """按「槽并集覆盖秒数 + 各小时占用卡时」重算所有派生字段。"""
    hm = day["heatmap"]
    slots = day["window"]["slots"]
    cov = hour_coverage(slots, date_str)
    hm["hour_coverage_seconds"] = [round(v, 1) for v in cov]

    rows = hm["clusters"]
    for r in rows:
        occ = [round(float(v or 0.0), 3) for v in (r.get("occupied_by_hour") or [0.0] * HOURS)]
        if len(occ) < HOURS:
            occ += [0.0] * (HOURS - len(occ))
        r["occupied_by_hour"] = occ[:HOURS]
        r["occupied_card_hours"] = round(sum(r["occupied_by_hour"]), 3)
        r["coverage_seconds"] = [round(v, 1) for v in cov]
        r["occupied_avg_by_hour"] = [
            round(r["occupied_by_hour"][h] / (cov[h] / 3600.0), 2) if cov[h] > 0 else None
            for h in range(HOURS)
        ]

    totals = [round(sum(r["occupied_by_hour"][h] for r in rows), 3) for h in range(HOURS)]
    hm["totals_by_hour"] = totals
    hm["totals_avg_by_hour"] = [
        round(totals[h] / (cov[h] / 3600.0), 2) if cov[h] > 0 else None for h in range(HOURS)
    ]

    cap_total = sum((r.get("total_cards") or 0) for r in rows)
    covered = sum(cov) / 3600.0
    occupied = sum(totals)
    hm["occupied_card_hours"] = round(occupied, 3)
    hm["capacity_card_hours"] = round(cap_total * covered, 3)
    hm["avg_occupied_cards"] = round(occupied / covered, 2) if covered > 0 else None
    hm["utilization"] = (round(occupied / hm["capacity_card_hours"], 6)
                         if hm["capacity_card_hours"] else None)
    day["capacity"]["total_cards"] = cap_total
    day["capacity"]["total_card_hours"] = hm["capacity_card_hours"]

    if slots:
        starts = sorted(s["start_cst"] for s in slots)
        ends = sorted(s["end_cst"] for s in slots)
        day["window"]["start_cst"] = starts[0]
        day["window"]["end_cst"] = ends[-1]
        day["window"]["start_utc"] = parse_ts(starts[0]).strftime("%Y-%m-%dT%H:%M:%SZ")
        day["window"]["end_utc"] = parse_ts(ends[-1]).strftime("%Y-%m-%dT%H:%M:%SZ")
        day["window"]["hours"] = round(covered, 3)
    return day


def _cluster_hours_from_raw_rows(rows, day_start, day_end):
    """raw env 记录 → 该集群「裁剪到当天」的每小时占用卡时[24]。"""
    envs = {}
    for env in rows:
        if not (env.get("node_ip") or "").strip():
            continue
        c = env_cards(env)
        if c <= 0:
            continue
        key = env_id(env)
        created = parse_ts(env.get("created_at"))
        expires = parse_ts(env.get("expires_at"))
        rec = envs.get(key)
        if rec is None:
            envs[key] = [created, expires, c]
        else:
            if created and (rec[0] is None or created < rec[0]):
                rec[0] = created
            if expires and (rec[1] is None or expires > rec[1]):
                rec[1] = expires
            if c > rec[2]:
                rec[2] = c
    hours = [0.0] * HOURS
    for created, expires, c in envs.values():
        if created is None:
            continue
        a = max(created, day_start)
        b = min(expires or day_end, day_end)
        if b <= a:
            continue
        cur = a
        while cur < b:
            local = cur.astimezone(CST)
            he = (local.replace(minute=0, second=0, microsecond=0)
                  + dt.timedelta(hours=1)).astimezone(UTC)
            se = min(b, he)
            if se <= cur:
                break
            hours[local.hour] += c * (se - cur).total_seconds() / 3600.0
            cur = se
    return [round(v, 3) for v in hours]


def refold_clusters_from_raw(day, date_str, raw_dir):
    """用 raw/<date>/<cluster>.json 重算各集群 occupied_by_hour（裁剪到当天采集窗口）。

    逐槽折叠在「某槽失败→存活集冷启」时会漏掉仍在存活的跨槽 pod，天级占用会偏低；
    raw 是跨槽合并的完整记录（released 记录带真实 created/expires），这里按与出包
    一致的「按 env_id 合并 + 区间裁剪」口径重算，使 KPI 口径（totals_by_hour）
    与社区/机型口径（projects/pools）一致。只重算已有集群行，raw 缺文件的保持原值。

    区间取「当天槽并集」[window.start_cst, window.end_cst]，与 emit 的 collect_projects
    完全一致；窗口缺失时退回整天 [00:00, 24:00)。
    """
    day_dir = os.path.join(raw_dir, date_str)
    win = day.get("window") or {}
    a_ts = parse_ts(win.get("start_cst"))
    b_ts = parse_ts(win.get("end_cst"))
    if a_ts and b_ts and b_ts > a_ts:
        day_start, day_end = a_ts, b_ts
    else:
        y, m, d = (int(x) for x in date_str.split("-"))
        day_start = dt.datetime(y, m, d, tzinfo=CST).astimezone(UTC)
        day_end = day_start + dt.timedelta(days=1)
    changed = 0
    for row in day["heatmap"]["clusters"]:
        name = (row.get("cluster") or "").strip()
        if not name:
            continue
        path = os.path.join(day_dir, name + ".json")
        if not os.path.isfile(path):
            continue
        row["occupied_by_hour"] = _cluster_hours_from_raw_rows(
            rawio.load_rows(path), day_start, day_end)
        changed += 1
    return changed


def write_day(day_path, day):
    os.makedirs(os.path.dirname(day_path), exist_ok=True)
    with open(day_path, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(day, fp, ensure_ascii=False, indent=2)
        fp.write("\n")


CARRY_BACK_DAYS = 3       # 往前几天找「仍未结束」的 pod 复制到今天
RECONCILE_MAX_DAYS = 14   # 结束回填最多往前扫几天


def _day_start_utc(date_str):
    y, m, d = (int(x) for x in date_str.split("-"))
    return dt.datetime(y, m, d, tzinfo=CST).astimezone(UTC)


def carry_forward(raw_dir, date_str, back_days=CARRY_BACK_DAYS):
    """把前若干天里「仍未结束」的 pod 复制进 date_str 的 raw，返回新增条数。

    未结束 = expires_at 为空，或 expires_at 晚于当天 00:00（CST）。这样当天 raw
    自包含跨天 pod，按天统计（集群 / 社区 / 机型）都能算到它；按天区间裁剪时
    昨天开始、今天仍在跑的会从今天 00:00 起算。已存在的记录不动（merge_env_rows
    按 env_id 去重，且 _absorb 不会把已知的 expires 覆盖成空）。
    """
    day_start = _day_start_utc(date_str)
    day_dir = os.path.join(raw_dir, date_str)
    base = dt.date.fromisoformat(date_str)
    added = 0
    for k in range(1, back_days + 1):
        src_date = (base - dt.timedelta(days=k)).isoformat()
        src_dir = os.path.join(raw_dir, src_date)
        if not os.path.isdir(src_dir):
            continue
        for fp in rawio.raw_files(src_dir):
            clu = cluster_of(fp)
            carriers = []
            for env in rawio.load_rows(fp):
                if not (env.get("node_ip") or "").strip():
                    continue
                if env_status(env) in TERMINAL_STATUS:
                    continue  # 已经是结束态，不再向后 carry
                exp = parse_ts(env.get("expires_at"))
                if exp is not None and exp <= day_start:
                    continue  # 前一天内就已结束，不带进今天
                e = dict(env)
                e["carried_from"] = src_date
                carriers.append(e)
            if carriers:
                n, _tot = merge_env_rows(os.path.join(day_dir, clu + ".json"), carriers)
                added += n
    return added


def reconcile_release(raw_dir, cluster, rows, max_days=RECONCILE_MAX_DAYS):
    """把结束记录的真实 expires_at 和结束状态回填到它出现过的每一天，返回改动文件数。

    之前只回填 [创建日, 结束日] 区间。逆序回填时，结束日之后的那天会用旧存活集
    写进一份「active 且无 expires」的脏副本，它不在区间内永远修不到；carry_forward
    又按「expires 为空 = 未结束」把它逐日复制，最后表现成永不结束。
    现在改为从创建日一直扫到当天（上限 max_days 天），命中 env_id 的副本统一补
    真实结束时间和结束状态。
    """
    today = dt.datetime.now(CST).date()
    targets = {}
    for env in rows:
        cre = parse_ts(env.get("created_at"))
        exp = parse_ts(env.get("expires_at"))
        if cre is None or exp is None:
            continue
        key = env_id(env)
        d, n = cre.astimezone(CST).date(), 0
        while d <= today and n <= max_days:
            targets.setdefault(d.isoformat(), {})[key] = (env.get("expires_at"), env.get("status"))
            d += dt.timedelta(days=1)
            n += 1
    changed = 0
    for date_str, mapping in targets.items():
        p = os.path.join(raw_dir, date_str, cluster + ".json")
        if not os.path.isfile(p):
            continue
        recs = rawio.load_rows(p)
        hit = False
        for env in recs:
            tgt = mapping.get(env_id(env))
            if not tgt:
                continue
            exp_s, st = tgt
            if env.get("expires_at") != exp_s:
                env["expires_at"] = exp_s
                hit = True
            if st and env.get("status") != st:
                env["status"] = st
                hit = True
        if hit:
            rawio.write_rows(p, recs)
            changed += 1
    return changed


def load_day(path):
    """读天级归档；不是「天级槽归档」格式（老窗口文件 / 老 merged 文件）时返回 None。"""
    if not os.path.isfile(path):
        return None
    try:
        with open(path, encoding="utf-8") as fp:
            doc = json.load(fp)
    except (ValueError, OSError):
        return None
    if doc.get("schema") != "resource-day/1":
        return None
    if not (doc.get("window") or {}).get("slots"):
        return None
    return doc


def fold_archive(day_path, date_str, win, cap_latest=None):
    """把一个槽的窗口归档折进天级归档（占用相加、覆盖取槽并集、卡数取最新帧）。"""
    day = load_day(day_path) or new_day(date_str)
    hm = day["heatmap"]

    # 1) 槽登记（同一槽重复采只留一条）
    slots = {(s["start_cst"], s["end_cst"]): s for s in day["window"]["slots"]}
    for s in (win.get("window") or {}).get("slots") or [{
            "start_cst": (win.get("window") or {}).get("start_cst"),
            "end_cst": (win.get("window") or {}).get("end_cst")}]:
        if s.get("start_cst") and s.get("end_cst"):
            slots[(s["start_cst"], s["end_cst"])] = {
                "start_cst": s["start_cst"], "end_cst": s["end_cst"],
                "hours": s.get("hours"),
            }
    day["window"]["slots"] = sorted(slots.values(), key=lambda s: s["start_cst"])

    # 2) 每个集群的每小时占用累加
    rows = {r["cluster"]: r for r in hm["clusters"]}
    for row in (win.get("heatmap") or {}).get("clusters") or []:
        name = row.get("cluster")
        if not name:
            continue
        tgt = rows.get(name)
        if tgt is None:
            tgt = _blank_row(name)
            rows[name] = tgt
            hm["clusters"].append(tgt)
        src = row.get("occupied_by_hour") or []
        for h in range(HOURS):
            tgt["occupied_by_hour"][h] += float(src[h] or 0.0) if h < len(src) else 0.0
        # pods 只是展示用的近似值（同一 env 会在多个槽重复出现），取各槽最大值
        tgt["pods"] = max(tgt.get("pods") or 0, row.get("pods") or 0)
        tgt["pods_with_cards"] = max(tgt.get("pods_with_cards") or 0, row.get("pods_with_cards") or 0)
        if row.get("total_cards") is not None:
            tgt["total_cards"] = row.get("total_cards")
        if row.get("used_cards_now") is not None:
            tgt["used_cards_now"] = row.get("used_cards_now")

    # 3) 卡数以「最新一帧快照」为准（回填是乱序的，不能按折叠顺序覆盖）
    cap_clusters = day["capacity"].setdefault("clusters", {})
    for name, cap in (cap_latest or {}).items():
        prev = cap_clusters.get(name) or {}
        if (not prev.get("snapshot_time")
                or str(cap.get("snapshot_time") or "") >= str(prev.get("snapshot_time") or "")):
            cap_clusters[name] = {
                "total_cards": cap.get("total_cards"),
                "used_cards_now": cap.get("used_cards"),
                "snapshot_time": cap.get("snapshot_time"),
            }
    for name, cap in cap_clusters.items():
        row = rows.get(name)
        if row is not None and cap.get("total_cards") is not None:
            row["total_cards"] = cap["total_cards"]
            row["used_cards_now"] = cap.get("used_cards_now")

    # 4) meta 记账
    meta = day["meta"]
    meta["slots_merged"] = len(day["window"]["slots"])
    for key, val in ((win.get("meta") or {}).get("sources") or {}).items():
        # 槽里记的是 {cluster: "api"|"cache"}，天级按来源名累计次数；也兼容已是计数的写法
        if isinstance(val, int):
            src_name, cnt = key, val
        else:
            src_name, cnt = str(val or "api"), 1
        meta["sources"][src_name] = meta["sources"].get(src_name, 0) + cnt
    for bad in (win.get("meta") or {}).get("failed_clusters") or []:
        item = {"slot": (win.get("window") or {}).get("start_cst"), "cluster": bad}
        if item not in meta["failed"]:
            meta["failed"].append(item)
    meta["generated_at"] = dt.datetime.now(CST).isoformat(timespec="seconds")

    recompute(day, date_str)
    write_day(day_path, day)
    return day


def cluster_of(path):
    """<cluster>.json / <cluster>.json.gz → <cluster>"""
    base = os.path.basename(path)
    for suf in (".json.gz", ".json"):
        if base.endswith(suf):
            return base[:-len(suf)]
    return base


def fold_stage(stage_root, raw_dir=None, prune=True, refold=True):
    """把 staging 下每个槽目录折进天级（串行，避免并发写同一份天级文件）。

    槽目录约定：<cluster>.json / _capacity.json / _window.json

    折完后（refold=True）对每个受影响的日期先 carry_forward 把前若干天仍未结束的
    pod 复制进当天 raw，再用 raw「重算」一遍集群占用：
    槽失败会让存活集冷启、逐槽折叠漏计跨槽 pod，raw 是跨槽合并的完整记录，
    重算后 KPI 口径才与社区/机型口径一致。
    """
    raw_dir = raw_dir or paths.RAW_DIR
    if not os.path.isdir(stage_root):
        return []
    done = []
    for slot_dir in sorted(d for d in glob.glob(os.path.join(stage_root, "*")) if os.path.isdir(d)):
        wp = os.path.join(slot_dir, "_window.json")
        if not os.path.isfile(wp):
            continue
        win = rawio.load_json(wp)
        date_str = win.get("date") or (win.get("window") or {}).get("start_cst", "")[:10]
        if not date_str:
            continue
        day_raw = os.path.join(raw_dir, date_str)
        for fp in rawio.raw_files(slot_dir):
            merge_env_rows(os.path.join(day_raw, cluster_of(fp) + ".json"), rawio.load_rows(fp))
        cap_latest = None
        cp = os.path.join(slot_dir, "_capacity.json")
        if os.path.isfile(cp):
            _n, cap_latest = merge_capacity(os.path.join(day_raw, "_capacity.json"),
                                            rawio.load_json(cp))
        day_path = os.path.join(raw_dir, date_str, "_day.json")
        fold_archive(day_path, date_str, win, cap_latest)
        if prune:
            shutil.rmtree(slot_dir, ignore_errors=True)
        done.append(date_str)

    if refold:
        for date_str in sorted(set(done)):
            day_path = os.path.join(raw_dir, date_str, "_day.json")
            day = load_day(day_path)
            if day is None:
                continue
            # 先把前若干天仍未结束的 pod 复制进当天 raw，再按当天区间重折：
            # 「昨天开始、今天仍在跑」的 pod 即使当天冷启断档也不会整体丢失。
            added = carry_forward(raw_dir, date_str)
            changed = refold_clusters_from_raw(day, date_str, raw_dir)
            if changed or added:
                recompute(day, date_str)
                write_day(day_path, day)
    return done

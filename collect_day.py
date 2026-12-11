# -*- coding: utf-8 -*-
"""pod-history-api 归档采集：按「整点槽」逐段取，采完立刻折进天级归档。

用法：
    python collect_day.py --slot                                   # 定时任务：按游标推到当前整点
    python collect_day.py --backfill --until 2026-11-30T00:00      # 从当前整点往前回填（逐槽推进）
    python collect_day.py --date 2026-11-29                        # 一次性取某天全天（单个 24h 窗口）
    python collect_day.py --window-start 18:00 --window-end 19:00  # 显式窗口（北京时间）

窗口口径：
- 槽一律对齐北京时间整点：00–00，不再按「实际请求时刻」漂移；
- 下一条槽的起点由 out/raw/_cursor.json 的 last_end_cst 记录，成功采完才推进，相邻两次首尾相接；
- 原始响应只落 staging 槽目录 out/raw/_stage/<date>_<HHMM>-<HHMM>/，采完立刻由 lib/daily.py
  折进 out/raw/<date>/（含天级聚合 _day.json），槽目录随即删除。

取数口径（2026-12-02 改造：delta 口径，替代单次 overlap）
- 实测：cn12-001 / hk-001 这类大集群用 match_mode=overlap 一次要 60~180s，必被网关判 502/504；
  而 match_mode=created（本槽新建）/ released（本槽结束）都是秒级（1 小时窗口也只要 10~25s），
  且返回记录字段与 overlap 完全一致（含 created_at / expires_at / 资源明细）。
- 所以每槽每集群只发 2 个便宜请求，再并上「跨槽存活集」即可得到与 overlap 等价的全集：
      overlap(槽) = 存活集 ∪ created(槽) ∪ released(槽)
      新存活集   = (存活集 ∪ created(槽)) − released(槽)
  一条 env 是否存在于窗口 W 的判定是 created_at ≤ W.end 且 expires_at ≥ W.start，上式恰好覆盖三类：
  窗口内新建的、窗口内结束的、以及窗口前就建好且窗口后仍存活的（靠存活集延续）。
- 全程只发 created / released，不再发 overlap：无存活集（首次/断档）时以空集为起点，
  仅并本槽 created/released，本槽之前就存在且仍存活的 env 会缺。
  补救办法是「往前多采一天做预热」：冷启动提前一天起采，让当天窗口的存活集已累积到跨天任务；
  跨天任务按各天窗口裁剪，前后两天都会归档。
  存活集落盘在 out/raw/_alive.json，带 as_of 标记，与槽起点不连续时按空集重建。
- 冷启断档的兜底（carry_forward + reconcile_release）：
  · 折库时把前若干天仍未结束的 pod 复制进当天 raw（daily.carry_forward），当天 raw
    自包含跨天 pod，即使当天冷启断档也不会整体丢失；
  · 采到 released 记录时把它跨天的每一份历史副本的 expires 回填成真实结束时间
    （daily.reconcile_release），真正结束时每一天的区间裁剪都精确。
  两者配合保证「昨天开始、今天仍在跑」的 pod 每一天的裁剪统计都不漏不多。
- 命中 502 限流：原线程 sleep RETRY_502_SLEEP 秒后原样重试当前请求（最多 3 次），不改口径。
- 命中 504（网关代理超时，大窗口查询超时）：把当前 HTTP 查询窗口折半，两半分别重取后合并；
  只折 HTTP 请求窗口，逻辑槽窗口不动（存活集仍按整槽推进），因此对 delta 口径无影响。
  折到 MIN_SPLIT_MINUTES 还 504 就放弃，交上层按失败处理。
- 线程池固定 THREADS 个线程（集群之间共用）；每采完一个槽 sleep SLOT_SLEEP 秒再进下一个槽。
"""
import argparse
import datetime as dt
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import requests
import urllib3

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import daily  # noqa: E402
import paths  # noqa: E402
import rawio  # noqa: E402

urllib3.disable_warnings()

BASE = "https://pod-history-api.test.osinfra.cn"
CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc
CLUSTERS = [
    "gy-004", "cn12-001", "sz-lab", "gy-005", "verl-hb3", "aiframework-hb3",
    "hk-001", "gy-001", "gy003", "wlcb-001", "sh-002", "sh-001", "gy006",
]

# 槽时长（分钟，北京时间按该粒度对齐）。默认 60；设环境变量 SLOT_MINUTES=30 即切半小时槽
SLOT_MINUTES = int(os.environ.get("SLOT_MINUTES") or 60)
if SLOT_MINUTES <= 0 or 60 % SLOT_MINUTES:
    raise SystemExit("SLOT_MINUTES 必须是 60 的正约数（如 60/30/20/15），当前 %s" % SLOT_MINUTES)
# 回填时每折 FOLD_EVERY 个槽调一次 fold_stage：折库里要重写当天的 raw，
# 逐槽折在几十槽的回填里会把整天的 env 文件反复重写几十遍
FOLD_EVERY = 8

REQ_COUNT = {"n": 0}
# 命中 502 限流：当前线程 sleep RETRY_502_SLEEP 秒后原样重试当前请求，不改口径。
# 网关当前对批量补采 502 抖动频繁，退避从 30s 调到 5s 硬扛（30s×高频命中会把时间全耗在空转上）
RETRY_502_SLEEP = 5
MAX_502_RETRIES = 3
# 命中 504（网关代理超时）：把当前 HTTP 查询窗口折半重取。折到这么窄还 504 就放弃。
MIN_SPLIT_MINUTES = 15.0
# 全流程共用一个线程池：池大小即「在途请求」上限（5 为实测不触发网关大规模 502 的上限）
THREADS = 5
# 每采完一个槽，先歇一下再进下一个槽
SLOT_SLEEP = 20.0

_POOL = None
_POOL_LOCK = threading.Lock()
_ALIVE_LOCK = threading.Lock()
ALIVE_NAME = "_alive.json"


def shared_pool(size=None):
    """全进程唯一的采集线程池：所有集群共用它。"""
    global _POOL
    if _POOL is None:
        with _POOL_LOCK:
            if _POOL is None:
                _POOL = ThreadPoolExecutor(max_workers=size or THREADS,
                                           thread_name_prefix="fetch")
    return _POOL


def log(msg):
    print("[%s] %s" % (time.strftime("%H:%M:%S"), msg), flush=True)


def parse_ts(value):
    if not value:
        return None
    txt = value.strip().replace("Z", "+00:00")
    try:
        ts = dt.datetime.fromisoformat(txt)
    except ValueError:
        return None
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=UTC)
    return ts.astimezone(UTC)


def align_slot(ts):
    """向下取整到北京时间的整点（CST 是整小时偏移，本地分钟数与 UTC 一致）。"""
    local = ts.astimezone(CST)
    local = local.replace(minute=(local.minute // SLOT_MINUTES) * SLOT_MINUTES,
                          second=0, microsecond=0)
    return local.astimezone(UTC)


# ---------------- 游标：保证槽首尾相接 ----------------

def cursor_path(raw_dir):
    return os.path.join(raw_dir, "_cursor.json")


def load_cursor(raw_dir):
    p = cursor_path(raw_dir)
    if not os.path.isfile(p):
        return None
    try:
        with open(p, encoding="utf-8") as fp:
            doc = json.load(fp)
    except (ValueError, OSError):
        return None
    return parse_ts(doc.get("last_end_cst"))


def save_cursor(raw_dir, ts):
    """只在槽采完之后推进游标：失败重试不会把起点往后带，也就不会留下缝。"""
    p = cursor_path(raw_dir)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    doc = {
        "last_end_cst": ts.astimezone(CST).isoformat(timespec="seconds"),
        "last_end_utc": ts.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "updated_at": dt.datetime.now(CST).isoformat(timespec="seconds"),
    }
    with open(p, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(doc, fp, ensure_ascii=False, indent=2)
        fp.write("\n")


# ---------------- 存活集（delta 口径的跨槽状态） ----------------

def alive_path(raw_dir):
    return os.path.join(raw_dir, ALIVE_NAME)


def load_alive(raw_dir):
    """读存活集：{"as_of": 该状态对应的槽终点 UTC, "clusters": {cluster: {env_key: env}}}。"""
    p = alive_path(raw_dir)
    if not os.path.isfile(p):
        return {"as_of": None, "clusters": {}}
    try:
        with open(p, encoding="utf-8") as fp:
            doc = json.load(fp)
    except (ValueError, OSError):
        return {"as_of": None, "clusters": {}}
    if not isinstance(doc.get("clusters"), dict):
        doc["clusters"] = {}
    return doc


def save_alive(raw_dir, alive):
    p = alive_path(raw_dir)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    alive["updated_at"] = dt.datetime.now(CST).isoformat(timespec="seconds")
    with open(p, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(alive, fp, ensure_ascii=False, indent=2)
        fp.write("\n")


def alive_for_slot(raw_dir, start):
    """取本槽可用的存活集：as_of 正好等于槽起点才连续，否则整份作废按冷启动重建。"""
    doc = load_alive(raw_dir)
    want = start.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    if doc.get("as_of") == want:
        return doc
    if doc.get("as_of") is not None:
        log("存活集与当前槽不连续（as_of=%s，槽起点=%s）：本槽按冷启动重建" % (doc.get("as_of"), want))
    return {"as_of": None, "clusters": {}}


# ---------------- 接口 ----------------

def is_rate_limited(exc):
    """网关 502 快速拒绝 = 限流；据此和真正的业务失败区分开。"""
    resp = getattr(exc, "response", None)
    return resp is not None and resp.status_code == 502


def is_timeout(exc):
    """网关 504 = 代理超时（查询体太大撑爆网关等待）；据此触发窗口折半。"""
    resp = getattr(exc, "response", None)
    return resp is not None and resp.status_code == 504


def get_json(path, params, timeout, retries=2, gap=0.0):
    """成功默认不留间隔，gap>0 时才 sleep。

    - 命中 502 限流：当前线程 sleep RETRY_502_SLEEP 秒后原样重试当前请求，
      不消耗常规重试次数（最多原地重试 MAX_502_RETRIES 次）
    - 其余失败：退避 5s 重试，用尽 retries 次后抛给上层
    """
    last = None
    attempt = 0
    n502 = 0
    while attempt < retries:
        attempt += 1
        try:
            t0 = time.time()
            REQ_COUNT["n"] += 1
            resp = requests.get(BASE + path, params=params, timeout=timeout, verify=False)
            resp.raise_for_status()
            data = resp.json()
            log("GET %s %s -> %s (%.1fs)" % (
                path, {k: v for k, v in params.items() if k != "match_mode"},
                resp.status_code, time.time() - t0))
            if gap > 0:
                time.sleep(gap)
            return data
        except Exception as exc:  # noqa: BLE001
            last = exc
            if is_rate_limited(exc) and n502 < MAX_502_RETRIES:
                n502 += 1
                log("GET %s 命中 502 限流，sleep %ds 后重试当前请求（第 %d/%d 次）" % (
                    path, RETRY_502_SLEEP, n502, MAX_502_RETRIES))
                time.sleep(RETRY_502_SLEEP)
                attempt -= 1  # 502 重试不算进常规次数，保证是「原样重试当前请求」
                continue
            log("GET %s 第 %d/%d 次失败: %s: %s" % (
                path, attempt, retries, type(exc).__name__, str(exc)[:140]))
            if attempt < retries:
                time.sleep(5)
    raise last


def history_params(cluster, start, end, mode):
    return {
        "start_time": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "end_time": end.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "match_mode": mode,
        "cluster": cluster,
    }


def env_key(env):
    """env 的去重键：优先 env_id，兜底 name+created_at。"""
    for key in ("env_id", "id", "name"):
        val = env.get(key)
        if val:
            return str(val)
    return "%s|%s" % (env.get("created_at"), env.get("cluster"))


def merge_envs(chunks):
    """多批结果合并去重（按 env_key）。"""
    seen = set()
    merged = []
    for envs in chunks:
        for env in envs:
            key = env_key(env)
            if key in seen:
                continue
            seen.add(key)
            merged.append(env)
    return merged


def fetch_mode(cluster, start, end, mode, gap):
    """按指定 match_mode 取一个窗口的 env 列表。"""
    data = get_json("/api/v1/envs/history", history_params(cluster, start, end, mode),
                    timeout=600, retries=2, gap=gap)
    return data.get("envs") or []


def fetch_mode_halving(cluster, start, end, mode, gap):
    """取一个窗口的 env 列表，命中 504 时把 HTTP 查询窗口折半重取。

    只拆 HTTP 请求窗口（大查询撑爆网关等待 → 504），逻辑槽窗口不变，
    因此存活集仍按整槽推进，对 delta 口径无影响。两半分别取回后直接拼起来。
    折到 MIN_SPLIT_MINUTES 仍 504 就向上抛，交上层按失败处理。
    """
    try:
        return fetch_mode(cluster, start, end, mode, gap)
    except Exception as exc:  # noqa: BLE001
        span = (end - start).total_seconds() / 60.0
        if not (is_timeout(exc) and span > MIN_SPLIT_MINUTES):
            raise
        mid = start + (end - start) / 2
        log("  %s %s 窗口 %.0fmin 命中 504，折半重取 %s~%s / %s~%s" % (
            cluster, mode, span,
            start.astimezone(CST).strftime("%H:%M"), mid.astimezone(CST).strftime("%H:%M"),
            mid.astimezone(CST).strftime("%H:%M"), end.astimezone(CST).strftime("%H:%M")))
        left = fetch_mode_halving(cluster, start, mid, mode, gap)
        right = fetch_mode_halving(cluster, mid, end, mode, gap)
        return left + right


def delta_envs(cluster, start, end, gap, alive, raw_dir=None):
    """delta 取数：只发 created / released 两个便宜请求，并就地推进该集群的存活集。

    overlap(槽) = 存活集 ∪ created(槽) ∪ released(槽)
    新存活集   = (存活集 ∪ created(槽)) − released(槽)

    无存活集（首次/断档）时以空集为起点，仅并本槽 created/released；
    本槽之前就存在且仍存活的 env 会缺——靠「往前多采一天预热」补足，
    即提前一天开始冷启动累积存活集，让当天窗口的存活集已经包含跨天任务。

    本槽采到 released 记录（带真实 created/expires）时，顺手 reconcile_release
    把它跨天的每一份历史副本的 expires_at 回填成真实结束时间，这样按天裁剪
    统计时每一天都算得准（昨天开始、今天结束的 pod 昨天不会再被多算到当前时刻）。
    """
    with _ALIVE_LOCK:
        prev = dict(alive["clusters"].get(cluster) or {})
    created = fetch_mode_halving(cluster, start, end, "created", gap)
    released = fetch_mode_halving(cluster, start, end, "released", gap)

    if raw_dir and released:
        try:
            n = daily.reconcile_release(raw_dir, cluster, released)
            if n:
                log("  %s 结束回填：%d 个历史日副本更新 expires" % (cluster, n))
        except Exception as exc:  # noqa: BLE001
            log("  !! %s 结束回填失败：%s: %s" % (cluster, type(exc).__name__, str(exc)[:120]))

    merged = dict(prev)
    for env in created:
        merged[env_key(env)] = env
    for env in released:  # 本槽结束的：取它的记录（含真实结束时间）
        merged[env_key(env)] = env
    rel_keys = {env_key(env) for env in released}
    keep = {k: v for k, v in merged.items() if k not in rel_keys}
    with _ALIVE_LOCK:
        alive["clusters"][cluster] = keep
    log("  %s 本槽 env=%d（prev=%d created=%d released=%d 存活→%d）" % (
        cluster, len(merged), len(prev), len(created), len(released), len(keep)))
    return list(merged.values())


# ---------------- 本地聚合 ----------------

def pod_cards(env):
    summary = env.get("resource_summary") or {}
    devices = summary.get("devices") or []
    total = 0
    for dev in devices:
        try:
            total += int(dev.get("npu") or 0)
        except (TypeError, ValueError):
            pass
    if total == 0:
        total = len(env.get("npu_list") or [])
    return total


def new_bucket(name):
    return {
        "cluster": name, "count": 0, "pods_with_cards": 0, "pods_clipped": 0,
        "pods_missing_expires": 0, "cards_seen": 0,
        "hours": [0.0] * 24, "coverage": [0.0] * 24, "avg_cards": [None] * 24,
        "card_hours": 0.0, "status": "ok",
    }


def aggregate_envs(envs, day_start, day_end, name):
    """单集群：把记录裁剪到窗口，按本地小时切桶累加卡时；另记每小时窗口覆盖时长。"""
    bucket = new_bucket(name)
    # 统计窗口在各本地小时的覆盖秒数（与 pod 无关，用于把卡时折算成「平均在线卡数」）
    cov = day_start
    while cov < day_end:
        local = cov.astimezone(CST)
        hour_end = (local.replace(minute=0, second=0, microsecond=0)
                    + dt.timedelta(hours=1)).astimezone(UTC)
        slice_end = min(day_end, hour_end)
        if slice_end <= cov:
            break
        bucket["coverage"][local.hour] += (slice_end - cov).total_seconds()
        cov = slice_end
    for env in envs:
        bucket["count"] += 1
        created = parse_ts(env.get("created_at"))
        if created is None:
            continue
        expires = parse_ts(env.get("expires_at"))
        if expires is None:
            expires = day_end
            bucket["pods_missing_expires"] += 1
        start = max(created, day_start)
        end = min(expires, day_end)
        if end <= start:
            continue
        cards = pod_cards(env)
        if cards <= 0:
            continue
        bucket["pods_with_cards"] += 1
        bucket["cards_seen"] += cards
        if created < day_start or expires > day_end:
            bucket["pods_clipped"] += 1
        cursor = start
        while cursor < end:
            local = cursor.astimezone(CST)
            hour_idx = local.hour
            hour_end = (local.replace(minute=0, second=0, microsecond=0)
                        + dt.timedelta(hours=1)).astimezone(UTC)
            slice_end = min(end, hour_end)
            if slice_end <= cursor:
                break
            bucket["hours"][hour_idx] += cards * (slice_end - cursor).total_seconds() / 3600.0
            cursor = slice_end
    bucket["card_hours"] = round(sum(bucket["hours"]), 3)
    # 卡时 ÷ 该小时窗口覆盖小时数 = 该小时平均在线卡数（窗口不满 1 小时时依然是「卡」的量纲）
    bucket["avg_cards"] = [
        round(bucket["hours"][i] / (bucket["coverage"][i] / 3600.0), 3)
        if bucket["coverage"][i] > 0 else None
        for i in range(24)
    ]
    bucket["hours"] = [round(v, 3) for v in bucket["hours"]]
    bucket["coverage"] = [round(v, 1) for v in bucket["coverage"]]
    if bucket["count"] == 0:
        bucket["status"] = "ok-empty"
    return bucket


def cache_path(dirpath, cluster):
    """staging 槽内的原始归档路径：已有明文 .json 就沿用，否则新建 .json。"""
    return rawio.find_raw_file(dirpath, cluster) or os.path.join(dirpath, "%s.json" % cluster)


def collect_cluster(cluster, day_start, day_end, dirpath, refresh, gap):
    """同步采一个集群并落 staging（retry_cluster 单集群补采走这里）。

    补采是「针对一个槽的一次性整取」，用一次 overlap 拿全（不回写跨槽存活集）。
    """
    path = cache_path(dirpath, cluster)
    if not refresh and os.path.exists(path):
        envs = rawio.load_rows(path)
        log("  %s 复用槽内原始缓存（0 请求，%d 条）" % (cluster, len(envs)))
        return aggregate_envs(envs, day_start, day_end, cluster), "cache"
    envs = fetch_mode_halving(cluster, day_start, day_end, "overlap", gap)
    rawio.write_rows(path, envs)
    return aggregate_envs(envs, day_start, day_end, cluster), "api"


def load_part(parts_dir, cluster):
    """兼容旧的聚合分片（无可复用原始响应时用，0 请求）。"""
    path = os.path.join(parts_dir, "%s.json" % cluster)
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as fp:
        stats = json.load(fp)
    bucket = new_bucket(cluster)
    bucket["count"] = stats.get("count", 0)
    bucket["pods_with_cards"] = stats.get("pods_with_cards", 0)
    bucket["pods_clipped"] = stats.get("pods_clipped", 0)
    bucket["hours"] = [float(v) for v in (stats.get("hours") or [0.0] * 24)]
    bucket["card_hours"] = round(sum(bucket["hours"]), 3)
    if bucket["count"] == 0:
        bucket["status"] = "ok-empty"
    return bucket, path


def fetch_capacity(dirpath, refresh, gap):
    """取一轮容量快照，原样落 <dirpath>/_capacity.json，返回每集群的最新帧。"""
    path = os.path.join(dirpath, "_capacity.json")
    if not refresh and os.path.exists(path):
        with open(path, encoding="utf-8") as fp:
            raw = json.load(fp)
        log("容量复用缓存（0 请求）")
    else:
        raw = get_json("/api/v1/clusters/capacity", {}, timeout=600, retries=3, gap=gap)
        os.makedirs(dirpath, exist_ok=True)
        with open(path, "w", encoding="utf-8") as fp:
            json.dump(raw, fp, ensure_ascii=False, indent=2)
    snaps = {}
    for snap in raw.get("snapshots") or []:
        name = snap.get("cluster")
        if name:
            snaps[name] = {
                "total_cards": snap.get("total_cards"),
                "used_cards": snap.get("used_cards"),
                "snapshot_time": snap.get("snapshot_time"),
                "status": snap.get("status"),
            }
    return snaps


# ---------------- 一个槽：采集 + 落 staging ----------------

def capacity_or_empty(dirpath, refresh, gap):
    try:
        return fetch_capacity(dirpath, refresh, gap)
    except Exception as exc:  # noqa: BLE001
        log("!! 容量采集失败：%s" % exc)
        return {}


def run_window(day_start, day_end, targets, stage_dir, refresh, gap, last_minutes, alive,
               raw_dir=None):
    """采一个窗口，只落 staging 槽目录。

    槽目录固定三样：<cluster>.json / _capacity.json / _window.json。
    _window.json 最后写，作为「该槽已采完」的标记：daily.fold_stage() 只折带标记的槽。

    并发统一由共享线程池（3 个线程）承载：本槽所有集群的 created/released 请求 + 容量接口
    都丢进同一个池，池大小即同时在途的请求数；整槽落盘折库之后主循环才推进到下一个槽。
    """
    date_str = day_start.astimezone(CST).date().isoformat()
    window_hours = (day_end - day_start).total_seconds() / 3600.0
    req0 = REQ_COUNT["n"]
    os.makedirs(stage_dir, exist_ok=True)

    buckets, failed, sources = {}, [], {}
    pool = shared_pool()

    cap_fut = pool.submit(capacity_or_empty, stage_dir, refresh, gap)
    pending = {}
    for cluster in targets:
        path = cache_path(stage_dir, cluster)
        if not refresh and os.path.exists(path):
            envs = rawio.load_rows(path)
            log("  %s 复用槽内原始缓存（0 请求，%d 条）" % (cluster, len(envs)))
            buckets[cluster] = aggregate_envs(envs, day_start, day_end, cluster)
            sources[cluster] = "cache"
        else:
            pending[cluster] = (
                path, pool.submit(delta_envs, cluster, day_start, day_end, gap, alive, raw_dir))

    for cluster in targets:
        if cluster in pending:
            path, fut = pending[cluster]
            try:
                envs = fut.result()
                rawio.write_rows(path, envs)
                buckets[cluster] = aggregate_envs(envs, day_start, day_end, cluster)
                sources[cluster] = "api"
            except Exception as exc:  # noqa: BLE001
                log("  !! %s 采集失败：%s: %s" % (cluster, type(exc).__name__, str(exc)[:120]))
                bucket = new_bucket(cluster)
                bucket["status"] = "failed"
                buckets[cluster] = bucket
                sources[cluster] = "api"
                failed.append(cluster)
                # 失败集群的存活集作废，下一槽按冷启动重建，避免跨槽状态错位
                with _ALIVE_LOCK:
                    alive["clusters"].pop(cluster, None)
        b = buckets[cluster]
        log("  %-16s pods=%-5d 有卡=%-4d 卡时=%9.1f  [%s]" % (
            cluster, b["count"], b["pods_with_cards"], b["card_hours"], b["status"]))
    caps = cap_fut.result()

    rows = []
    for cluster in targets:
        b = buckets.get(cluster) or new_bucket(cluster)
        cap = caps.get(cluster) or {}
        total_cards = cap.get("total_cards")
        rows.append({
            "cluster": cluster,
            "total_cards": total_cards,
            "capacity_card_hours": None if total_cards is None else round(total_cards * window_hours, 3),
            "used_cards_now": cap.get("used_cards"),
            "occupied_card_hours": b["card_hours"],
            "occupied_by_hour": b["hours"],
            "occupied_avg_by_hour": b["avg_cards"],
            "hour_coverage_seconds": b["coverage"],
            "pods": b["count"],
            "pods_with_cards": b["pods_with_cards"],
            "status": b["status"],
        })

    total_cards = sum(r["total_cards"] or 0 for r in rows)
    slot = {
        "start_cst": day_start.astimezone(CST).strftime("%Y-%m-%dT%H:%M:%S+08:00"),
        "end_cst": day_end.astimezone(CST).strftime("%Y-%m-%dT%H:%M:%S+08:00"),
        "hours": round(window_hours, 3),
    }
    win = {
        "schema": "resource-day/1",
        "date": date_str,
        "window": {
            "start_utc": day_start.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "end_utc": day_end.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "start_cst": slot["start_cst"],
            "end_cst": slot["end_cst"],
            "hours": round(window_hours, 3),
            "last_minutes": last_minutes,
            "slots": [slot],
        },
        "capacity": {
            "total_cards": total_cards,
            "total_card_hours": round(total_cards * window_hours, 3),
            "clusters": {r["cluster"]: {"total_cards": r["total_cards"],
                                        "used_cards_now": r["used_cards_now"],
                                        "snapshot_time": (caps.get(r["cluster"]) or {}).get("snapshot_time")}
                         for r in rows},
        },
        "heatmap": {
            "hours": ["%02d" % h for h in range(24)],
            "clusters": rows,
            "totals_by_hour": [round(sum(r["occupied_by_hour"][h] for r in rows), 3)
                               for h in range(24)],
            "hour_coverage_seconds": rows[0]["hour_coverage_seconds"] if rows else [0.0] * 24,
            "occupied_card_hours": round(sum(r["occupied_card_hours"] for r in rows), 3),
            "capacity_card_hours": round(total_cards * window_hours, 3),
        },
        "meta": {
            "source": "pod-history-api",
            "match_mode": "created+released(delta)",
            "fetch_mode": "per-cluster-delta",
            "requests": REQ_COUNT["n"] - req0,
            "sources": sources,
            "failed_clusters": failed,
            "generated_at": dt.datetime.now(CST).isoformat(timespec="seconds"),
            "card_hours_formula": "Σ over pods: cards × overlap(pod, slot window) seconds / 3600",
        },
    }

    hp = os.path.join(stage_dir, "_window.json")
    with open(hp, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(win, fp, ensure_ascii=False, indent=2)
        fp.write("\n")
    return win, failed


# ---------------- 主流程 ----------------

def slot_tag(start, end):
    s, e = start.astimezone(CST), end.astimezone(CST)
    return "%s_%s-%s" % (s.date().isoformat(), s.strftime("%H%M"), e.strftime("%H%M"))


def plan_slots(args, targets):
    """按模式算出要采的槽列表，返回 (slots, mode)。slots 按时间正序。"""
    now = dt.datetime.now(UTC)
    limit = align_slot(now)

    if args.window_start and args.window_end:
        base = dt.date.fromisoformat(args.date) if args.date else now.astimezone(CST).date()
        start = parse_cst(args.window_start, base)
        end = parse_cst(args.window_end, base)
        if end <= start:
            raise SystemExit("窗口终点必须晚于起点")
        log("显式窗口：北京时间 %s ~ %s（%.2f 小时）" % (
            start.astimezone(CST).strftime("%m-%d %H:%M"),
            end.astimezone(CST).strftime("%m-%d %H:%M"),
            (end - start).total_seconds() / 3600.0))
        return [(start, end)], "window"

    if args.backfill:
        if args.start:
            until = align_slot(parse_cst(args.start, None))
        else:
            until = parse_cst(args.until, None) if args.until else None
            if until is None:
                yesterday = now.astimezone(CST).date() - dt.timedelta(days=1)
                until = dt.datetime(yesterday.year, yesterday.month, yesterday.day,
                                    tzinfo=CST).astimezone(UTC)
            until = align_slot(until)
        if args.end:
            # 终点不取整：允许补到 14:30 这类非整点时刻，最后一段自动裁剪；
            # 显式给终点时也不再被「当前整点」截断，可以补当前小时内已过去的时段
            limit = min(parse_cst(args.end, None), now)
        step = args.day_chunk_minutes or SLOT_MINUTES
        slots = []
        cur = until
        while cur < limit:
            local = cur.astimezone(CST)
            midnight = (local.replace(hour=0, minute=0, second=0, microsecond=0)
                        + dt.timedelta(days=1)).astimezone(UTC)
            nxt = min(cur + dt.timedelta(minutes=step), midnight, limit)
            if nxt <= cur:  # 防御极端边界
                nxt = min(cur + dt.timedelta(minutes=step), limit)
            slots.append((cur, nxt))
            cur = nxt
        if args.newest_first:
            slots.reverse()
        log("回填：北京时间 %s ~ %s，共 %d 个窗口（每段 %d 分钟，不跨午夜，%s）" % (
            until.astimezone(CST).strftime("%m-%d %H:%M"),
            limit.astimezone(CST).strftime("%m-%d %H:%M"), len(slots), step,
            "从最新往前采" if args.newest_first else "从最旧往后采"))
        return slots, "backfill"

    if args.date and not args.last_minutes:
        day = dt.date.fromisoformat(args.date)
        day_start = dt.datetime(day.year, day.month, day.day, tzinfo=CST).astimezone(UTC)
        day_end = day_start + dt.timedelta(days=1)
        chunk = args.day_chunk_minutes
        if chunk and chunk < 24 * 60:
            slots = []
            cur = day_start
            while cur < day_end:
                nxt = min(cur + dt.timedelta(minutes=chunk), day_end)
                slots.append((cur, nxt))
                cur = nxt
            if day == now.astimezone(CST).date():  # 今天：只保留已过整点的窗口并裁到当前整点
                clipped = []
                for s, e in slots:
                    if s >= limit:
                        continue
                    e2 = min(e, limit)
                    if e2 > s:
                        clipped.append((s, e2))
                slots = clipped
            suffix = ""
            if day == now.astimezone(CST).date():
                suffix = "，裁到当前整点 %s" % limit.astimezone(CST).strftime("%m-%d %H:%M")
            log("统计日：%s（北京时间，按 %d 分钟切成 %d 个窗口%s）" % (
                args.date, chunk, len(slots), suffix))
            return slots, "day"
        log("统计日：%s（北京时间全天，单个 24 小时窗口）" % args.date)
        return [(day_start, day_end)], "day"

    # 默认：游标驱动的整点槽
    cur = load_cursor(args.raw_dir)
    if cur is None:
        cur = limit - dt.timedelta(minutes=SLOT_MINUTES)
        log("没有游标（%s 不存在），从上一整点起采" % cursor_path(args.raw_dir))
    cur = align_slot(cur)
    if args.last_minutes:
        floor = limit - dt.timedelta(minutes=args.last_minutes)
        if cur < floor:
            cur = align_slot(floor)
    if cur > limit:
        log("游标 %s 领先于当前整点 %s（时钟回拨？），钳到当前整点" % (
            cur.astimezone(CST).strftime("%m-%d %H:%M"),
            limit.astimezone(CST).strftime("%m-%d %H:%M")))
        cur = limit
    slots = []
    while cur < limit:
        nxt = min(cur + dt.timedelta(minutes=SLOT_MINUTES), limit)
        slots.append((cur, nxt))
        cur = nxt
    if not slots:
        log("游标已在当前整点 %s，没有新的完整槽可采" % limit.astimezone(CST).strftime("%m-%d %H:%M"))
        return [], "slot"
    if args.max_slots and len(slots) > args.max_slots:
        log("待补 %d 个槽，本次先按 --max-slots 采最早 %d 个（剩余下次继续）" % (
            len(slots), args.max_slots))
        slots = slots[:args.max_slots]
    log("待采 %d 个整点槽：%s ~ %s" % (
        len(slots),
        slots[0][0].astimezone(CST).strftime("%m-%d %H:%M"),
        slots[-1][1].astimezone(CST).strftime("%m-%d %H:%M")))
    return slots, "slot"


def parse_cst(txt, base_date):
    """接受 'YYYY-MM-DDTHH:MM' / 'YYYY-MM-DD HH:MM' / 'HH:MM'（后者配 base_date）。"""
    raw = txt.strip().replace(" ", "T")
    if len(raw) <= 5:
        if base_date is None:
            raise SystemExit("只给了时分（%s）但没给日期" % txt)
        raw = "%sT%s" % (base_date.isoformat(), raw)
    parsed = dt.datetime.fromisoformat(raw)
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=CST)
    return parsed.astimezone(UTC)


def sleep_slot():
    """每采完一个槽歇一下，给网关留出余量。"""
    if SLOT_SLEEP > 0:
        log("本槽完成，sleep %.0fs 再进下一个槽" % SLOT_SLEEP)
        time.sleep(SLOT_SLEEP)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=None, help="统计日（北京时间）；--slot/--backfill 时不用给")
    ap.add_argument("--slot", action="store_true",
                    help="按游标取整点槽（定时任务用；不传任何模式参数时也是这个）")
    ap.add_argument("--backfill", action="store_true", help="从当前整点往前回填到 --until")
    ap.add_argument("--newest-first", action="store_true",
                    help="回填时从最新槽开始往前采（默认从最旧槽往后采）")
    ap.add_argument("--until", default=None,
                    help="回填下限（北京时间 YYYY-MM-DD 或 YYYY-MM-DDTHH:MM），默认昨天 00:00")
    ap.add_argument("--start", default=None,
                    help="回填起点（北京时间），给定时优先于 --until")
    ap.add_argument("--end", default=None,
                    help="回填终点（北京时间，不含），默认当前整点")
    ap.add_argument("--no-publish", action="store_true",
                    help="只采集不重出派生包（由 run_pipeline.py 统一收口）")
    ap.add_argument("--threads", type=int, default=THREADS,
                    help="共享线程池大小（集群接口共用），默认 3")
    ap.add_argument("--max-slots", type=int, default=0, help="单次最多采几个槽，0=不限")
    ap.add_argument("--last-minutes", type=int, default=0,
                    help="兼容旧参数：最多往前补 N 分钟（60 等价于只采一个整点槽）")
    ap.add_argument("--day-chunk-minutes", type=int, default=0,
                    help="窗口期分钟数：--date 时把这天切成多个窗口、--backfill 时按此宽度切整段；"
                         "0=保持默认（--date 为整天单窗口，--backfill 为 60 分钟整点槽，不跨午夜）")
    ap.add_argument("--window-start", default=None,
                    help="显式窗口起点（北京时间 YYYY-MM-DDTHH:MM 或 HH:MM，HH:MM 时用 --date 定日）")
    ap.add_argument("--window-end", default=None,
                    help="显式窗口终点（北京时间，格式同上）")
    ap.add_argument("--cluster", action="append", default=None)
    ap.add_argument("--raw-dir", default=paths.RAW_DIR)
    ap.add_argument("--stage-dir", default=None, help="staging 根目录，默认 <raw-dir>/_stage")
    ap.add_argument("--parts-dir", default=paths.PARTS_DIR)
    ap.add_argument("--use-parts", action="store_true", help="复用旧聚合分片，0 请求")
    ap.add_argument("--refresh", action="store_true", help="忽略槽内缓存重新采")
    ap.add_argument("--keep-stage", action="store_true", help="折进天级后不删 staging 槽（调试用）")
    ap.add_argument("--gap", type=float, default=0.0,
                    help="请求间隔秒数，默认 0（不留间隔）；需要限速时显式给")
    args = ap.parse_args()

    targets = args.cluster or CLUSTERS
    stage_root = args.stage_dir or os.path.join(args.raw_dir, "_stage")

    if args.use_parts:
        buckets, failed, sources = {}, [], {}
        for cluster in targets:
            got = load_part(args.parts_dir, cluster)
            if got is None:
                bucket = new_bucket(cluster)
                bucket["status"] = "failed"
                failed.append(cluster)
                sources[cluster] = "parts"
            else:
                bucket, _p = got
                sources[cluster] = "parts"
            buckets[cluster] = bucket
            log("  %-16s pods=%-5d 卡时=%9.1f  [%s]" % (
                cluster, bucket["count"], bucket["card_hours"], bucket["status"]))
        log("--use-parts 只做聚合分片回放，不写天级归档（旧口径，仅供对比）")
        return 0

    slots, mode = plan_slots(args, targets)
    if not slots:
        return 0

    results = []

    def run_one(start, end):
        tag = slot_tag(start, end)
        stage = os.path.join(stage_root, tag)
        alive = alive_for_slot(args.raw_dir, start)
        win, failed = run_window(start, end, targets, stage, args.refresh, args.gap,
                                 args.last_minutes or None, alive, raw_dir=args.raw_dir)
        alive["as_of"] = end.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
        save_alive(args.raw_dir, alive)
        return {"tag": tag, "start": start, "end": end, "win": win, "failed": failed}

    def fold():
        return daily.fold_stage(stage_root, raw_dir=args.raw_dir,
                                prune=not args.keep_stage)

    threads = max(1, args.threads)
    shared_pool(threads)  # 全流程共用这一个池；--threads 只在创建时定池大小
    if mode == "backfill":
        log("回填 %d 个槽：时间段逐槽串行，全流程共用 %d 个线程（每折 %d 个槽合并一次）"
            % (len(slots), threads, FOLD_EVERY))
        done_n = 0
        for start, end in slots:
            try:
                res = run_one(start, end)
            except Exception as exc:  # noqa: BLE001
                log("!! 槽 %s 采集异常：%s: %s" % (
                    slot_tag(start, end), type(exc).__name__, str(exc)[:120]))
                continue
            results.append(res)
            done_n += 1
            log("槽 %s 完成（%d/%d）" % (res["tag"], done_n, len(slots)))
            if done_n % FOLD_EVERY == 0:
                log("折进天级 %s（已完成 %d/%d 个槽）" % (
                    ", ".join(fold()) or "-", done_n, len(slots)))
            sleep_slot()
        folded = fold()
        log("回填收尾，折进天级：%s" % (", ".join(folded) or "无"))
    else:
        for start, end in slots:
            res = run_one(start, end)
            results.append(res)
            folded = fold()
            log("折进天级：%s" % (", ".join(folded) or "无"))
            if mode == "slot":
                if res["failed"] and len(res["failed"]) >= len(targets):
                    log("!! 本槽全部集群失败，游标不推进，下次会重采这一段")
                else:
                    save_cursor(args.raw_dir, end)
            sleep_slot()

    days = sorted({r["win"]["date"] for r in results})
    failed_all = sorted({c for r in results for c in r["failed"]})
    occupied = sum(r["win"]["heatmap"]["occupied_card_hours"] for r in results)
    cards = results[-1]["win"]["capacity"]["total_cards"] if results else 0
    log("合计：%d 个槽 · 占用 %.1f 卡时 · 在册 %s 卡 · 外部请求 %d 次" % (
        len(results), occupied, cards, REQ_COUNT["n"]))
    if failed_all:
        log("未采到（502/超时）：%s" % ", ".join(failed_all))
    if days:
        log("已更新的天级归档：%s" % ", ".join(days))
        if args.no_publish:
            log("--no-publish：派生包交由统一流程（run_pipeline.py）收口")
            return 0
        # raw 是唯一事实源，折库收尾就把派生包重出到与 raw 一致，不再需要手工跑 emit
        try:
            import publish
            publish.publish_dates(days, raw_dir=args.raw_dir, log=log)
        except Exception as exc:  # noqa: BLE001
            log("!! 派生包自动重出失败（不影响采集）：%s: %s"
                % (type(exc).__name__, str(exc)[:160]))
    return 0


if __name__ == "__main__":
    sys.exit(main())

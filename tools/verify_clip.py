# -*- coding: utf-8 -*-
"""校验「占用卡时」是否严格裁剪到当天区间 [day_start, day_end]。

对每天每个集群独立复算两种口径，和 _day.json 归档值对比：

  归档值   = _day.json heatmap.clusters[].occupied_card_hours（生产脚本产出）
  裁剪复算 = Σ cards × (min(expires, day_end) − max(created, day_start)) / 3600
  未裁剪   = Σ cards × (expires − created) / 3600      （expires 缺失 → day_end）

按 env_id 去重合并（created 取最早 / expires 取最晚 / 卡数取最大），
gy006 排除、node_ip 为空的记录不参与，与 emit_archive_js.py 口径一致。
"""
import datetime as dt
import glob
import json
import os
import sys

CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "out", "raw")
EXCLUDE = {"gy006"}
DAYS = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]


def parse_ts(v):
    if not v:
        return None
    try:
        d = dt.datetime.fromisoformat(str(v).strip().replace("Z", "+00:00"))
    except ValueError:
        return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=UTC)
    return d.astimezone(UTC)


def cards(env):
    t = 0
    for dev in (env.get("resource_summary") or {}).get("devices") or []:
        try:
            t += int(dev.get("npu") or 0)
        except (TypeError, ValueError):
            pass
    if t == 0:
        t = len(env.get("npu_list") or [])
    return t


def merged_records(day_dir):
    """按 env_id 合并当天各集群 raw 文件，返回 {cluster: {eid: [created, expires, cards]}}。"""
    by_clu = {}
    for fp in glob.glob(os.path.join(day_dir, "*.json")):
        base = os.path.basename(fp)
        if base.startswith("_"):
            continue
        clu = base[:-5]
        if clu in EXCLUDE:
            continue
        rows = json.load(open(fp, encoding="utf-8"))
        if not isinstance(rows, list):
            continue
        recs = by_clu.setdefault(clu, {})
        for env in rows:
            if (env.get("cluster") or "").strip() in EXCLUDE:
                continue
            if not (env.get("node_ip") or "").strip():
                continue
            c = cards(env)
            if c <= 0:
                continue
            eid = env.get("env_id") or ("%s|%s" % (env.get("name"), env.get("cluster")))
            created = parse_ts(env.get("created_at"))
            expires = parse_ts(env.get("expires_at"))
            rec = recs.get(eid)
            if rec is None:
                recs[eid] = [created, expires, c]
            else:
                if created and (rec[0] is None or created < rec[0]):
                    rec[0] = created
                if expires and (rec[1] is None or expires > rec[1]):
                    rec[1] = expires
                if c > rec[2]:
                    rec[2] = c
    return by_clu


def main():
    grand = {"arch": 0.0, "clip": 0.0, "raw": 0.0, "span_pods": 0, "span_extra": 0.0}
    for day in DAYS:
        day_dir = os.path.join(RAW, day)
        dp = os.path.join(day_dir, "_day.json")
        if not os.path.isfile(dp):
            print("%s 缺 _day.json，跳过" % day)
            continue
        doc = json.load(open(dp, encoding="utf-8"))
        y, m, d = (int(x) for x in day.split("-"))
        ds = dt.datetime(y, m, d, tzinfo=CST).astimezone(UTC)
        de = ds + dt.timedelta(days=1)

        # 当天实际采集覆盖（供参考：覆盖不满 24h 时，裁剪基准也应是覆盖窗口）
        cov = sum(doc["heatmap"]["hour_coverage_seconds"]) / 3600.0
        win = doc["window"]
        print("== %s ==  覆盖 %.2fh  窗口 [%s ~ %s]" % (
            day, cov, win.get("start_cst"), win.get("end_cst")))

        recs = merged_records(day_dir)
        arch_by_clu = {cc["cluster"]: (cc.get("occupied_card_hours") or 0.0)
                       for cc in doc["heatmap"]["clusters"] if cc["cluster"] not in EXCLUDE}
        per_clu = {}
        for clu, rr in recs.items():
            clip = raw = span_extra = 0.0
            nspan = 0
            for created, expires, c in rr.values():
                if created is None:
                    continue
                exp = expires or de
                a = max(created, ds)
                b = min(exp, de)
                if b > a:
                    clip += c * (b - a).total_seconds() / 3600.0
                if exp > created:
                    raw += c * (exp - created).total_seconds() / 3600.0
                if created < ds or exp > de:
                    nspan += 1
                    span_extra += c * (max(0.0, (created - a).total_seconds())
                                       + max(0.0, (exp - b).total_seconds())) / 3600.0
            per_clu[clu] = (clip, raw, nspan, span_extra)

        clip = sum(v[0] for v in per_clu.values())
        raw = sum(v[1] for v in per_clu.values())
        span_pods = sum(v[2] for v in per_clu.values())
        span_extra = sum(v[3] for v in per_clu.values())

        arch = sum(arch_by_clu.values())
        print("  归档=%.1f  裁剪复算=%.1f  差=%.3f  |  未裁剪=%.1f（多 %.1f）"
              % (arch, clip, arch - clip, raw, raw - clip))
        print("  跨天 pod=%d，其超出当天区间部分合计 %.1f 卡时（未裁剪口径会误加这么多）"
              % (span_pods, span_extra))
        if abs(arch - clip) > 1.0:
            print("  -- 逐集群差异（归档 − 裁剪复算，仅列 |差|>0.5）--")
            for clu in sorted(set(arch_by_clu) | set(per_clu)):
                aa = arch_by_clu.get(clu, 0.0)
                cc = per_clu.get(clu, (0.0,))[0]
                if abs(aa - cc) > 0.5:
                    print("     %-16s 归档=%9.1f  复算=%9.1f  差=%+8.1f" % (clu, aa, cc, aa - cc))
        grand["arch"] += arch
        grand["clip"] += clip
        grand["raw"] += raw
        grand["span_pods"] += span_pods
        grand["span_extra"] += span_extra

    print("\n==== 5 天合计 ====")
    print("归档=%.1f  裁剪复算=%.1f  未裁剪=%.1f" % (grand["arch"], grand["clip"], grand["raw"]))
    print("归档−裁剪复算 = %.3f 卡时" % (grand["arch"] - grand["clip"]))
    print("未裁剪 − 裁剪 = %.1f 卡时（跨天 pod=%d 个）"
          % (grand["raw"] - grand["clip"], grand["span_pods"]))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()

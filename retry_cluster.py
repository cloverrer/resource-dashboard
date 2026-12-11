# -*- coding: utf-8 -*-
"""补采「某天 · 某个整半点槽 · 某个集群」，并原地修补天级归档。

背景
----
collect_day.py 里某个集群 3 次重试都 502/504 时，会把它记进
`meta.failed`（该集群在这个槽的占用按 0 记）。补采要做的就是：
重新取这一个集群 → 把原始 env 折进 `out/raw/<date>/<cluster>.json`、
把占用加回 `out/raw/<date>/_day.json`，然后把这条失败记录抹掉。

为什么能直接「相加」
--------------------
失败集群在这个槽的占用本来就是 0，所以补回来的卡时直接叠加不会重复计算。
为防止手抖重跑导致翻倍，脚本要求这条 (槽, 集群) 必须还在 `meta.failed` 里；
确实要强行补（例如怀疑数据缺失但没记失败）时显式加 `--force`。

用法
----
    python retry_cluster.py --date 2026-11-30 --slot 14:00-14:30 --cluster cn12-001
    python retry_cluster.py --date 2026-11-30 --start 14:00 --end 14:30 --cluster cn12-001
"""
import argparse
import datetime as dt
import glob
import json
import os
import shutil
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import collect_day as cd  # noqa: E402
import paths  # noqa: E402
import daily  # noqa: E402
import rawio  # noqa: E402


def alive_subset_at(raw_dir, cluster, at_utc):
    """从已有天级 raw 反推该集群在 at 时刻仍存活的 env。

    判定与 tools/rebuild_alive.py 一致：created ≤ at 且（无 expires 或 expires > at），
    同一 env_key 跨天取 created 最早、expires 最晚。
    """
    best = {}
    for day_dir in sorted(glob.glob(os.path.join(raw_dir, "20*-*-*"))):
        if not os.path.isdir(day_dir):
            continue
        path = rawio.find_raw_file(day_dir, cluster)
        if not path:
            continue
        for env in rawio.load_rows(path):
            key = cd.env_key(env)
            created = cd.parse_ts(env.get("created_at"))
            expires = cd.parse_ts(env.get("expires_at"))
            cur = best.get(key)
            if cur is None:
                best[key] = {"created": created, "expires": expires, "env": env}
                continue
            if created and (cur["created"] is None or created < cur["created"]):
                cur["created"] = created
            if cur["expires"] is not None and (expires is None or expires > cur["expires"]):
                cur["expires"] = expires
                cur["env"] = env
    out = {}
    for key, rec in best.items():
        if rec["created"] is not None and rec["created"] > at_utc:
            continue
        if rec["expires"] is not None and rec["expires"] <= at_utc:
            continue
        out[key] = rec["env"]
    return out


def collect_cluster_delta(cluster, start, end, slot_dir, raw_dir, gap):
    """delta 整取一个槽：overlap(槽) = 存活集(槽起点) ∪ created(槽) ∪ released(槽)。

    存活集从已有 raw 反推，created/released 走便宜接口（504 时自动折半）。
    返回 (bucket, "delta")。
    """
    prev = alive_subset_at(raw_dir, cluster, start.astimezone(cd.UTC))
    created = cd.fetch_mode_halving(cluster, start, end, "created", gap)
    released = cd.fetch_mode_halving(cluster, start, end, "released", gap)
    merged = dict(prev)
    for env in created:
        merged[cd.env_key(env)] = env
    for env in released:
        merged[cd.env_key(env)] = env
    rows = list(merged.values())
    cd.log("  %s 槽 %s~%s：存活 %d + created %d + released %d → %d 条" % (
        cluster, start.astimezone(cd.CST).strftime("%m-%d %H:%M"),
        end.astimezone(cd.CST).strftime("%H:%M"), len(prev), len(created), len(released), len(rows)))
    rawio.write_rows(os.path.join(slot_dir, "%s.json" % cluster), rows)
    return cd.aggregate_envs(rows, start, end, cluster), "delta"


def parse_slot(args, base_date):
    if args.slot:
        head, _, tail = args.slot.replace("—", "-").partition("-")
        return cd.parse_cst(head, base_date), cd.parse_cst(tail, base_date)
    if args.start and args.end:
        return cd.parse_cst(args.start, base_date), cd.parse_cst(args.end, base_date)
    raise SystemExit("要么给 --slot HH:MM-HH:MM，要么给 --start / --end")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", required=True, help="统计日（北京时间）2026-11-30")
    ap.add_argument("--slot", default=None, help="整半点槽，如 14:00-14:30")
    ap.add_argument("--start", default=None, help="槽起点（北京时间 HH:MM 或完整 ISO）")
    ap.add_argument("--end", default=None, help="槽终点（北京时间）")
    ap.add_argument("--cluster", required=True)
    ap.add_argument("--raw-dir", default=paths.RAW_DIR)
    ap.add_argument("--gap", type=float, default=0.0)
    ap.add_argument("--overlap", action="store_true",
                    help="用一次 overlap 整取（默认改走 delta：存活集 + created/released，避免大查询 504）")
    ap.add_argument("--force", action="store_true", help="不在 meta.failed 里也补（可能重复计数）")
    args = ap.parse_args()

    base_date = dt.date.fromisoformat(args.date)
    start, end = parse_slot(args, base_date)
    start_cst = start.astimezone(cd.CST).isoformat()
    end_cst = end.astimezone(cd.CST).isoformat()

    day_path = os.path.join(args.raw_dir, args.date, "_day.json")
    day = daily.load_day(day_path)
    if day is None:
        raise SystemExit("没有可修补的天级归档：%s\n（新格式要求 schema=resource-day/1 且带 window.slots）"
                         % day_path)

    failed = day["meta"].get("failed") or []
    hit = [f for f in failed if f.get("cluster") == args.cluster
           and str(f.get("slot") or "").startswith(start_cst[:16])]
    if not hit and not args.force:
        raise SystemExit("%s 在 %s 的 meta.failed 里没有记录，拒绝叠加（确认要补就加 --force）\n"
                         "  槽起点按 %s 比对；当前记录：%s"
                         % (args.cluster, start_cst, start_cst[:16],
                            ", ".join("%s@%s" % (f.get("cluster"), f.get("slot")) for f in failed) or "无"))

    cd.log("补采 %s，槽 %s ~ %s（请求中…）" % (args.cluster, start_cst, end_cst))

    # 隔离的临时 staging：只放这一个槽、只放这一个集群，折库时不会碰到别的槽
    tmp_root = tempfile.mkdtemp(prefix="retry_")
    slot_tag = (args.slot or "custom").replace(":", "")  # Windows 目录名不能带冒号
    slot_dir = os.path.join(tmp_root, "%s_%s" % (args.date, slot_tag))
    try:
        os.makedirs(slot_dir, exist_ok=True)
        try:
            if args.overlap:
                bucket, src = cd.collect_cluster(args.cluster, start, end, slot_dir,
                                                True, args.gap)
            else:
                bucket, src = collect_cluster_delta(args.cluster, start, end, slot_dir,
                                                    args.raw_dir, args.gap)
        except Exception as exc:  # noqa: BLE001
            cd.log("补采仍失败：%s: %s" % (type(exc).__name__, str(exc)[:120]))
            bucket = {"status": "failed"}
        if bucket["status"] == "failed":
            raise SystemExit("补采仍然失败（接口 502/504），天级归档未改动；稍后再试")
        win = {
            "date": args.date,
            "window": {
                "start_cst": start_cst, "end_cst": end_cst,
                "hours": (end - start).total_seconds() / 3600.0,
                "slots": [{"start_cst": start_cst, "end_cst": end_cst,
                           "hours": (end - start).total_seconds() / 3600.0}],
            },
            "heatmap": {"clusters": [{
                "cluster": args.cluster,
                "occupied_by_hour": bucket["hours"],
                "pods": bucket["count"],
                "pods_with_cards": bucket["pods_with_cards"],
            }]},
            "capacity": {},
            "meta": {"sources": {args.cluster: src}, "failed_clusters": []},
        }
        with open(os.path.join(slot_dir, "_window.json"), "w", encoding="utf-8", newline="\n") as fp:
            json.dump(win, fp, ensure_ascii=False, indent=2)
            fp.write("\n")
        folded = daily.fold_stage(tmp_root, raw_dir=args.raw_dir, prune=True)
    finally:
        shutil.rmtree(tmp_root, ignore_errors=True)

    # 抹掉这条失败记录并重算派生值
    day = daily.load_day(day_path)
    day["meta"]["failed"] = [
        f for f in (day["meta"].get("failed") or [])
        if not (f.get("cluster") == args.cluster
                and str(f.get("slot") or "").startswith(start_cst[:16]))
    ]
    day["meta"].setdefault("retried", []).append("%s@%s" % (args.cluster, start_cst))
    daily.recompute(day, args.date)
    with open(day_path, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(day, fp, ensure_ascii=False, indent=2)
        fp.write("\n")

    hm = day["heatmap"]
    cd.log("已修补 %s：占用 %+.1f 卡时 pods=%d status=%s（折进 %s）" % (
        args.cluster, bucket["card_hours"], bucket["count"], bucket["status"],
        ", ".join(folded) or "-"))
    cd.log("天级合计：占用 %.1f 卡时 · 在册 %s 卡 · 剩余失败 %d 条 · 覆盖 %.2f 小时" % (
        hm["occupied_card_hours"], day["capacity"]["total_cards"],
        len(day["meta"]["failed"]), sum(hm["hour_coverage_seconds"]) / 3600.0))
    return 0


if __name__ == "__main__":
    sys.exit(main())

# -*- coding: utf-8 -*-
"""对指定日期，用 raw 重折天级归档的集群占用（一次性/手动重算）。

采集流程已内置该步骤（lib/daily.fold_stage 的 refold=True），本工具用于
对历史日期手动补折，或验证折库结果。口径与 lib/daily.refold_clusters_from_raw 完全一致：
  - 按 env_id 去重（created 取最早 / expires 取最晚 / 卡数取最大）；
  - node_ip 为空、卡数 <= 0 的记录不参与；
  - 裁剪到「当天槽并集」区间（与 emit 的 collect_projects 一致），expires 缺失视为区间末。

用法
----
  python tools/refold_from_raw.py --dates 2026-11-30,2026-12-03,2026-12-04 --dry-run
  python tools/refold_from_raw.py --dates 2026-12-03
"""
import argparse
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "lib"))
import daily  # noqa: E402
import paths  # noqa: E402


def refold(date_str, dry_run):
    day_path = paths.day_json_path(date_str)
    day = daily.load_day(day_path)
    if day is None:
        print("!! %s 缺 _day.json（或非天级槽归档），跳过" % date_str)
        return
    old_total = float(day["heatmap"].get("occupied_card_hours") or 0.0)
    old_rows = {r["cluster"]: sum(float(v or 0.0) for v in (r.get("occupied_by_hour") or []))
                for r in day["heatmap"]["clusters"]}
    changed = daily.refold_clusters_from_raw(day, date_str, paths.RAW_DIR)
    if not changed:
        print("== %s == raw 目录下无对应集群文件，跳过" % date_str)
        return
    daily.recompute(day, date_str)
    new_total = float(day["heatmap"]["occupied_card_hours"])
    print("== %s ==  合计占用卡时 %.1f → %.1f  (%+.1f)" % (
        date_str, old_total, new_total, new_total - old_total))
    for r in day["heatmap"]["clusters"]:
        new = sum(float(v or 0.0) for v in (r.get("occupied_by_hour") or []))
        old = old_rows.get(r["cluster"], 0.0)
        if abs(new - old) > 0.5:
            print("   %-16s %9.1f → %9.1f  (%+.1f)" % (r["cluster"], old, new, new - old))
    if dry_run:
        print("   [dry-run] 未写回")
        return
    daily.write_day(day_path, day)
    print("   已写回 %s" % day_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dates", required=True, help="逗号分隔，如 2026-11-30,2026-12-03")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    for d in [x.strip() for x in args.dates.split(",") if x.strip()]:
        refold(d, args.dry_run)


if __name__ == "__main__":
    main()

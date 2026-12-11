# -*- coding: utf-8 -*-
"""把 staging 残留里的 env 记录折进天级 raw（纯本地，不联网、不删残留）。

背景
----
槽采集是「先落 staging 槽目录，再折进 out/raw/<date>/」两步。中途崩溃或整槽失败时，
staging 目录会留在磁盘上没被折进天级，天级 raw 就出现空洞（典型：某几小时一条记录都没有），
但数据其实还在 staging 里。本工具把这些残留本地折回去，避免为了补几个小时的洞重新联网采集。

扫描范围
--------
  out/raw/_stage/<date>_<HHMM>-<HHMM>/
  out/work/_stage_6h_stale/<date>_<HHMM>-<HHMM>/

日期优先取槽目录里的 _window.json，取不到再从目录名解析。

做什么
------
1. 每个槽目录里的 <cluster>.json 逐份 merge_env_rows 进 out/raw/<date>/<cluster>.json
   （按 env_id 合并，只会补全/升级，不会删除已有记录）；
2. 受影响日期做 carry_forward + refold_clusters_from_raw + recompute + write_day。
   不改 window.slots，所以不会把 6 小时残留槽和已有 1 小时槽混在一起重复计覆盖秒数。

用法
----
  python tools/fold_leftover_stage.py                 # dry-run，只打印将要折什么
  python tools/fold_leftover_stage.py --apply         # 真正写入并重折
  python tools/fold_leftover_stage.py --apply --date 2026-12-03   # 只处理某天
"""
import argparse
import glob
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir, "lib"))
import daily  # noqa: E402
import paths  # noqa: E402
import rawio  # noqa: E402

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOTS = [
    os.path.join(BASE, "out", "raw", "_stage"),
    os.path.join(BASE, "out", "work", "_stage_6h_stale"),
]
DATE_RE = re.compile(r"(\d{4}-\d{2}-\d{2})_")


def slot_date(slot_dir):
    wp = os.path.join(slot_dir, "_window.json")
    if os.path.isfile(wp):
        try:
            win = rawio.load_json(wp) or {}
            d = win.get("date") or (win.get("window") or {}).get("start_cst", "")[:10]
            if d:
                return d
        except Exception:  # noqa: BLE001
            pass
    m = DATE_RE.search(os.path.basename(slot_dir))
    return m.group(1) if m else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="真正写入；缺省只 dry-run")
    ap.add_argument("--date", default=None, help="只处理该日期 YYYY-MM-DD")
    ap.add_argument("--raw-dir", default=paths.RAW_DIR)
    args = ap.parse_args()

    touched = {}
    for root in ROOTS:
        if not os.path.isdir(root):
            continue
        for slot_dir in sorted(d for d in glob.glob(os.path.join(root, "*")) if os.path.isdir(d)):
            date_str = slot_date(slot_dir)
            rel = os.path.relpath(slot_dir, BASE)
            if not date_str:
                print("  跳过（认不出日期）: %s" % rel)
                continue
            if args.date and date_str != args.date:
                continue
            files = rawio.raw_files(slot_dir)
            if not files:
                print("  空槽（只有 capacity/window）: %s" % rel)
                continue
            for fp in files:
                clu = daily.cluster_of(fp)
                rows = rawio.load_rows(fp)
                line = "  %s %s ← %-18s %d 条" % (
                    "折入" if args.apply else "将折", date_str, clu, len(rows))
                if args.apply:
                    daily.merge_env_rows(
                        os.path.join(args.raw_dir, date_str, clu + ".json"), rows)
                print(line)
                touched[date_str] = touched.get(date_str, 0) + len(rows)

    if not args.apply:
        print("\ndry-run：未写入任何数据。加 --apply 执行。")
        return

    print()
    for date_str in sorted(touched):
        day_path = os.path.join(args.raw_dir, date_str, "_day.json")
        day = daily.load_day(day_path)
        if day is None:
            print("  %s 无 _day.json，跳过重折" % date_str)
            continue
        added = daily.carry_forward(args.raw_dir, date_str)
        changed = daily.refold_clusters_from_raw(day, date_str, args.raw_dir)
        if changed or added:
            daily.recompute(day, date_str)
            daily.write_day(day_path, day)
        print("  重折 %s：carry_forward=%s refold集群=%s" % (date_str, added, changed))

    if touched:
        import publish
        publish.publish_dates(touched, raw_dir=args.raw_dir)


if __name__ == "__main__":
    main()

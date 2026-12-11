# -*- coding: utf-8 -*-
"""容量快照补采 CLI（线程池版实现在 lib/capacity_fetch.py）。

用法
----
  python tools/backfill_capacity.py --start 2026-12-05T00:00 --end 2026-12-11T11:00 \
      --chunk-minutes 360 --threads 5
"""
import argparse
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, "lib"))
import capacity_fetch  # noqa: E402
import paths  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--start", required=True, help="北京时间 YYYY-MM-DDTHH:MM")
    ap.add_argument("--end", required=True, help="北京时间 YYYY-MM-DDTHH:MM")
    ap.add_argument("--chunk-minutes", type=int, default=360, help="分片宽度，默认 360（6 小时）")
    ap.add_argument("--threads", type=int, default=5, help="并发线程数，默认 5")
    ap.add_argument("--gap", type=float, default=5.0, help="分片提交间隔秒数，默认 5")
    ap.add_argument("--raw-dir", default=paths.RAW_DIR)
    args = ap.parse_args()

    start = capacity_fetch.parse_cst(args.start)
    end = capacity_fetch.parse_cst(args.end)
    if end <= start:
        raise SystemExit("end 必须晚于 start")
    capacity_fetch.backfill(start, end, chunk_minutes=args.chunk_minutes,
                            threads=args.threads, gap=args.gap,
                            raw_dir=args.raw_dir)
    return 0


if __name__ == "__main__":
    sys.exit(main())

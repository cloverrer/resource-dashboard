# -*- coding: utf-8 -*-
"""按 out/raw 里所有已完成天级归档的日期重出派生包，并重建 days.js。

用途：机型口径 / 出包逻辑变更后，一次性把历史包刷成新口径（raw 是唯一事实源）。
用法：
    python tools/republish.py            # 重出全部有 _day.json 的日期
    python tools/republish.py 2026-12-03 # 只重出指定日期
"""
import os
import sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(BASE, "lib"))
sys.path.insert(0, BASE)
import paths     # noqa: E402
import publish   # noqa: E402


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    if args:
        dates = args
    else:
        raw = paths.RAW_DIR
        dates = sorted(d for d in os.listdir(raw)
                       if os.path.isfile(os.path.join(raw, d, "_day.json")))
    print("重出日期：%s" % ", ".join(dates))
    ok = publish.publish_dates(dates)
    print("完成 %d 天：%s" % (len(ok), ", ".join(ok)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

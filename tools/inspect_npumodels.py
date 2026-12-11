# -*- coding: utf-8 -*-
"""交叉统计 config/npu_models 里 deviceModel(服务器形态) × npuModel(卡型号)。"""
import json
import sys
from collections import Counter, defaultdict

P = r"c:\Users\Administrator\Downloads\openlibing看板导出与不达标分析_参考包\resource-dashboard\config\npu_models\2026-12-03.json"


def main():
    with open(P, "r", encoding="utf-8") as f:
        d = json.load(f)
    data = d["data"]
    print("data keys:", list(data.keys()))
    print("total=%r page=%r pageSize=%r" % (data.get("total"), data.get("page"), data.get("pageSize")))
    recs = data["records"]
    print("records:", len(recs), "keys:", list(recs[0].keys()))
    print("records[0] (截断):", json.dumps({k: recs[0][k] for k in recs[0] if k != "machines"},
                                          ensure_ascii=False)[:400])

    dev, npu = Counter(), Counter()
    cross = defaultdict(Counter)
    pool_dev = defaultdict(Counter)
    n = 0
    for r in recs:
        pool = r.get("resourcePoolName") or r.get("location") or ""
        for m in (r.get("machines") or []):
            n += 1
            dm = (m.get("deviceModel") or "").strip()
            nm = (m.get("npuModel") or "").strip()
            dev[dm] += 1
            npu[nm] += 1
            cross[nm][dm] += 1
            pool_dev[pool][dm] += 1

    print("machines 总数:", n)
    print("---- deviceModel 取值 ----")
    for k, c in dev.most_common():
        print("  %-42s %d" % (repr(k), c))
    print("---- npuModel 取值 ----")
    for k, c in npu.most_common():
        print("  %-30s %d" % (k, c))
    print("---- npuModel × deviceModel ----")
    for nm, cnt in cross.items():
        print("  %s:" % nm)
        for dm, c in cnt.most_common():
            print("      %-42s %d" % (repr(dm), c))
    print("---- 资源池 × deviceModel ----")
    for pool, cnt in pool_dev.items():
        print("  %s: %s" % (pool, dict(cnt)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

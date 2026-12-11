# -*- coding: utf-8 -*-
"""看一眼按天合并后的归档：覆盖秒数、合计、以及指定资源池的逐小时值。"""
import json
import sys

path = sys.argv[1]
want = sys.argv[2] if len(sys.argv) > 2 else None
day = sys.argv[3] if len(sys.argv) > 3 else "2026-11-30"

s = open(path, encoding="utf-8").read()
key = "window.RESOURCE_DAYS['%s'] = " % day
body = s[s.index(key) + len(key):].strip()
if body.endswith(";"):
    body = body[:-1]
d = json.loads(body)
h = d.get("heatmap") or d

print("top keys:", list(d.keys()))
print("windows:", d.get("windows"))
print("coverage_seconds:", [(i, v) for i, v in enumerate(h.get("hour_coverage_seconds") or []) if v])
print("totals_by_hour:", [(i, v) for i, v in enumerate(h.get("totals_by_hour") or []) if v])
print("totals_avg_by_hour:", [(i, v) for i, v in enumerate(h.get("totals_avg_by_hour") or []) if v])
print("occupied:", h.get("occupied_card_hours"), "capacity:", h.get("capacity_card_hours"),
      "util:", h.get("utilization"))

rows = h.get("clusters") or []
if rows:
    print("row keys:", list(rows[0].keys()))
if want:
    for r in rows:
        name = r.get("cluster") or r.get("name")
        if name == want:
            print(json.dumps(r, ensure_ascii=False, indent=2))

# -*- coding: utf-8 -*-
"""只读核对：拆归档 js，核对 已分配 / 未分配 / Pod占用 的口径是否自洽。"""
import json
import re
import io
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")


def load(path):
    with open(path, encoding="utf-8") as fp:
        txt = fp.read()
    i = txt.index("window.RESOURCE_DAYS['")
    i = txt.index("=", i) + 1
    # 到最后一个 "};" 之前
    j = txt.rindex("};")
    obj = txt[i:j + 1]
    return json.loads(obj)


for day, path in [
    ("2026-12-01", "out/archive/2026/2026-12/2026-12-01.js"),
    ("2026-12-02", "out/archive/2026/2026-12/2026-12-02.js"),
]:
    a = load(path)
    cap_cards = a["capacity"]["total_cards"]
    cov = a["hour_coverage_seconds"]
    tot = a["totals_by_hour"]
    hours = sum(cov) / 3600.0
    cap = cap_cards * hours
    occupied = sum(tot)
    projs = a["projects"]
    sum_proj = sum(p["card_hours"] for p in projs)
    un = [p for p in projs if p["name"] == "未归属"]
    un_h = sum(p["card_hours"] for p in un)
    attr = sum_proj - un_h
    print("== %s ==" % day)
    print("  覆盖小时=%.3f  total_cards(单一标量)=%s" % (hours, cap_cards))
    print("  资源整体卡时(cap)      = %10.3f" % cap)
    print("  Pod占用(Σtotals_by_hour)= %10.3f" % occupied)
    print("  项目卡时合计(Σprojects)  = %10.3f   ← 与 Pod占用差 %.3f" % (sum_proj, sum_proj - occupied))
    print("  未归属卡时(unHours)      = %10.3f" % un_h)
    print("  已分配(attr)            = %10.3f" % attr)
    print("  attr+un = %.3f  (应 == Pod占用 %.3f)" % (attr + un_h, occupied))
    print("  未归属条目: " + ", ".join("%s=%.2f(pods=%s)" % (p["name"], p["card_hours"], p.get("pods")) for p in un))
    print("  projects 条数=%d  明细:" % len(projs))
    for p in sorted(projs, key=lambda x: -x["card_hours"]):
        print("     %-28s %10.2f  pods=%s" % (p["name"][:28], p["card_hours"], p.get("pods")))
    # 逐年小时覆盖 & 占用
    print("  hour_coverage_seconds:", [round(v) for v in cov])
    print("  totals_by_hour:       ", [round(v, 1) for v in tot])
    print()

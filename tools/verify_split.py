# -*- coding: utf-8 -*-
"""校验 910C 拆分为 800I/800T 后各日派生的机型口径一致性。"""
import json
import os
import re

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCHIVE = os.path.join(BASE, "out", "archive")
DATES = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
BARE = "Ascend 910 C"


def load(date):
    y = date[:4]
    p = os.path.join(ARCHIVE, y, "%s-%s" % (y, date[5:7]), date + ".js")
    with open(p, encoding="utf-8") as fp:
        txt = fp.read()
    m = re.search(r"window\.RESOURCE_DAYS\['[^']+'\]\s*=\s*(\{.*\})\s*;\s*$",
                  txt, re.S)
    return json.loads(m.group(1))


def names_of(md):
    out = set()
    if isinstance(md, dict):
        out.update(md.keys())
    elif isinstance(md, list):
        for m in md:
            if isinstance(m, dict):
                out.add(m.get("name") or m.get("model") or m.get("type"))
            else:
                out.add(m)
    return out


def main():
    print("=" * 96)
    for date in DATES:
        doc = load(date)
        pools = doc.get("pools") or []
        pnames = [p.get("name") for p in pools]
        pool_ch = sum(float(p.get("card_hours") or 0) for p in pools)
        pool_cards = sum(int(p.get("cards") or 0) for p in pools)
        occ = float(doc.get("occupied_card_hours") or 0)
        cap = doc.get("capacity") or {}
        cap_cards = int(cap.get("total_cards") or 0)

        clu_models = set()
        for c in doc.get("clusters") or []:
            clu_models |= names_of(c.get("models"))
        five = names_of((doc.get("capacity_5min") or {}).get("models"))

        has_i = "910C-800I" in pnames
        has_t = "910C-800T" in pnames
        bare_pool = BARE in pnames
        bare_anywhere = (BARE in clu_models) or (BARE in five)

        print("【%s】pools=%d" % (date, len(pnames)))
        print("   机型(pools)：%s" % ", ".join(sorted(pnames)))
        print("   拆分落地：800I=%s 800T=%s | 裸 '%s' 残留：pools=%s 集群/5min=%s"
              % (has_i, has_t, BARE, bare_pool, bare_anywhere))
        d_ch = pool_ch - occ
        d_cards = pool_cards - cap_cards
        print("   卡时合计 pools=%.2f vs 顶层 occupied=%.2f  差=%.2f"
              % (pool_ch, occ, d_ch))
        print("   卡数合计 pools=%d vs capacity.total=%d  差=%d"
              % (pool_cards, cap_cards, d_cards))
        for p in pools:
            if str(p.get("name", "")).startswith("910C"):
                print("     %-11s cards=%s card_hours=%.2f"
                      % (p.get("name"), p.get("cards"), float(p.get("card_hours") or 0)))
        print("-" * 96)


if __name__ == "__main__":
    main()

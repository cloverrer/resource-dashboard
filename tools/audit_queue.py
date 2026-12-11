# -*- coding: utf-8 -*-
"""为什么没占满还排队：把「每集群/每小时的使用率」和「排队卡时」对齐看。"""
import datetime as dt
import glob
import io
import json
import os
import re
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc
RX = re.compile(r"(\d+(?:\.\d+)?)(h|m|s|ms)")


def sec(s):
    t = 0.0
    for v, u in RX.findall(s or ""):
        v = float(v)
        t += v * 3600 if u == "h" else v * 60 if u == "m" else v if u == "s" else v / 1000
    return t


def ts(s):
    if not s:
        return None
    d = dt.datetime.fromisoformat(str(s).replace("Z", "+00:00"))
    return d if d.tzinfo else d.replace(tzinfo=UTC)


def cards(e):
    t = sum(int(d.get("npu") or 0) for d in ((e.get("resource_summary") or {}).get("devices") or []))
    return t or len(e.get("npu_list") or [])


def over(a, b, h0, h1):
    s = max(a, h0)
    e = min(b, h1)
    return max(0.0, (e - s).total_seconds())


for day in ["2026-12-02"]:
    y, m, d = (int(x) for x in day.split("-"))
    ds = dt.datetime(y, m, d, tzinfo=CST)
    daydoc = json.load(open("out/raw/%s/_day.json" % day, encoding="utf-8"))
    hmm = daydoc["heatmap"]
    cov = hmm["hour_coverage_seconds"]
    covered = [i for i in range(24) if cov[i] > 0]
    de = ds + dt.timedelta(hours=sum(cov) / 3600.0)
    cap_cards = daydoc["capacity"]["total_cards"]

    per = {}      # cluster -> dict
    hourly = {h: {"occ": 0.0, "cap": 0.0, "q": 0.0, "qn": 0, "wc": 0.0, "cn": 0} for h in covered}
    for f in sorted(glob.glob("out/raw/%s/*.json" % day)):
        base = os.path.basename(f)
        if base.startswith("_") or "alive" in base:
            continue
        cl = base[:-5]
        rec = per.setdefault(cl, {"occh": 0.0, "caph": 0.0, "qh": 0.0, "qn": 0, "n": 0, "waits": [], "peak": [0.0] * 24})
        envs = json.load(open(f, encoding="utf-8"))
        seen = set()
        for e in envs:
            k = e.get("env_id")
            if k in seen:
                continue
            seen.add(k)
            rec["n"] += 1
            c = cards(e)
            if c <= 0:
                continue
            ca = ts(e.get("created_at"))
            if ca is None:
                continue
            ex = ts(e.get("expires_at")) or de
            s = max(ca, ds)
            en = min(ex, de)
            if en > s:
                for h in covered:
                    h0 = ds + dt.timedelta(hours=h)
                    h1 = h0 + dt.timedelta(hours=1)
                    o = over(s, en, h0, h1) / 3600.0
                    if o:
                        rec["occh"] += c * o
                        rec["peak"][h] += c * o
                        hourly[h]["occ"] += c * o
            w = sec(e.get("wait_duration"))
            if w > 0:
                rec["qn"] += 1
                rec["qh"] += c * w / 3600.0
                rec["waits"].append(w)
                hw = int((ca - ds).total_seconds() // 3600)
                if 0 <= hw < 24:
                    hourly[hw]["q"] += c * w / 3600.0
                    hourly[hw]["qn"] += 1
        rec["caph"] = sum(1 for h in covered) * 0.0  # 占位

    # 每集群：容量/占用/峰值小时使用/排队
    print("== %s（%d 小时窗口，总卡数 %d）==" % (day, len(covered), cap_cards))
    print("  %-16s %8s %9s %8s %9s %8s %9s %8s" % ("cluster", "卡数", "容量卡时", "占用卡时", "日均使用", "峰值小时", "排队卡时", "p90等待"))
    for cl in sorted(per, key=lambda k: -per[k]["qh"]):
        r = per[cl]
        caph = None
    # 需要各集群卡数：从 _day.json 取
    cmap = {c["cluster"]: c for c in hmm["clusters"]}
    for cl in sorted(per, key=lambda k: -per[k]["qh"]):
        r = per[cl]
        c = cmap.get(cl, {})
        cc = c.get("total_cards") or 0
        caph = cc * len(covered)
        util = r["occh"] / caph * 100 if caph else 0
        # 峰值小时使用
        peak = 0.0
        for h in covered:
            hh = (r["peak"][h] / cc * 100) if cc else 0
            peak = max(peak, hh)
        ws = sorted(r["waits"])
        p90 = ws[int(len(ws) * 0.9)] if ws else 0
        print("  %-16s %8d %9.0f %9.0f %7.1f%% %7.1f%% %9.1f %7.0fs" % (
            cl, cc, caph, r["occh"], util, peak, r["qh"], p90))
    tot_caph = cap_cards * len(covered)
    tot_occ = sum(r["occh"] for r in per.values())
    tot_q = sum(r["qh"] for r in per.values())
    print("  %-16s %8d %9.0f %9.0f %7.1f%% %38.1f" % ("合计", cap_cards, tot_caph, tot_occ, tot_occ / tot_caph * 100, tot_q))

    print("\n  逐小时（全集群）：使用% / 排队卡时 / 排队条数")
    for h in covered:
        u = hourly[h]["occ"] / (cap_cards * 1.0) * 100
        bar = "#" * int(round(u / 2))
        print("    %02d:00  %5.1f%% %-28s 排队 %7.1f 卡时  %4d 条" % (h, u, bar, hourly[h]["q"], hourly[h]["qn"]))

    # 排队等待时长分布
    allw = sorted(w for r in per.values() for w in r["waits"])
    if allw:
        n = len(allw)
        def pct(p):
            return allw[min(n - 1, int(n * p))]
        print("\n  排队时长分位（>0 的 %d 条）：p50=%.0fs p75=%.0fs p90=%.0fs p99=%.0fs max=%.0fs" % (
            n, pct(.5), pct(.75), pct(.9), pct(.99), allw[-1]))
        for th in (60, 300, 900, 3600):
            print("    ≥%4ds: %d 条 (%.1f%%)" % (th, sum(1 for w in allw if w >= th), 100.0 * sum(1 for w in allw if w >= th) / n))

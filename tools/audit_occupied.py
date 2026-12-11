# -*- coding: utf-8 -*-
"""独立复算：占用卡时 = Σ pods(cards × 窗口内在线秒数 / 3600)，与 _day.json / 归档 对比。"""
import datetime as dt
import io
import json
import os
import sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")

CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc
RAW = "out/raw"


def parse_ts(s):
    if not s:
        return None
    try:
        d = dt.datetime.fromisoformat(str(s).replace("Z", "+00:00"))
    except ValueError:
        return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=UTC)
    return d


def pod_cards(env):
    devs = (env.get("resource_summary") or {}).get("devices") or []
    t = 0
    for d in devs:
        try:
            t += int(d.get("npu") or 0)
        except (TypeError, ValueError):
            pass
    if t == 0:
        t = len(env.get("npu_list") or [])
    return t


def audit(day_iso):
    y, m, d = (int(x) for x in day_iso.split("-"))
    day_start = dt.datetime(y, m, d, tzinfo=CST)
    day_end = day_start + dt.timedelta(days=1)

    day = json.load(open(os.path.join(RAW, day_iso, "_day.json"), encoding="utf-8"))
    hm = day["heatmap"]
    covered = sum(hm["hour_coverage_seconds"]) / 3600.0
    day_end = day_start + dt.timedelta(hours=covered)   # 只覆盖到实际采到的小时

    print("== %s ==（独立复算 vs 归档）" % day_iso)
    print("  %-16s %10s %10s %10s | %8s %8s %9s" % (
        "cluster", "复算卡时", "归档卡时", "差", "env", "有卡", "缺expires"))
    tot_mine = 0.0
    tot_file = 0.0
    for c in hm["clusters"]:
        name = c["cluster"]
        path = os.path.join(RAW, day_iso, "%s.json" % name)
        envs = json.load(open(path, encoding="utf-8")) if os.path.isfile(path) else []
        ids = set()
        dup = 0
        ch = 0.0
        with_cards = 0
        miss_exp = 0
        miss_hours = 0.0
        clipped = 0
        for e in envs:
            eid = e.get("env_id")
            if eid in ids:
                dup += 1
            ids.add(eid)
            created = parse_ts(e.get("created_at"))
            if created is None:
                continue
            expires = parse_ts(e.get("expires_at"))
            if expires is None:
                expires = day_end
                miss_exp += 1
            s = max(created, day_start)
            en = min(expires, day_end)
            if en <= s:
                continue
            cards = pod_cards(e)
            if cards <= 0:
                continue
            with_cards += 1
            if created < day_start:
                clipped += 1
            h = cards * (en - s).total_seconds() / 3600.0
            ch += h
            if parse_ts(e.get("expires_at")) is None:
                miss_hours += h
        file_ch = c["occupied_card_hours"] or 0.0
        tot_mine += ch
        tot_file += file_ch
        print("  %-16s %10.3f %10.3f %10.3f | %8d %8d %9d(%.0f时)  dup=%d clip=%d" % (
            name, ch, file_ch, ch - file_ch, len(envs), with_cards, miss_exp, miss_hours, dup, clipped))

    print("  %-16s %10.3f %10.3f %10.3f" % ("合计", tot_mine, tot_file, tot_mine - tot_file))
    print("  _day.occupied_card_hours = %.3f | capacity_card_hours = %.3f | util=%.4f" % (
        hm["occupied_card_hours"], hm["capacity_card_hours"], hm["utilization"]))

    # 每小时占用是否越界（> 该小时容量 = 总卡数）
    cap_cards = day["capacity"]["total_cards"]
    cov = hm["hour_coverage_seconds"]
    over = []
    for h in range(24):
        if cov[h] > 0 and hm["totals_by_hour"][h] > cap_cards * (cov[h] / 3600.0) + 1e-6:
            over.append((h, round(hm["totals_by_hour"][h], 1), round(cap_cards * cov[h] / 3600.0, 1)))
    print("  每小时占用越界(=占用>该小时容量)的小时: %s" % (over if over else "无"))
    print()


for day_iso in ["2026-12-01", "2026-12-02"]:
    audit(day_iso)

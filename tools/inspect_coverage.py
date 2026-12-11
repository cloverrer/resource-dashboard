# -*- coding: utf-8 -*-
"""验证 config/npu_models 的 machine(ip/deviceModel) 能否覆盖 raw env 的 node_ip。"""
import glob
import json
import os
import sys
from collections import Counter

ROOT = r"c:\Users\Administrator\Downloads\openlibing看板导出与不达标分析_参考包\resource-dashboard"
DAY = "2026-12-03"


def main():
    # 1) ip -> (npuModel, deviceModel)
    with open(os.path.join(ROOT, "config", "npu_models", DAY + ".json"), "r", encoding="utf-8") as f:
        d = json.load(f)
    ip_dev, ip_npu = {}, {}
    ip_ok = 0
    for r in d["data"]["records"]:
        for m in (r.get("machines") or []):
            ip = (m.get("ip") or "").strip()
            if ip:
                ip_ok += 1
                ip_dev[ip] = (m.get("deviceModel") or "").strip()
                ip_npu[ip] = (m.get("npuModel") or "").strip()
    print("machines 带 ip:", ip_ok, "唯一 ip:", len(ip_dev))

    # 2) raw env node_ip 覆盖
    raw_dir = os.path.join(ROOT, "out", "raw", DAY)
    env_ips = Counter()
    env_npu = Counter()
    total_env = 0
    for fp in glob.glob(os.path.join(raw_dir, "*.json")):
        base = os.path.basename(fp)
        if base.startswith("_"):
            continue
        with open(fp, "r", encoding="utf-8") as f:
            try:
                recs = json.load(f)
            except Exception:
                continue
        if not isinstance(recs, list):
            continue
        for e in recs:
            # 可能有 npu 卡
            has_npu = False
            for dv in (e.get("resource_summary", {}) or {}).get("devices", []) or []:
                if (dv.get("npu") or 0) > 0:
                    has_npu = True
            if not has_npu:
                continue
            total_env += 1
            nip = (e.get("node_ip") or "").strip()
            env_ips[nip] += 1
            env_npu[ip_npu.get(nip, "NOT_FOUND" if nip else "EMPTY")] += 1

    matched = sum(c for ip, c in env_ips.items() if ip in ip_dev)
    unmatched = total_env - matched
    print("raw 有 NPU 的 env 数:", total_env)
    print("  node_ip 命中 machines:", matched)
    print("  未命中:", unmatched)
    print("  node_ip 为空:", env_ips.get("", 0))

    print("---- env 按 npuModel（当前口径） ----")
    for k, c in env_npu.most_common():
        print("  %-30s %d" % (k, c))

    print("---- 910C 的 env 按 deviceModel 拆 ----")
    c_device = Counter()
    for e_npu, c in env_npu.items():
        pass
    # 精确按 ip 统计 910C
    dev_for_910c = Counter()
    for ip, c in env_ips.items():
        nm = ip_npu.get(ip, "")
        if "910 C" in nm or "910C" in nm:
            dev_for_910c[ip_dev.get(ip, "")] += c
    for k, c in dev_for_910c.most_common():
        print("  %-42s %d" % (repr(k), c))
    return 0


if __name__ == "__main__":
    sys.exit(main())

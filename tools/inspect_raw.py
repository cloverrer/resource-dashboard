# -*- coding: utf-8 -*-
"""检查云上 raw 数据结构，寻找可区分机型（800i/800t）的字段。"""
import json
import sys
from collections import Counter

ROOT = r"c:\Users\Administrator\Downloads\openlibing看板导出与不达标分析_参考包\resource-dashboard\out\raw"


def keys_sample(path, label):
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    print("=" * 70)
    print("%s  (%s)" % (label, path.split("\\")[-1]))
    print("top type:", type(data).__name__)
    if isinstance(data, dict):
        print("top keys:", list(data.keys())[:20])
    # 找记录列表
    recs = None
    if isinstance(data, list):
        recs = data
    elif isinstance(data, dict):
        for k in ("envs", "records", "items", "data", "list"):
            if isinstance(data.get(k), list):
                recs = data[k]
                break
    if recs:
        print("records:", len(recs))
        r0 = recs[0]
        print("record keys:", list(r0.keys()))
        print("sample:", json.dumps(r0, ensure_ascii=False)[:1200])
    return data


def main():
    d = r"%s\2026-12-03" % ROOT
    keys_sample(d + r"\sz-lab.json", "cluster sz-lab")
    keys_sample(d + r"\_day.json", "_day")
    keys_sample(d + r"\_capacity.json", "_capacity")
    return 0


if __name__ == "__main__":
    sys.exit(main())

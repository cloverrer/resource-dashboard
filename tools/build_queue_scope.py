# -*- coding: utf-8 -*-
"""生成队列采集范围配置 config/queue_scope.json。

把 community_repos.json 里的仓库，按「PR 归档里实测到的 CI 平台」分流成
gitcode / github / codearts / unknown，供 collect_queue.py 决定用哪个 API 采排队。

平台判定来源：openlibing-pr-rca 归档每条 run 的 identity.platform
（gitcode / github / codearts…），按仓统计出现最多的那个平台作为该仓归属。
repoUrl（如 https://gitcode.com/Ascend/pytorch.git）用来还原 owner/repo 全名。

用法：
    python tools/build_queue_scope.py
    python tools/build_queue_scope.py --archive <pr-rca>/out/archive --out config/queue_scope.json
"""
import argparse
import collections
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DFT_ARCHIVE = os.path.join(os.path.dirname(ROOT), "openlibing-pr-rca", "out", "archive")
DFT_COMMUNITY = os.path.join(ROOT, "config", "community_repos.json")
DFT_OUT = os.path.join(ROOT, "config", "queue_scope.json")
RX_URL = re.compile(r"https?://[^/]+/([^/]+)/([^/#?]+)")


def full_name(url):
    m = RX_URL.match((url or "").strip())
    if not m:
        return None
    repo = m.group(2)
    if repo.endswith(".git"):
        repo = repo[:-4]
    return "%s/%s" % (m.group(1), repo)


def derive_platforms(archive):
    """返回 repo 全名 -> {platform: 次数}。"""
    seen = collections.defaultdict(collections.Counter)
    for dd in sorted(d for d in os.listdir(archive) if d[:1].isdigit()):
        for fp in sorted(glob.glob(os.path.join(archive, dd, "*.json"))):
            try:
                data = json.load(open(fp, encoding="utf-8"))
            except (ValueError, OSError):
                continue
            repos = data.get("repos") or {}
            items = repos.values() if isinstance(repos, dict) else repos
            for r in items:
                if not isinstance(r, dict):
                    continue
                if not (r.get("runs") or []):
                    continue
                fn = full_name(r.get("repoUrl"))
                if not fn:
                    continue
                for run in r["runs"]:
                    ci = ((run.get("identity") or {}).get("platform") or "").strip().lower()
                    if ci:
                        seen[fn][ci] += 1
    return seen


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--archive", default=DFT_ARCHIVE)
    ap.add_argument("--community", default=DFT_COMMUNITY)
    ap.add_argument("--out", default=DFT_OUT)
    args = ap.parse_args()

    comm = json.load(open(args.community, encoding="utf-8"))
    communities = comm.get("communities") or {}
    derived = derive_platforms(args.archive)

    platforms = collections.defaultdict(list)
    unknown = []
    for cname, reps in communities.items():
        for rn in reps:
            c = derived.get(rn)
            if not c:
                unknown.append({"repo": rn, "community": cname, "reason": "no-run-in-archive"})
                continue
            plat = c.most_common(1)[0][0]
            entry = {"repo": rn, "community": cname, "runs": sum(c.values()),
                     "mixed": sorted(c) if len(c) > 1 else None}
            platforms[plat].append(entry)

    for plat in platforms:
        platforms[plat].sort(key=lambda e: (-e["runs"], e["repo"]))

    doc = {
        "_doc": {
            "purpose": "队列采集范围：按 CI 平台分流社区仓库，供 collect_queue.py 选 API",
            "platforms": sorted(platforms),
            "source_community": os.path.relpath(args.community, ROOT),
            "source_archive": args.archive,
        },
        "platforms": {k: platforms[k] for k in sorted(platforms)},
        "unknown": unknown,
    }
    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    with open(args.out, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(doc, fp, ensure_ascii=False, indent=2)
        fp.write("\n")

    print("已写出 %s" % args.out)
    for plat in sorted(platforms):
        names = [e["repo"] for e in platforms[plat]]
        print("  %-10s %2d 仓: %s" % (plat, len(names), ", ".join(names)))
    if unknown:
        print("  %-10s %2d 仓: %s" % ("unknown", len(unknown),
                                      ", ".join(e["repo"] for e in unknown)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

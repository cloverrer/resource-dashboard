# -*- coding: utf-8 -*-
"""从 PR 看板（openlibing-pr-rca）的 step_1_scope.json 生成「社区 -> 仓库」映射。

PR 看板第 1 步输出的 communities[].repos[] 带 repoUrl，
形如 https://gitcode.com/Ascend/pytorch.git，去掉域名与 .git 即得「组织/仓库」全名。
资源看板的 env 记录里 extend_env_comments 已经能拿到同样的「组织/仓库」全名，
两边一撞就能把资源归到 PR 看板的社区上，不再靠 organization 字段硬归纳。

用法：
    python tools/build_community_map.py
    python tools/build_community_map.py --scope ../openlibing-pr-rca/out/work/step_1_scope.json
    python tools/build_community_map.py --check          # 只校验现有映射是否落后于 PR 看板
"""
import argparse
import datetime as dt
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "lib"))
import paths  # noqa: E402

DEFAULT_SCOPE = os.path.join(
    os.path.dirname(paths.ROOT),
    "openlibing-pr-rca", "out", "work", "step_1_scope.json")

URL_RE = re.compile(r"^https?://[^/]+/(.+?)(?:\.git)?/?$")


def repo_full_name(url):
    """https://gitcode.com/Ascend/pytorch.git -> Ascend/pytorch"""
    m = URL_RE.match((url or "").strip())
    return m.group(1) if m else None


def build(scope_path):
    with open(scope_path, "r", encoding="utf-8") as f:
        scope = json.load(f)
    communities = {}
    for c in scope.get("communities", []):
        name = (c.get("name") or "").strip()
        if not name:
            continue
        repos = []
        for r in c.get("repos", []):
            fn = repo_full_name(r.get("repoUrl"))
            if fn and fn not in repos:
                repos.append(fn)
        communities[name] = sorted(repos)
    return {
        "_doc": {
            "purpose": "社区 ↔ 仓库映射：资源看板按仓库全名把 env 归到 PR 看板的社区",
            "source": os.path.relpath(scope_path, paths.ROOT).replace("\\", "/"),
            "scopeRange": "%s ~ %s" % (scope.get("startDate"), scope.get("endDate")),
            "generatedAt": dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "communities": len(communities),
            "repos": sum(len(v) for v in communities.values()),
        },
        "communities": dict(sorted(communities.items())),
    }


def load_overrides(path):
    """人工维护段（仓库级 overrides / 组织级 orgOverrides），重新生成时原样保留。"""
    if not os.path.isfile(path):
        return {}, {}
    try:
        with open(path, "r", encoding="utf-8") as f:
            raw = json.load(f) or {}
    except (OSError, ValueError):
        return {}, {}
    return (raw.get("overrides") or {}, raw.get("orgOverrides") or {})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--scope", default=DEFAULT_SCOPE, help="PR 看板 step_1_scope.json 路径")
    ap.add_argument("--out", default=paths.COMMUNITY_MAP)
    ap.add_argument("--check", action="store_true", help="只比对，不写盘")
    args = ap.parse_args()

    if not os.path.isfile(args.scope):
        print("找不到 PR 看板范围文件：%s" % args.scope)
        return 2
    data = build(args.scope)
    n_c = data["_doc"]["communities"]
    n_r = data["_doc"]["repos"]
    print("PR 看板范围：%d 个社区 / %d 个仓库" % (n_c, n_r))
    for name, repos in data["communities"].items():
        print("  %-18s %2d" % (name, len(repos)))

    if args.check:
        if not os.path.isfile(args.out):
            print("\n现有映射缺失：%s" % args.out)
            return 1
        with open(args.out, "r", encoding="utf-8") as f:
            old = json.load(f)
        same = old.get("communities") == data["communities"]
        print("\n与现有映射%s" % ("一致" if same else "不一致，需重新生成"))
        if not same:
            for name in sorted(set(old.get("communities", {})) | set(data["communities"])):
                a = set(old.get("communities", {}).get(name, []))
                b = set(data["communities"].get(name, []))
                if a != b:
                    print("  %-18s +%s -%s" % (name, sorted(b - a), sorted(a - b)))
        return 0 if same else 1

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    overrides, org_overrides = load_overrides(args.out)
    if overrides:
        data["overrides"] = overrides
    if org_overrides:
        data["orgOverrides"] = org_overrides
    with open(args.out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1, sort_keys=False)
        f.write("\n")
    print("\n已写入：%s" % args.out)
    return 0


if __name__ == "__main__":
    sys.exit(main())

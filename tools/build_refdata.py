# -*- coding: utf-8 -*-
"""把 config/community_repos.json 转成页面可引用的 out/html/js/refdata.js。

页面最底部的「项目与仓库映射」速查表直接读 window.RESOURCE_REF.communityRepos，
不依赖网络请求，也不引用 out/html 目录外的文件（TRAE 预览/分享只打包 out/html）。

用法：
    python tools/build_refdata.py
"""
import datetime
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "config", "community_repos.json")
DST = os.path.join(ROOT, "out", "html", "js", "refdata.js")
HEAD = "/* 由 tools/build_refdata.py 生成，请勿手改；数据源 config/community_repos.json */\n"


def main():
    with open(SRC, encoding="utf-8") as fp:
        doc = json.load(fp)
    communities = doc.get("communities") or {}
    payload = {
        "communityRepos": communities,
        "meta": {
            "communities": len(communities),
            "repos": sum(len(v) for v in communities.values()),
            "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        },
    }
    os.makedirs(os.path.dirname(DST), exist_ok=True)
    body = json.dumps(payload, ensure_ascii=False, indent=1)
    with open(DST, "w", encoding="utf-8", newline="\n") as fp:
        fp.write(HEAD + "window.RESOURCE_REF = " + body + ";\n")
    print("已生成 %s（%d 个项目 / %d 个仓库）" % (
        DST, payload["meta"]["communities"], payload["meta"]["repos"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())

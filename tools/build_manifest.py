# -*- coding: utf-8 -*-
"""把 out/archive 下所有按日数据包（YYYY/YYYY-MM/<date>.js）合并成单文件 days.js。

页面 index.html 只引目录内的 js/days.js 即可拿到全部天数（window.RESOURCE_DAYS），
新增一天只要跑一次本脚本，不用手改 HTML。预热日（slim.warmup=true）照常合并进来，
由页面 charts.js 在日期控件里过滤掉。

合并结果同时写两份：<archive-root>/days.js（数据层）和 out/html/js/days.js（页面内副本）。
页面必须用目录内的副本——TRAE 预览/分享只会打包 out/html，引用 ../archive 会 404。

用法：
    python tools/build_manifest.py
    python tools/build_manifest.py --out out/archive/days.js
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "lib"))
import paths  # noqa: E402

HEAD = "/* 由 tools/build_manifest.py 合并自 out/archive 下的按日数据包，请勿手改 */\n"
SKIP = {"days.js", "manifest.js"}


def pack_files(root):
    found = []
    for dirpath, _dirs, files in os.walk(root):
        for name in files:
            if name.endswith(".js") and name not in SKIP:
                found.append(os.path.join(dirpath, name))
    return sorted(found)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--archive-root", default=paths.ARCHIVE_DIR)
    ap.add_argument("--out", default=None, help="默认 <archive-root>/days.js")
    args = ap.parse_args()

    out_path = args.out or os.path.join(args.archive_root, "days.js")
    packs = pack_files(args.archive_root)
    parts = []
    for p in packs:
        with open(p, encoding="utf-8") as fp:
            parts.append(fp.read().rstrip() + "\n")
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    content = HEAD + "\n".join(parts)
    with open(out_path, "w", encoding="utf-8", newline="\n") as fp:
        fp.write(content)
    html_copy = os.path.join(paths.OUT, "html", "js", "days.js")
    os.makedirs(os.path.dirname(html_copy), exist_ok=True)
    with open(html_copy, "w", encoding="utf-8", newline="\n") as fp:
        fp.write(content)
    print("已合并 %d 个按日数据包 -> %s（%d 字节）" % (
        len(packs), out_path, os.path.getsize(out_path)))
    print("页面副本 -> %s" % html_copy)
    for p in packs:
        print("  " + os.path.relpath(p, args.archive_root))
    return 0


if __name__ == "__main__":
    sys.exit(main())

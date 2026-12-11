# -*- coding: utf-8 -*-
"""把 raw/<tag>/*.json.gz 全部解压为可读的 .json（缩进 2），校验记录数不变后删除 .gz。"""
import gzip
import json
import os

RAW = r"c:\Users\Administrator\.trae-cn\work\6b0cd57409ed98afae1cdb61\raw"

total_rec = 0
total_bytes = 0
ok = 0
fail = []

for tag in sorted(os.listdir(RAW)):
    d = os.path.join(RAW, tag)
    if not os.path.isdir(d):
        continue
    for fn in sorted(os.listdir(d)):
        if not fn.endswith(".json.gz"):
            continue
        src = os.path.join(d, fn)
        dst = os.path.join(d, fn[: -len(".gz")])
        try:
            with gzip.open(src, "rt", encoding="utf-8") as fp:
                data = json.load(fp)
            n_before = len(data) if isinstance(data, list) else len(data.keys())
            with open(dst, "w", encoding="utf-8", newline="\n") as fp:
                json.dump(data, fp, ensure_ascii=False, indent=2)
                fp.write("\n")
            with open(dst, encoding="utf-8") as fp:
                back = json.load(fp)
            n_after = len(back) if isinstance(back, list) else len(back.keys())
            if n_before != n_after:
                raise ValueError("记录数不一致 %d -> %d" % (n_before, n_after))
            if back != data:
                raise ValueError("内容比对不一致")
            os.remove(src)
            total_rec += n_before
            total_bytes += os.path.getsize(dst)
            ok += 1
            print("  OK  %-24s %-24s %5d 条" % (tag, fn[:-3], n_before))
        except Exception as exc:  # noqa: BLE001
            fail.append("%s/%s: %s" % (tag, fn, exc))
            print("  FAIL %s/%s  %s" % (tag, fn, exc))

print("")
print("解压成功 %d 个文件，累计 %d 条记录，明文共 %.2f MB" % (ok, total_rec, total_bytes / 1024.0 / 1024.0))
if fail:
    print("失败 %d 个：" % len(fail))
    for f in fail:
        print("  " + f)
else:
    print("无失败；所有 .json.gz 已删除。")

left = [os.path.join(r, f) for r, _, fs in os.walk(RAW) for f in fs if f.endswith(".gz")]
print("残留压缩包：%d 个" % len(left))
for p in left:
    print("  " + p)

# -*- coding: utf-8 -*-
"""从已有天级 raw 反推某个时刻的「存活集」,写回 out/raw/_alive.json。

背景
----
collect_day.py 的 delta 口径靠跨槽存活集把「本槽之前就创建、之后仍存活」的长任务
带进后续每个槽:overlap(槽) = 存活集 ∪ created(槽) ∪ released(槽)。存活集一旦断档
(冷启动),这些长任务会在断档之后整段丢失,天级卡时被低估。

所以从任意时刻 T 续采前,先用本工具把 T 时刻的存活集从历史 raw 里重建出来,再让
collect_day.py 从 T 继续,就能做到无缺口。

判定
----
env 在 T 时刻存活 ⇔  earliest(created_at) ≤ T 且 (无 expires_at 或 latest(expires_at) > T)。
同一 env_key 若在多天 raw 里出现,created 取最早、expires 取最晚(与 lib/daily._absorb 一致)。

用法
----
  python tools/rebuild_alive.py --at 2026-12-03T09:00
"""
import argparse
import datetime as dt
import glob
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir, "lib"))
import paths  # noqa: E402
import rawio  # noqa: E402

CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc


def parse_ts(value):
    if not value:
        return None
    txt = str(value).strip().replace("Z", "+00:00")
    try:
        ts = dt.datetime.fromisoformat(txt)
    except ValueError:
        return None
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=UTC)
    return ts.astimezone(UTC)


def env_key(env):
    for key in ("env_id", "id", "name"):
        val = env.get(key)
        if val:
            return str(val)
    return "%s|%s" % (env.get("created_at"), env.get("cluster"))


def parse_cst(txt):
    raw = txt.strip().replace(" ", "T")
    d = dt.datetime.fromisoformat(raw)
    if d.tzinfo is None:
        d = d.replace(tzinfo=CST)
    return d.astimezone(CST)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--at", required=True, help="目标时刻(北京时间 YYYY-MM-DDTHH:MM),存活集 as_of")
    ap.add_argument("--raw-dir", default=paths.RAW_DIR)
    args = ap.parse_args()

    at_cst = parse_cst(args.at)
    at_utc = at_cst.astimezone(UTC)

    # key -> {"created": dt|None, "expires": dt|None(无限), "env": dict}
    best = {}
    scanned = 0
    for day_dir in sorted(glob.glob(os.path.join(args.raw_dir, "20*-*-*"))):
        if not os.path.isdir(day_dir):
            continue
        stem = os.path.basename(day_dir)
        for path in rawio.raw_files(day_dir):
            cluster = os.path.basename(path).split(".")[0]
            for env in rawio.load_rows(path):
                scanned += 1
                key = env_key(env)
                created = parse_ts(env.get("created_at"))
                expires = parse_ts(env.get("expires_at"))  # None = 无到期
                cur = best.get(key)
                if cur is None:
                    best[key] = {"created": created, "expires": expires, "env": env,
                                 "cluster": env.get("cluster") or cluster}
                    continue
                if created and (cur["created"] is None or created < cur["created"]):
                    cur["created"] = created
                # expires 取最晚;出现 None(无限)则保持无限
                if cur["expires"] is not None:
                    if expires is None or expires > cur["expires"]:
                        cur["expires"] = expires
                        cur["env"] = env

    clusters = {}
    alive_n = 0
    for key, rec in best.items():
        created, expires = rec["created"], rec["expires"]
        if created is not None and created > at_utc:
            continue  # T 之后才创建
        if expires is not None and expires <= at_utc:
            continue  # T 之前已结束
        clusters.setdefault(rec["cluster"], {})[key] = rec["env"]
        alive_n += 1

    doc = {
        "as_of": at_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "clusters": clusters,
        "updated_at": dt.datetime.now(CST).isoformat(timespec="seconds"),
        "rebuilt_from_raw": True,
    }
    out = os.path.join(args.raw_dir, "_alive.json")
    with open(out, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(doc, fp, ensure_ascii=False, indent=2)
        fp.write("\n")

    print("扫描 %d 条原始记录,去重 env %d 个" % (scanned, len(best)))
    print("as_of=%s 存活 env=%d,集群 %d 个" % (doc["as_of"], alive_n, len(clusters)))
    for c in sorted(clusters):
        print("  %-18s %d" % (c, len(clusters[c])))
    print("已写入 %s" % out)


if __name__ == "__main__":
    main()

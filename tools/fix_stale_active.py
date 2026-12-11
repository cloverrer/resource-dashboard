# -*- coding: utf-8 -*-
"""清理「已结束但 raw 里仍是 active、且没有 expires」的僵尸记录。

背景
----
增量采集只认 created / released。pod 被静默回收（rejected / 直接删除）时，
结束日之后的某天可能先落了一份「创建时副本」（status=active、无 expires），
之后 carry_forward 按「expires 为空 = 未结束」逐日复制，表现成永不结束。
reconcile_release 已改为把结束时间和状态回填到所有天，本工具用于修正历史脏数据。

做法
----
1. 扫 out/raw/<date>/<cluster>.json，找出跨天存在、status=active、无 expires 的 NPU 记录；
2. 对每条按 created_at 开一个 10 分钟 overlap 窗口问远程，拿真实的 status / expires_at；
3. 远程已是结束态时，把它出现过的每一天都补上 expires_at 和 status；
4. --apply 才落盘，默认只打印。

用法
----
  python tools/fix_stale_active.py            # 只体检
  python tools/fix_stale_active.py --apply    # 落盘修正
"""
import argparse
import datetime as dt
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), os.pardir, "lib"))
import requests  # noqa: E402
import urllib3  # noqa: E402
import daily  # noqa: E402
import paths  # noqa: E402
import rawio  # noqa: E402

urllib3.disable_warnings()

BASE = "https://pod-history-api.test.osinfra.cn"
CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc


def scan(raw_dir, min_days=2, include_zero_card=False, only_ids=None):
    """跨天存在、active、无 expires、有 NPU 卡的记录：{(cluster, env_id): info}。"""
    found = {}
    for date_str in sorted(os.listdir(raw_dir)):
        day_dir = os.path.join(raw_dir, date_str)
        if not os.path.isdir(day_dir):
            continue
        for fp in rawio.raw_files(day_dir):
            clu = os.path.basename(fp)[:-5]
            for env in rawio.load_rows(fp):
                if daily.env_status(env) != "active" or env.get("expires_at"):
                    continue
                if only_ids and daily.env_id(env) not in only_ids:
                    continue
                if not include_zero_card and daily.env_cards(env) <= 0:
                    continue
                key = (clu, daily.env_id(env))
                info = found.setdefault(key, {
                    "cluster": clu, "id": daily.env_id(env), "name": env.get("name"),
                    "created": env.get("created_at"), "days": set(), "cards": 0,
                })
                info["days"].add(date_str)
                info["cards"] = max(info["cards"], daily.env_cards(env))
    return {k: v for k, v in found.items() if len(v["days"]) >= min_days}


def remote_state(cluster, name, created):
    start = dt.datetime.fromisoformat(created).astimezone(UTC)
    params = {
        "start_time": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "end_time": (start + dt.timedelta(minutes=10)).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "cluster": cluster,
        "match_mode": "overlap",
    }
    resp = requests.get(BASE + "/api/v1/envs/history", params=params, timeout=300, verify=False)
    resp.raise_for_status()
    envs = resp.json().get("envs") or []
    for env in envs:
        if env.get("name") == name:
            return env
    return None


def patch(raw_dir, cluster, env_id, expires, status):
    changed = 0
    for date_str in sorted(os.listdir(raw_dir)):
        p = os.path.join(raw_dir, date_str, cluster + ".json")
        if not os.path.isfile(p):
            continue
        recs = rawio.load_rows(p)
        hit = False
        for env in recs:
            if daily.env_id(env) != env_id:
                continue
            if env.get("expires_at") != expires:
                env["expires_at"] = expires
                hit = True
            if env.get("status") != status:
                env["status"] = status
                hit = True
        if hit:
            rawio.write_rows(p, recs)
            changed += 1
    return changed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw-dir", default=paths.RAW_DIR)
    ap.add_argument("--apply", action="store_true", help="真正落盘；默认只体检")
    ap.add_argument("--include-zero-card", action="store_true",
                    help="把 0 卡记录也纳入体检/修正（默认只看有卡的）")
    ap.add_argument("--env-id", action="append", default=[],
                    help="只处理指定 env_id，可重复传入")
    args = ap.parse_args()

    cands = scan(args.raw_dir, include_zero_card=args.include_zero_card,
                 only_ids=set(args.env_id) or None)
    print("候选僵尸记录：%d 条" % len(cands))
    fixed_days = set()
    for info in cands.values():
        try:
            remote = remote_state(info["cluster"], info["name"], info["created"])
        except Exception as exc:  # noqa: BLE001
            print("  !! %s %s 远程查询失败：%s" % (info["cluster"], info["name"], str(exc)[:100]))
            continue
        if not remote:
            print("  ?? %s %s 远程查不到，跳过" % (info["cluster"], info["name"]))
            continue
        st = daily.env_status(remote)
        exp = remote.get("expires_at")
        if st not in daily.TERMINAL_STATUS or not exp:
            print("  -- %s %s 远程仍为 %s（无结束时间），保留" % (info["cluster"], info["name"], st or "?"))
            continue
        print("  OK %s %s 远程 %s expires=%s（%d 天副本）" % (
            info["cluster"], info["name"], st, exp, len(info["days"])))
        if args.apply:
            n = patch(args.raw_dir, info["cluster"], info["id"], exp, remote.get("status"))
            print("     已修正 %d 个天文件" % n)
            fixed_days |= info["days"]
    if args.apply and fixed_days:
        print("受影响日期：%s" % ", ".join(sorted(fixed_days)))


if __name__ == "__main__":
    main()

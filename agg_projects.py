# -*- coding: utf-8 -*-
"""按 env_id 做跨窗口合并（用户口径）：
  - created_at 取最早的非空值
  - expires_at 后续窗口回填了就更新为真实值（同一 env 多次出现不再丢弃）
  - 所有窗口都没给 expires_at 的，视为持续运行，统计到（当前时刻 与 全局窗口末尾 的较小者）
输出：修正后的总卡时 / 与归档差额 / 社区排名 / 三种时间来源的分布。
"""
import datetime as dt
import json
import os
import sys
from collections import defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import paths  # noqa: E402
import rawio  # noqa: E402

BJ = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc


def cards(env):
    total = 0
    for dev in (env.get("resource_summary") or {}).get("devices") or []:
        try:
            total += int(dev.get("npu") or 0)
        except (TypeError, ValueError):
            pass
    if total == 0:
        total = len(env.get("npu_list") or [])
    return total


def parse_ts(v):
    if not v:
        return None
    try:
        ts = dt.datetime.fromisoformat(v.strip().replace("Z", "+00:00"))
    except ValueError:
        return None
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=UTC)
    return ts.astimezone(UTC)


def norm_url(u):
    u = (u or "").strip()
    for pre in ("https://github.com/", "http://github.com/", "git@github.com:",
                "https://gitcode.com/", "https://gitee.com/"):
        if u.startswith(pre):
            u = u[len(pre):]
            break
    if u.endswith(".git"):
        u = u[:-4]
    return u.strip("/")


def resolve(cm):
    if not cm:
        return "— 未归属 —", "no-comments"
    org = (cm.get("organization") or "").strip()
    if org:
        return org, "organization"
    jr = (cm.get("job_repository") or "").strip()
    if jr:
        return jr.split("/")[0], "仓库首段兜底"
    if cm.get("repository_url"):
        return norm_url(cm["repository_url"]).split("/")[0], "仓库首段兜底"
    rep = (cm.get("repository") or "").strip()
    if rep:
        return rep.split("/")[0], "仓库首段兜底"
    return "— 未归属 —", "no-comments"


def window_span(dirpath):
    """从目录名 2026-11-30_1600-1630 解析出 UTC 窗口。"""
    base = os.path.basename(dirpath.rstrip("\\/"))
    date, span = base.split("_")
    s, e = span.split("-")
    ws = dt.datetime.strptime(date + s, "%Y-%m-%d%H%M").replace(tzinfo=BJ).astimezone(UTC)
    we = dt.datetime.strptime(date + e, "%Y-%m-%d%H%M").replace(tzinfo=BJ).astimezone(UTC)
    return ws, we


dirs = (sys.argv[1] if len(sys.argv) > 1 else os.path.join(paths.RAW_DIR, "2026-11-30_1630-1700")).split(";")
windows = [(d, window_span(d)) for d in dirs]
g_start = min(w[1][0] for w in windows)
g_end = max(w[1][1] for w in windows)

envs = {}
for idx, (d, (ws, we)) in enumerate(windows):
    for fpath in rawio.raw_files(d):
        rows = rawio.load_rows(fpath)
        for env in rows:
            c = cards(env)
            if c <= 0:
                continue
            eid = env.get("env_id") or ("%s|%s" % (env.get("name"), env.get("cluster")))
            created = parse_ts(env.get("created_at"))
            expires = parse_ts(env.get("expires_at"))
            cm = env.get("extend_env_comments") or {}
            rec = envs.get(eid)
            if rec is None:
                envs[eid] = dict(created=created, expires=expires, cards=c, comments=cm,
                                 name=env.get("name"), cluster=env.get("cluster"),
                                 n=1, first=idx, last=idx, backfilled=False)
            else:
                rec["n"] += 1
                rec["last"] = idx
                if created and (rec["created"] is None or created < rec["created"]):
                    rec["created"] = created
                if expires:
                    if not rec["expires"]:
                        rec["expires"] = expires
                        rec["backfilled"] = True     # 早窗为空、后窗补上
                    elif expires > rec["expires"]:
                        rec["expires"] = expires
                if c > rec["cards"]:
                    rec["cards"] = c
                if not rec["comments"] and cm:
                    rec["comments"] = cm

now = dt.datetime.now(UTC)
cut = min(now, g_end)

org_ch = defaultdict(float)
org_pods = defaultdict(int)
org_ch_obs = defaultdict(float)      # 对比口径：无 expires 时截到「最后观测窗口末尾」
mode_ch = defaultdict(float)
mode_pods = defaultdict(int)
src_ch = defaultdict(float)
persist = []

for eid, rec in envs.items():
    if rec["created"] is None:
        continue
    a = max(rec["created"], g_start)
    if a >= g_end:
        continue
    org, src = resolve(rec["comments"])
    if rec["expires"]:
        b = min(rec["expires"], g_end)
        mode = "expires_at 真实值"
        if rec["backfilled"]:
            mode = "expires_at 后窗回填"
    else:
        b = cut
        mode = "无 expires，视为持续"
        persist.append((rec["name"], rec["cluster"], rec["cards"], rec["last"], rec["n"]))
    ch = rec["cards"] * max(0.0, (b - a).total_seconds()) / 3600.0
    org_ch[org] += ch
    org_pods[org] += 1
    mode_ch[mode] += ch
    mode_pods[mode] += 1
    src_ch[src] += ch
    # 对比口径
    b2 = min(windows[rec["last"]][1][1], g_end) if not rec["expires"] else b
    org_ch_obs[org] += rec["cards"] * max(0.0, (b2 - a).total_seconds()) / 3600.0

total = sum(org_ch.values())
total_obs = sum(org_ch_obs.values())
print("全局窗口 %s ~ %s（UTC）" % (g_start.strftime("%m-%d %H:%M"), g_end.strftime("%H:%M")))
print("有卡 env（按 env_id 合并后）=%d，跨窗口重复出现的 =%d"
      % (len(envs), sum(1 for r in envs.values() if r["n"] > 1)))

print("\n===== 时间来源分布（按卡时）=====")
for m, ch in sorted(mode_ch.items(), key=lambda x: -x[1]):
    print("  %8.1f  %5.1f%%  %3d pods  %s" % (ch, 100.0 * ch / total, mode_pods[m], m))

print("\n修正后总卡时 = %.1f   （旧口径 1317.5，按天归档 1203.7）" % total)
print("对比：无 expires 时改截「最后观测窗口末尾」= %.1f" % total_obs)

print("\n===== 组织来源分布 =====")
for s, ch in sorted(src_ch.items(), key=lambda x: -x[1]):
    print("  %8.1f  %5.1f%%  %s" % (ch, 100.0 * ch / total, s))

print("\n===== 社区（organization）卡时排名 =====")
print("%-12s %-8s %-6s %s" % ("卡时", "占比", "pods", "社区"))
for org, ch in sorted(org_ch.items(), key=lambda x: -x[1]):
    print("%-12.1f %-8s %-6d %s" % (ch, "%.1f%%" % (100.0 * ch / total), org_pods[org], org))

if persist:
    print("\n===== 无 expires 视为持续的 pod（%d 个，合计 %.1f 卡时）====="
          % (len(persist), mode_ch.get("无 expires，视为持续", 0.0)))
    for row in sorted(persist, key=lambda x: -x[2])[:15]:
        print("    %2d卡  末次窗口#%d  出现%d次  %s / %s" % (row[2], row[3], row[4], row[1], row[0]))

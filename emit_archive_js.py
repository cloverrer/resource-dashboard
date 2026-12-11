# -*- coding: utf-8 -*-
"""把「天级归档」转成页面数据包（out/archive/YYYY/YYYY-MM/<date>.js）。

数据流（2026-12-01 改造）
------------------------
collect_day.py 每个整点槽采完就由 lib/daily.py 折进天级，磁盘上一天只有两份：

  out/raw/<date>/<cluster>.json + _capacity.json + _day.json   （env 原始记录 + 容量快照 + 天级聚合）

所以这里不再「扫同一天的多个窗口文件再合并」，而是直接读那唯一一份天级归档：
每小时占用（heatmap.clusters[].occupied_by_hour）与每小时覆盖秒数
（heatmap.hour_coverage_seconds，多槽按并集去重）在天级折叠时已经算好。

输出仍保留原来的页面契约：
  clusters[].coverage_seconds / occupied_by_hour / avg_cards_by_hour
  顶层 hour_coverage_seconds / totals_by_hour / occupied_card_hours

社区（项目）维度
----------------
集群粒度的归档拿不到 env 原始记录，所以这里额外读 raw/<date>/<集群>.json，
按 env_id 做合并（天级 raw 已按 env_id 去重，这里再兜一层跨集群去重）：

  - created_at 取最早的非空值；
  - expires_at 后窗回填了就更新为真实值（同一 env 多次出现不丢弃）；
  - 所有窗口都没给 expires_at 的，视为持续运行，统计到
    min(当前时刻, 全局窗口末尾)；
  - 社区名 = 拿 env 的仓库全名去撞 PR 看板的「社区 ↔ 仓库」映射
    （config/community_repos.json，由 tools/build_community_map.py 生成）；
    撞不到时依次回落到 extend_env_comments.organization 原值、
    job_repository / repository_url / repository 的首段；仍然取不到的归入「未归属」。
  - 只输出数据里真实出现过的社区，不补任何硬编码名单。
  - 「未归属」没有仓库可列，额外输出 names 段：按 env 名称家族
    （lease-env-{id}-{id}-main-{n} 这种，随机 hash 与序号替成占位符）
    汇总卡时与 Pod 数，供页面 tooltip 列出到底是哪些任务在占卡。

Σ projects[].card_hours 必须与 occupied_card_hours 一致（容差 1%），
不一致会打印 warning。

资源热力图下钻（tasks_by_hour）
--------------------------------
pools[] 里除了「机型 × 小时」的 by_hour，再给一份
`tasks_by_hour[24] = [[任务名, 卡时, 社区], ...]`，每个小时按卡时降序取前
TOP_TASKS（10）个 env。任务名就是 env.name（真实 Pod 名），够页面回答
「这台机型这个小时是谁在吃卡」。只存 top10 是为了不让归档膨胀：
全量 env × 小时 是 10 万级，top10 只有几百行。
"""
import argparse
import json
import math
import os
import re
import sys
from collections import defaultdict
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import community_map  # noqa: E402
import paths  # noqa: E402
import rawio  # noqa: E402

CST = timezone(timedelta(hours=8))
UTC = timezone.utc
HEAD = "/* 由 collect_day.py + emit_archive_js.py 生成，请勿手改；数据源 pod-history-api */\n"
TPL = "window.RESOURCE_DAYS = window.RESOURCE_DAYS || {};\nwindow.RESOURCE_DAYS['%s'] = %s;\n"
UNASSIGNED = "未归属"
# gy006 不纳入统计口径：采集照常，出包时整体剔除（集群行 / 容量 / 掉卡 / 5 分钟曲线 / 社区与机型维度）。
EXCLUDE_CLUSTERS = {"gy006"}


def hour_interval(day, h):
    start = datetime(day.year, day.month, day.day, tzinfo=CST) + timedelta(hours=h)
    return start, start + timedelta(hours=1)


def overlap_seconds(a0, a1, b0, b1):
    lo = max(a0, b0)
    hi = min(a1, b1)
    return max(0.0, (hi - lo).total_seconds())


def merge_union(intervals):
    """区间并集的总秒数（保留：社区维度按小时切段时可能用到）。"""
    if not intervals:
        return 0.0
    intervals = sorted(intervals)
    total = 0.0
    cur0, cur1 = intervals[0]
    for a, b in intervals[1:]:
        if a <= cur1:
            cur1 = max(cur1, b)
        else:
            total += (cur1 - cur0).total_seconds()
            cur0, cur1 = a, b
    total += (cur1 - cur0).total_seconds()
    return total


def load_day(path):
    """读天级归档，返回 [(path, start, end, doc)]：与旧的「多窗口列表」同构，只留一个元素。

    start / end 取当天所有槽的并集区间（CST），raw_pairs() 与社区维度都按这对边界统计。
    """
    with open(path, encoding="utf-8") as fp:
        doc = json.load(fp)
    name = os.path.basename(path)
    if doc.get("schema") != "resource-day/1":
        raise SystemExit(
            "%s 还是老格式（schema=%r），里面没有整半点槽。\n"
            "先用 collect_day.py 把这一天的槽采齐（会重写成 resource-day/1），再出数据包。"
            % (name, doc.get("schema")))
    win = doc.get("window") or {}
    slots = win.get("slots") or []
    if not slots:
        raise SystemExit("%s 里 window.slots 是空的（一个槽都没折进来），先补采再出数据包。"
                         % name)
    start = min(datetime.fromisoformat(s["start_cst"]) for s in slots)
    end = max(datetime.fromisoformat(s["end_cst"]) for s in slots)
    # 第一元素当作「窗口 tag」，raw_pairs() 用它拼 out/raw/<date>/；天级归档文件名是 _day.json，
    # 拿不到日期，所以直接用 doc 里的 date。
    return [(doc.get("date") or name[:-5], start, end, doc)]


# ---------------- 社区（项目）维度：env 级跨窗口合并 ----------------

def env_cards(env):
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
        ts = datetime.fromisoformat(v.strip().replace("Z", "+00:00"))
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


def resolve_org(cm):
    """返回 (社区名, 归并规则, 仓库)。

    仓库全名先撞 PR 看板的「社区 ↔ 仓库」映射（config/community_repos.json），
    撞不到才回落到 extend_env_comments.organization 原值 —— 因为 organization
    的语义不统一（例如 Ascend 下面同时挂着 sglang / pytorch / docs / MindSpeed），
    直接拿它当社区名会把不同社区搅在一起。
    """
    if not cm:
        return UNASSIGNED, "no-comments", ""
    org = (cm.get("organization") or "").strip()
    repo = (cm.get("job_repository") or "").strip()
    if not repo and cm.get("repository_url"):
        repo = norm_url(cm["repository_url"])
    if not repo and cm.get("repository"):
        rep = cm["repository"].strip()
        repo = rep if "/" in rep else ("%s/%s" % (org or repo, rep))

    name, rule = community_map.load().resolve(repo, org)
    if cm.get("organization"):
        return name, rule, repo
    if name != UNASSIGNED:
        return name, "仓库首段兜底", repo
    if repo:
        return repo.split("/")[0], "仓库首段兜底", repo
    return UNASSIGNED, "no-comments", ""


QUEUE_SCOPE_PATH = os.path.join(paths.CONFIG_DIR, "queue_scope.json")
_REPO_PLATFORMS = None


def repo_platform_map():
    """仓库全名 → 平台集合（config/queue_scope.json，由 tools/build_queue_scope.py 生成）。

    一个仓库可能同时挂在多个平台下（如 boostkit/Megascan 既有 codearts 也有
    gitcode 记录），这种情况映射不出唯一平台，只能让 env.source 优先裁决。
    """
    global _REPO_PLATFORMS
    if _REPO_PLATFORMS is not None:
        return _REPO_PLATFORMS
    out = {}
    try:
        with open(QUEUE_SCOPE_PATH, "r", encoding="utf-8") as fp:
            data = json.load(fp)
        for plat, items in (data.get("platforms") or {}).items():
            for it in (items or []):
                repo = norm_url((it or {}).get("repo") or "")
                if repo:
                    out.setdefault(repo, set()).add(plat)
    except (OSError, ValueError):
        out = {}
    _REPO_PLATFORMS = out
    return out


SOURCE_PLATFORM = {
    "github-action": "github",
    "atomgit-action": "gitcode",
    "codearts": "codearts",
}


def platform_of(env, cm, repo):
    """判定实例所属 CI 平台，返回 (平台, 可信度)。

    平台只取 gitcode / github / codearts 三种，判不出来返回 ("", 0)，页面显示「—」。

    优先级（可信度从高到低）：
      2. env.source —— 实例级字段，最准确。atomgit-action→gitcode、
         github-action→github；同名仓库跨平台（如 Ascend/pytorch 两边都在跑）
         只有它能区分。
      1. 仓库 → 平台映射（queue_scope.json）—— 覆盖 raw 里缺 source 的记录，
         以及目前 raw 尚未出现、只在 PR 侧有记录的 codearts 仓库。
      0. repository_url 域名兜底 —— 前两者都没有时才用，且缺 URL 的记录很多。
    """
    src = (env.get("source") or "").strip().lower()
    if src in SOURCE_PLATFORM:
        return SOURCE_PLATFORM[src], 2
    if "atomgit" in src:
        return "gitcode", 2
    if "github" in src:
        return "github", 2
    if "codearts" in src:
        return "codearts", 2
    plats = repo_platform_map().get(repo or "") or set()
    if len(plats) == 1:
        return next(iter(plats)), 1
    url = (cm.get("repository_url") or "").strip().lower()
    if "gitcode.com" in url:
        return "gitcode", 0
    if "github.com" in url:
        return "github", 0
    if "codearts" in url:
        return "codearts", 0
    return "", 0


def workflow_name(cm):
    """从 workflow_ref 里取流水线文件名（页面「流水线名」列）。

    vllm-project/vllm-ascend/.github/workflows/pr_test.yaml@refs/pull/24619/merge
        -> pr_test.yaml
    Ascend/pytorch/.gitcode/workflows/PR-pipeline_pytorch.yml@refs/heads/master
        -> PR-pipeline_pytorch.yml
    取 @ 之前的部分，再去掉目录前缀，只保留文件名。
    """
    ref = (cm.get("workflow_ref") or "").strip()
    if not ref:
        return ""
    return ref.split("@", 1)[0].rstrip("/").rsplit("/", 1)[-1].strip()


TOKEN_RE = re.compile(r"[A-Za-z0-9]{4,}")


def _mask_token(m):
    """含数字的长串（hash / 随机后缀）替成 {id}，纯字母的词（main/workflow）保留。

    占位符故意用花括号：tooltip 是拼进 HTML 的，尖括号会被当成标签吞掉。
    """
    s = m.group(0)
    return "{id}" if any(ch.isdigit() for ch in s) else s


def name_shape(env_name):
    """把 env.name 归一成「家族」形态：随机 hash / 序号替成占位符。

    lease-env-f95bb-8a3f2c-main-0 -> lease-env-{id}-{id}-main-{n}
    linux-aarch64-a3-800t-ascend-sglang-fed-16-runner-9vv2-workflow
        -> linux-{id}-a3-{id}-ascend-sglang-fed-{n}-runner-{id}-workflow
    """
    n = TOKEN_RE.sub(_mask_token, (env_name or "").strip())
    n = re.sub(r"\d+(\.\d+)?", "{n}", n)
    return n


def tag_of_window(path):
    base = os.path.basename(path)
    return base[:-5] if base.endswith(".json") else base


def raw_pairs(windows, raw_root):
    """归档 → 对应的 raw 目录：(tag, dir, start_utc, end_utc)，按开始时间排序。

    天级归档是 out/raw/<date>/_day.json，raw 侧就是 out/raw/<date>/，
    两边天然一一对应，不会再出现「文件名不一致导致找不到 raw」的问题。
    社区维度与掉卡监控都要用同一份映射，所以抽成公共函数。
    """
    if not raw_root or not os.path.isdir(raw_root):
        return []
    pairs = []
    for path, start, end, _data in windows:
        tag = tag_of_window(path)
        d = os.path.join(raw_root, tag)
        if not os.path.isdir(d):
            continue
        pairs.append((tag, d, start.astimezone(UTC), end.astimezone(UTC)))
    pairs.sort(key=lambda x: x[2])
    return pairs


UNKNOWN_TYPE = "未知机型"
TOP_TASKS = 10   # 资源热力图每格下钻最多列多少个任务

# ---- 机型口径：openLibing 资源运营看板（nRDashboard）的 npuModel ----
# 页面 chart 的横轴就是这里的 key，所以机型名直接用接口原名。
NPU_MODELS_DIR = os.path.join(paths.CONFIG_DIR, "npu_models")
# 接口没给 npuModel 的节点，用自身 service_type 推定一个机型，直接作为独立机型名：
#   910B-20 只能确定是 910B3 或 910B4 → 写成「910B3/910B4」，不要二选一；
#   npu-28 实为 950 PR → 归并到接口原名「Ascend 950 PR」（与上海 950 池同口径）；
#   npu-32 是基础设施叫法，芯片还没核实 → 原样归档成 npu-32。
EST_TYPE = {
    "Ascend910A3-20": "Ascend 910 C",
    "Ascend910A3-24": "Ascend 910 C",
    "Ascend910A3-25": "Ascend 910 C",
    "Ascend910B-20": "910B3/910B4",
    "Ascend910B-24": "Ascend 910B2",
    "Ascend910B-25": "Ascend 910B1",
    "Ascend310P-8": "300I duo",
    "npu-28": "Ascend 950 PR",
    "npu-32": "npu-32",
}


# 910C 按服务器形态再拆：openLibing 的 deviceModel 区分 Atlas 800I A3 推理 / 800T A3 训练，
# 只对 910C 生效，其它机型保持接口原名。
SPLIT_910C_BASE = "Ascend 910 C"


def refine_model(name, device_model):
    """910C 依 deviceModel 拆成推理(800I)/训练(800T)；其余机型原样返回。"""
    if name == SPLIT_910C_BASE:
        dm = device_model or ""
        if "800I" in dm:
            return "910C-800I"
        if "800T" in dm:
            return "910C-800T"
    return name


def load_npu_models(day):
    """node_ip -> 接口给出的 NPU 型号：config/npu_models/<day>.json。

    该文件由资源运营看板接口 category=ops-resource-pool-detail 抓取，
    records[].machines[] = {ip, npuModel, deviceModel, totalNpuHours, ...}，
    totalNpuHours / 24 就是该机的卡数（只用于补齐 capacity 里没有的节点）；
    deviceModel 是服务器形态（如「Atlas 800T A3训练服务器」），用于给 910C 拆推理/训练。
    文件不存在或读不动时返回空表，退化成「全部按 service_type 预估」。
    """
    p = os.path.join(NPU_MODELS_DIR, "%s.json" % (day.strftime("%Y-%m-%d")
                                                  if hasattr(day, "strftime") else day))
    if not os.path.isfile(p):
        return {}, {}, {}
    try:
        doc = rawio.load_json(p)
    except (ValueError, OSError):
        return {}, {}, {}
    npu, cards, devs = {}, {}, {}
    for rec in ((doc.get("data") or {}).get("records") or []):
        if rec.get("isSummary"):
            continue
        for m in rec.get("machines") or []:
            ip = (m.get("ip") or "").strip()
            name = (m.get("npuModel") or "").strip()
            if not ip or not name:
                continue
            npu[ip] = name
            devs[ip] = (m.get("deviceModel") or "").strip()
            try:
                cards[ip] = int(round(float(m.get("totalNpuHours") or 0) / 24.0))
            except (TypeError, ValueError):
                pass
    return npu, cards, devs


def load_node_types(pairs, day=None):
    """node_ip -> 机型名：以接口 npuModel 为准，缺的按 service_type 预估。

    service_type 仍从 _capacity.json 的 snapshots[].nodes[] 取（env 记录只给
    node_ip，capacity 是唯一带 service_type 的来源），它的作用只剩两个：
    ① 给没有 npuModel 的节点推预估型号；② 提供每台机的卡数（用于机型总卡数）。
    实测：有卡 env 的 node_ip 与 capacity 的 node_ip 100% 对得上，
    且同一 node_ip 的 service_type 在所有窗口里稳定不变，所以取多数票即可。
    """
    votes = defaultdict(lambda: defaultdict(int))
    cards = {}
    for _tag, d, _a, _b in pairs:
        p = os.path.join(d, "_capacity.json")
        if not os.path.isfile(p):
            continue
        try:
            cap = rawio.load_json(p)
        except (ValueError, OSError):
            continue
        for snap in cap.get("snapshots") or []:
            if (snap.get("cluster") or "").strip() in EXCLUDE_CLUSTERS:
                continue
            for node in snap.get("nodes") or []:
                ip = (node.get("node_ip") or "").strip()
                if not ip:
                    continue
                stype = (node.get("service_type") or "").strip() or UNKNOWN_TYPE
                votes[ip][stype] += 1
                try:
                    cards[ip] = max(cards.get(ip, 0), int(node.get("cards") or 0))
                except (TypeError, ValueError):
                    pass
    stype_of = dict((ip, max(c.items(), key=lambda kv: kv[1])[0]) for ip, c in votes.items())

    npu, npu_cards, npu_dev = load_npu_models(day) if day else ({}, {}, {})
    for ip, c in npu_cards.items():
        cards.setdefault(ip, c)

    ip2type = {}
    for ip in set(stype_of) | set(npu):
        name = npu.get(ip)
        if not name:
            stype = stype_of.get(ip) or UNKNOWN_TYPE
            name = EST_TYPE.get(stype) or stype
        ip2type[ip] = refine_model(name, npu_dev.get(ip, ""))

    type_cards = defaultdict(int)
    for ip, name in ip2type.items():
        type_cards[name] += cards.get(ip, 0)
    return ip2type, dict(type_cards)


def load_cluster_model_cards(pairs, ip2type):
    """cluster -> 机型 -> 在册卡数：_capacity.json 的 snapshots[].cluster + nodes[].cards。

    机型名来自 ip2type（和卡时同源），所以页面里「该机型的容量」和「该机型的已分配」
    永远是同一套型号名，不会出现两边对不上的情况。
    同一 (cluster, node_ip) 在不同窗口里会重复出现（快照抖动），取最大卡数。
    """
    seen = {}
    for _tag, d, _a, _b in pairs:
        p = os.path.join(d, "_capacity.json")
        if not os.path.isfile(p):
            continue
        try:
            cap = rawio.load_json(p)
        except (ValueError, OSError):
            continue
        for snap in cap.get("snapshots") or []:
            cluster = (snap.get("cluster") or "").strip()
            if not cluster or cluster in EXCLUDE_CLUSTERS:
                continue
            for node in snap.get("nodes") or []:
                ip = (node.get("node_ip") or "").strip()
                if not ip:
                    continue
                try:
                    n = int(node.get("cards") or 0)
                except (TypeError, ValueError):
                    continue
                if n <= 0:
                    continue
                key = (cluster, ip)
                if n > seen.get(key, 0):
                    seen[key] = n
    out = defaultdict(lambda: defaultdict(int))
    for (cluster, ip), n in seen.items():
        t = ip2type.get(ip)
        if t:
            out[cluster][t] += n
    return out


def load_capacity_by_hour(pairs, day, hours=24):
    """容量快照时序 + 掉卡 / 加卡事件。

    数据源是每个窗口的 _capacity.json（GET /api/v1/clusters/capacity 的原样落盘）：
    一轮采集对每个集群出一帧快照，含 snapshot_time / total_cards / node_count /
    node_cards{ip: 卡数}。snapshot_time 是 UTC，这里换算成本地小时落进 24 个桶：

      - 同一小时有多帧时取最后一帧（该小时末的最新在册状态）；
      - 某小时一帧都没有就是 null，**不沿用上一小时**，
        避免把「没采到」画成「卡数不变」。

    掉卡判定只看容量快照，不看 env.status：env 里大量 rejected 是「被准入层拒绝、
    从未绑定节点」的记录，和卡数增减无关（详见 2026-12-01 的 2 条空 IP 探针）。
    同一集群相邻两帧逐节点比对，某节点卡数下降或整台消失记 delta<0（掉卡），
    新节点或卡数上升记 delta>0（加卡）。某集群这一轮没有快照就不产生事件，
    防止一次接口抖动被画成「整池掉光」。

    返回 {hours, total[24], clusters{name: [24]}, node_count{name: [24]}, changes[]}；
    changes 每条 {t:"HH:MM", h:小时桶, cluster, prev, cur, delta, nodes[{ip,prev,cur,delta}]}。
    """
    per = defaultdict(list)
    seen = set()
    day0 = datetime(day.year, day.month, day.day, tzinfo=CST)

    for _tag, d, _a, _b in pairs:
        p = os.path.join(d, "_capacity.json")
        if not os.path.isfile(p):
            continue
        try:
            cap = rawio.load_json(p)
        except (ValueError, OSError):
            continue
        for snap in cap.get("snapshots") or []:
            cluster = (snap.get("cluster") or "").strip()
            raw_t = (snap.get("snapshot_time") or "").strip()
            if not cluster or not raw_t or cluster in EXCLUDE_CLUSTERS:
                continue
            # 接口偶发返回 status=error 的占位帧，卡数是 0，不能当成掉卡
            if (snap.get("status") or "ok").lower() != "ok":
                continue
            try:
                dt = datetime.fromisoformat(raw_t)
            except ValueError:
                continue
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=UTC)
            if (cluster, dt) in seen:
                continue
            seen.add((cluster, dt))
            nc = {}
            for ip, n in (snap.get("node_cards") or {}).items():
                ip = (ip or "").strip()
                try:
                    n = int(n or 0)
                except (TypeError, ValueError):
                    continue
                if ip and n > 0:
                    nc[ip] = n
            try:
                total = int(snap.get("total_cards") or 0)
            except (TypeError, ValueError):
                total = sum(nc.values())
            per[cluster].append((dt, total, nc))

    total_by_hour = [None] * hours
    clusters_h = {}
    nodecount_h = {}
    changes = []

    for cluster in sorted(per):
        frames = sorted(per[cluster], key=lambda x: x[0])
        cards_h = [None] * hours
        nodes_h = [None] * hours
        for dt, total, nc in frames:
            local = dt.astimezone(CST)
            h = int((local - day0).total_seconds() // 3600)
            if not 0 <= h < hours:
                continue
            cards_h[h] = total
            nodes_h[h] = len(nc)
        clusters_h[cluster] = cards_h
        nodecount_h[cluster] = nodes_h

        prev = None
        for dt, total, nc in frames:
            if prev is not None:
                p_total, p_nc = prev
                nodes = []
                for ip in sorted(set(p_nc) | set(nc)):
                    before, after = p_nc.get(ip, 0), nc.get(ip, 0)
                    if before != after:
                        nodes.append({"ip": ip, "prev": before, "cur": after,
                                      "delta": after - before})
                if nodes:
                    delta = sum(n["delta"] for n in nodes)
                    local = dt.astimezone(CST)
                    changes.append({
                        "t": local.strftime("%H:%M"),
                        "h": int((local - day0).total_seconds() // 3600),
                        "cluster": cluster,
                        "prev": p_total,
                        "cur": total,
                        "delta": delta,
                        # 单次变化涉及节点太多时只留前 6 个，够定位是哪台机
                        "nodes": nodes[:6],
                        "node_more": max(0, len(nodes) - 6),
                    })
            prev = (total, nc)

    changes.sort(key=lambda x: (x["t"], x["cluster"]))
    for h in range(hours):
        vals = [clusters_h[c][h] for c in clusters_h]
        if vals and all(v is not None for v in vals):
            total_by_hour[h] = sum(vals)

    return {
        "hours": hours,
        "total": total_by_hour,
        "clusters": clusters_h,
        "node_count": nodecount_h,
        "changes": changes,
    }


def load_capacity_series_5min(pairs, day):
    """按「5 分钟一帧」导出「在册卡数 / 占用卡数」时序，并按 NPU 机型拆分。

    数据源＝各窗口 _capacity.json 的 snapshots[]：每帧自带对齐到 5 分钟的 snapshot_time，
    nodes[] 里每个节点带 cards（在册卡数）与 used（已占用卡数）。
    机型口径与页面其它图一致：node_ip 撞开Libing 资源运营看板的 npuModel
    （config/npu_models/<date>.json），撞不到的按 service_type 预估，仍取不到归「未知机型」。

    同一时刻跨集群求和：
      total = Σ节点 cards（＝该机型在册卡数之和）
      used  = Σ节点 used （＝该机型已占用卡数之和）
      models[] = [{name, cards:[...], used:[...]}]，按累计占用降序。
    只统计 status=ok 的帧，同一 (集群, 时刻) 去重。
    返回 {times:["HH:MM",...], total:[...], used:[...], models:[...]}，time 为北京时间时钟。
    """
    ip2type, _ = load_node_types(pairs, day)
    day_date = day.astimezone(CST).date()

    per = defaultdict(dict)   # cluster -> dt -> {total, used, models{name:(cards,used)}}
    for _tag, d, _a, _b in pairs:
        p = os.path.join(d, "_capacity.json")
        if not os.path.isfile(p):
            continue
        try:
            cap = rawio.load_json(p)
        except (ValueError, OSError):
            continue
        for snap in cap.get("snapshots") or []:
            cluster = (snap.get("cluster") or "").strip()
            raw_t = (snap.get("snapshot_time") or "").strip()
            if not cluster or not raw_t or cluster in EXCLUDE_CLUSTERS:
                continue
            if (snap.get("status") or "ok").lower() != "ok":
                continue
            try:
                dt = datetime.fromisoformat(raw_t)
            except ValueError:
                continue
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=UTC)
            if dt.astimezone(CST).date() != day_date:
                continue  # 跨日帧不归当天（槽会把「次日当前帧」也折进来）
            if dt in per[cluster]:
                continue
            nodes = snap.get("nodes") or []
            tot = used = 0
            models = defaultdict(lambda: [0, 0])
            for node in nodes:
                try:
                    c = int(node.get("cards") or 0)
                    u = int(node.get("used") or 0)
                except (TypeError, ValueError):
                    continue
                name = ip2type.get((node.get("node_ip") or "").strip()) or UNKNOWN_TYPE
                tot += c
                used += u
                models[name][0] += c
                models[name][1] += u
            if not nodes:
                # 极少数帧 nodes 缺失（接口占位）：退回快照自带的合计，机型记为未知
                try:
                    tot = int(snap.get("total_cards") or 0)
                    used = int(snap.get("used_cards") or 0)
                except (TypeError, ValueError):
                    tot = used = 0
                if tot:
                    models[UNKNOWN_TYPE][0] += tot
                    models[UNKNOWN_TYPE][1] += used
            per[cluster][dt] = {"total": tot, "used": used, "models": dict(models)}

    stamps = sorted({t for v in per.values() for t in v})
    n = len(stamps)
    idx_of = {t: i for i, t in enumerate(stamps)}
    total = [0] * n
    used = [0] * n
    m_cards = defaultdict(lambda: [0] * n)
    m_used = defaultdict(lambda: [0] * n)
    # 接口偶发缺帧或整集群 status=failed（如 cn12-001 单帧失败、nodes 为空），
    # 若按 0 计入，会把该集群整批在册卡数抹掉，画成「192 卡级别」的假掉卡。
    # 在册卡数是硬件口径，不会凭空消失，所以按每个集群「最近一帧」前向填充，
    # 只有该集群在当天首帧之前才不计入。
    for cl in per:
        last = None
        for t in stamps:
            fr = per[cl].get(t)
            if fr is not None:
                last = fr
            elif last is None:
                continue
            else:
                fr = last
            i = idx_of[t]
            total[i] += fr["total"]
            used[i] += fr["used"]
            for name, (c, u) in fr["models"].items():
                m_cards[name][i] += c
                m_used[name][i] += u

    times = [t.astimezone(CST).strftime("%H:%M") for t in stamps]
    models = [{"name": name, "cards": m_cards[name], "used": m_used[name]}
              for name in sorted(m_cards, key=lambda k: -sum(m_used[k]))]
    return {"times": times, "total": total, "used": used, "models": models}


def collect_projects(windows, raw_root, day):
    """按 env_id 跨窗口合并，输出社区（organization）与机型（NPU 型号）两个维度的卡时。

    机型维度不再用 service_type：openLibing 资源运营看板给了每台机的真实
    npuModel（config/npu_models/<date>.json），env.node_ip 命中就直接用；
    命中不到的按自身 service_type 归到一个独立机型（如 910B3/910B4、npu-28）。

    返回 (projects, pools, diag)；raw 目录缺失或读不到数据时前两者为 None。
    每条 env 的卡时按本地小时切桶，输出 by_hour[24]，供页面直接用真实分布。
    """
    if not raw_root or not os.path.isdir(raw_root):
        return None, None, {"skipped": "raw 目录不存在：%s" % raw_root}, None

    pairs = raw_pairs(windows, raw_root)
    if not pairs:
        return None, None, {"skipped": "raw 目录下没有与窗口同名的子目录"}, None

    g_start = min(p[2] for p in pairs)
    g_end = max(p[3] for p in pairs)
    ip2type, type_cards = load_node_types(pairs, day)
    # 资源池 × 机型 的「在册卡数」，和上面的 ip2type 同源，页面用它算每个机型的容量卡时
    clu_model_cards = load_cluster_model_cards(pairs, ip2type)

    envs = {}
    no_ip = 0
    for idx, (tag, d, _ws, _we) in enumerate(pairs):
        for fpath in rawio.raw_files(d):
            rows = rawio.load_rows(fpath)
            for env in rows:
                if (env.get("cluster") or "").strip() in EXCLUDE_CLUSTERS:
                    continue
                c = env_cards(env)
                if c <= 0:
                    continue
                # node_ip 为空的记录（1 秒级探针之类）既查不到机型、也补不到在册卡数，
                # 留着只会变成一根 0 高度的「未知机型」柱子，直接不参与统计
                if not (env.get("node_ip") or "").strip():
                    no_ip += 1
                    continue
                eid = env.get("env_id") or ("%s|%s" % (env.get("name"), env.get("cluster")))
                created = parse_ts(env.get("created_at"))
                expires = parse_ts(env.get("expires_at"))
                cm = env.get("extend_env_comments") or {}
                rec = envs.get(eid)
                if rec is None:
                    envs[eid] = dict(created=created, expires=expires, cards=c, comments=cm,
                                     name=env.get("name"), cluster=env.get("cluster"),
                                     node_ip=(env.get("node_ip") or "").strip(),
                                     n=1, last=idx, backfilled=False)
                else:
                    rec["n"] += 1
                    rec["last"] = idx
                    if not rec["node_ip"]:
                        rec["node_ip"] = (env.get("node_ip") or "").strip()
                    if created and (rec["created"] is None or created < rec["created"]):
                        rec["created"] = created
                    if expires:
                        if not rec["expires"]:
                            rec["expires"] = expires
                            rec["backfilled"] = True      # 早窗为空、后窗补上
                        elif expires > rec["expires"]:
                            rec["expires"] = expires
                    if c > rec["cards"]:
                        rec["cards"] = c
                    if not rec["comments"] and cm:
                        rec["comments"] = cm

    cut = min(datetime.now(UTC), g_end)

    org_ch = defaultdict(float)
    org_pods = defaultdict(int)
    org_repos = defaultdict(lambda: defaultdict(float))
    org_names = defaultdict(lambda: defaultdict(float))
    org_name_pods = defaultdict(lambda: defaultdict(int))
    org_hour = defaultdict(lambda: [0.0] * 24)
    # 未归属的任务聚集（env 名称家族）× 机型 / 集群机型 × 小时：弹窗展开「未归属」时直取真值
    pool_org_name = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))
    pool_org_name_hour = defaultdict(
        lambda: defaultdict(lambda: defaultdict(lambda: [0.0] * 24)))
    pool_org_name_pods = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))
    clu_model_org_name = defaultdict(
        lambda: defaultdict(lambda: defaultdict(lambda: defaultdict(float))))
    clu_model_org_name_hour = defaultdict(
        lambda: defaultdict(lambda: defaultdict(lambda: defaultdict(lambda: [0.0] * 24))))
    clu_model_org_name_pods = defaultdict(
        lambda: defaultdict(lambda: defaultdict(lambda: defaultdict(int))))
    # 资源池维度（口径已换成 NPU 型号）：机型 → 卡时 / Pod / 机型内各社区 / 每小时
    pool_ch = defaultdict(float)
    pool_pods = defaultdict(int)
    pool_org_ch = defaultdict(lambda: defaultdict(float))
    pool_org_pods = defaultdict(lambda: defaultdict(int))
    pool_hour = defaultdict(lambda: [0.0] * 24)
    # 机型 × 社区 × 小时：页面 hover 直取真实值，不再拿「全天社区卡时」按机型小时比例等比摊算
    pool_org_hour = defaultdict(lambda: defaultdict(lambda: [0.0] * 24))
    # 资源池（cluster）× 机型：卡时 / 每小时（新图「资源池柱内按机型堆叠」的唯一数据源）
    clu_model_ch = defaultdict(lambda: defaultdict(float))
    clu_model_hour = defaultdict(lambda: defaultdict(lambda: [0.0] * 24))
    # 资源池 × 机型 × 社区：hover 展开「这个池里这个机型各社区占了多少」
    clu_model_org = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))
    # 资源池 × 机型 × 社区 × 小时：同 pool_org_hour，供「资源池机型构成」图 hover 直取真值
    clu_model_org_hour = defaultdict(lambda: defaultdict(lambda: defaultdict(lambda: [0.0] * 24)))
    # 资源池 × 机型 × 社区 × 仓库：机型小时弹窗展开「社区 → 仓库」的卡时构成
    clu_model_org_repo = defaultdict(
        lambda: defaultdict(lambda: defaultdict(lambda: defaultdict(float))))
    clu_model_org_repo_hour = defaultdict(
        lambda: defaultdict(lambda: defaultdict(lambda: defaultdict(lambda: [0.0] * 24))))
    # 机型 × 社区 × 仓库（跨集群）：全部资源池口径的同一份构成
    pool_org_repo = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))
    pool_org_repo_hour = defaultdict(
        lambda: defaultdict(lambda: defaultdict(lambda: [0.0] * 24)))
    # 资源热力图下钻：机型 → 小时 → env_id → 卡时（小时用完就丢，只保留 top N 输出）
    pool_hour_task = defaultdict(lambda: defaultdict(lambda: defaultdict(float)))
    task_meta = {}          # env_id -> (任务名, 社区)
    mode_ch = defaultdict(float)
    src_ch = defaultdict(float)
    persist = 0

    for eid, rec in envs.items():
        if rec["created"] is None:
            continue
        a = max(rec["created"], g_start)
        if a >= g_end:
            continue
        org, src, repo = resolve_org(rec["comments"])
        if rec["expires"]:
            b = min(rec["expires"], g_end)
            mode = "expires_at 后窗回填" if rec["backfilled"] else "expires_at 真实值"
        else:
            b = cut
            mode = "无 expires，视为持续"
            persist += 1
        ch = rec["cards"] * max(0.0, (b - a).total_seconds()) / 3600.0
        org_ch[org] += ch
        org_pods[org] += 1
        if repo:
            org_repos[org][repo] += ch
        stype = ip2type.get(rec["node_ip"]) or UNKNOWN_TYPE
        cluster = (rec["cluster"] or "").strip()
        shape = ""
        if org == UNASSIGNED:
            shape = name_shape(rec["name"])
            org_names[org][shape] += ch
            org_name_pods[org][shape] += 1
            pool_org_name[stype][org][shape] += ch
            pool_org_name_pods[stype][org][shape] += 1
            if cluster:
                clu_model_org_name[cluster][stype][org][shape] += ch
                clu_model_org_name_pods[cluster][stype][org][shape] += 1
        pool_ch[stype] += ch
        if repo:
            pool_org_repo[stype][org][repo] += ch
        if cluster:
            clu_model_ch[cluster][stype] += ch
            clu_model_org[cluster][stype][org] += ch
            if repo:
                clu_model_org_repo[cluster][stype][org][repo] += ch
        pool_pods[stype] += 1
        pool_org_ch[stype][org] += ch
        pool_org_pods[stype][org] += 1
        task_meta[eid] = (rec["name"] or eid, org)
        mode_ch[mode] += ch
        src_ch[src] += ch
        # 按本地小时切桶：单条 env 可能横跨小时边界，按重叠秒数分摊
        for h in range(24):
            h0, h1 = hour_interval(day, h)
            ov = overlap_seconds(a, b, h0, h1)
            if ov > 0:
                v = rec["cards"] * ov / 3600.0
                org_hour[org][h] += v
                pool_hour[stype][h] += v
                pool_org_hour[stype][org][h] += v
                if repo:
                    pool_org_repo_hour[stype][org][repo][h] += v
                if org == UNASSIGNED:
                    pool_org_name_hour[stype][org][shape][h] += v
                if cluster:
                    clu_model_hour[cluster][stype][h] += v
                    clu_model_org_hour[cluster][stype][org][h] += v
                    if repo:
                        clu_model_org_repo_hour[cluster][stype][org][repo][h] += v
                    if org == UNASSIGNED:
                        clu_model_org_name_hour[cluster][stype][org][shape][h] += v
                pool_hour_task[stype][h][eid] += v

    projects = []
    for org in sorted(org_ch, key=lambda k: (-org_ch[k], k)):
        repos = [{"name": r, "card_hours": round(v, 3)}
                 for r, v in sorted(org_repos[org].items(), key=lambda x: (-x[1], x[0]))]
        names = [{"name": k, "card_hours": round(v, 3), "pods": org_name_pods[org][k]}
                 for k, v in sorted(org_names[org].items(), key=lambda x: (-x[1], x[0]))]
        projects.append({
            "name": org,
            "card_hours": round(org_ch[org], 3),
            "pods": org_pods[org],
            "by_hour": [round(v, 3) for v in org_hour[org]],
            "repos": repos[:6],
            "names": names,
        })

    # 机型维度：env.node_ip -> npuModel（缺则 service_type 预估），按机型汇总卡时，
    # 并列出该机型内各社区占了多少（页面 hover 用）
    pools = []
    for stype in sorted(pool_ch, key=lambda k: (-pool_ch[k], k)):
        subs = [{"name": o, "card_hours": round(v, 3), "pods": pool_org_pods[stype][o],
                 "by_hour": [round(x, 3) for x in pool_org_hour[stype][o]],
                 "repos": [{"name": rp, "card_hours": round(rv, 3),
                            "by_hour": [round(y, 3) for y in pool_org_repo_hour[stype][o][rp]]}
                           for rp, rv in sorted(pool_org_repo[stype][o].items(),
                                                key=lambda z: (-z[1], z[0]))],
                 "names": [{"name": k, "card_hours": round(nv, 3),
                            "pods": pool_org_name_pods[stype][o][k],
                            "by_hour": [round(y, 3)
                                        for y in pool_org_name_hour[stype][o][k]]}
                           for k, nv in sorted(pool_org_name[stype][o].items(),
                                               key=lambda z: (-z[1], z[0]))]}
                for o, v in sorted(pool_org_ch[stype].items(), key=lambda x: (-x[1], x[0]))]
        # 机型 × 小时 → 该小时吃卡最多的 TOP_TASKS 个任务（[任务名, 卡时, 社区]）
        tasks_by_hour = []
        for h in range(24):
            ranked = sorted(pool_hour_task[stype][h].items(), key=lambda x: (-x[1], x[0]))
            tasks_by_hour.append([
                [task_meta[eid][0], round(v, 3), task_meta[eid][1]]
                for eid, v in ranked[:TOP_TASKS]
            ])
        pools.append({
            "name": stype,
            "cards": type_cards.get(stype, 0),
            "card_hours": round(pool_ch[stype], 3),
            "pods": pool_pods[stype],
            "by_hour": [round(v, 3) for v in pool_hour[stype]],
            "projects": subs,
            "tasks_by_hour": tasks_by_hour,
        })

    # 资源池 × 机型：给「资源池机型构成」图用。每个池内按卡时降序。
    # cards = 该机型在该池的在册卡数，页面用 cards × 覆盖小时数得到容量卡时，
    # 深色画已分配、浅色画未分配，柱高＝该机型的容量。
    cluster_models = {}
    for cluster in clu_model_ch:
        cluster_models[cluster] = [
            {"name": t, "card_hours": round(v, 3),
             "cards": clu_model_cards[cluster].get(t, 0),
             "orgs": [{"name": o, "card_hours": round(x, 3),
                       "by_hour": [round(y, 3) for y in clu_model_org_hour[cluster][t][o]],
                       "repos": [{"name": rp, "card_hours": round(rv, 3),
                                  "by_hour": [round(y, 3)
                                              for y in clu_model_org_repo_hour[cluster][t][o][rp]]}
                                 for rp, rv in sorted(clu_model_org_repo[cluster][t][o].items(),
                                                      key=lambda z: (-z[1], z[0]))],
                       "names": [{"name": k, "card_hours": round(nv, 3),
                                  "pods": clu_model_org_name_pods[cluster][t][o][k],
                                  "by_hour": [round(y, 3)
                                              for y in clu_model_org_name_hour[cluster][t][o][k]]}
                                 for k, nv in sorted(clu_model_org_name[cluster][t][o].items(),
                                                     key=lambda z: (-z[1], z[0]))]}
                      for o, x in sorted(clu_model_org[cluster][t].items(),
                                         key=lambda y: (-y[1], y[0]))],
             "by_hour": [round(x, 3) for x in clu_model_hour[cluster][t]]}
            for t, v in sorted(clu_model_ch[cluster].items(), key=lambda x: (-x[1], x[0]))
        ]

    diag = {
        "envs": len(envs),
        "env_dedup": sum(1 for r in envs.values() if r["n"] > 1),
        "env_no_ip": no_ip,
        "span_cst": "%s ~ %s" % (g_start.astimezone(CST).strftime("%Y-%m-%d %H:%M"),
                                 g_end.astimezone(CST).strftime("%H:%M")),
        "persist_pods": persist,
        "by_mode": {k: round(v, 3) for k, v in sorted(mode_ch.items(), key=lambda x: -x[1])},
        "by_source": {k: round(v, 3) for k, v in sorted(src_ch.items(), key=lambda x: -x[1])},
        "windows": [p[0] for p in pairs],
        "pool_types": len(pools),
        "pool_cards": sum(type_cards.values()),
        "pool_unknown_ch": round(pool_ch.get(UNKNOWN_TYPE, 0.0), 3),
        "cluster_models": len(cluster_models),
        "cluster_models_ch": round(sum(v["card_hours"] for lst in cluster_models.values()
                                       for v in lst), 3),
    }
    return projects, pools, diag, cluster_models


def collect_day_repos(projects):
    """当天有 NPU 卡时的仓库 → 社区（速查表「项目与仓库映射」用）。

    直接复用卡时聚合结果：项目 repos 本身就是按卡时降序取的前 6 个仓，
    与「项目卡时与占比」tooltip 展示的仓完全同源，避免映射里冒出卡时视图
    看不到的纯 CPU CI 仓。社区归属已在 collect_projects 里做过 organization 兜底。
    """
    out = {}
    for p in projects or []:
        if p["name"] == UNASSIGNED:
            continue
        repos = [r["name"] for r in p["repos"] if r.get("card_hours", 0) > 0]
        if repos:
            out[p["name"]] = repos
    return out


def parse_dur(txt):
    """'1h2m3s' -> 秒数；空 / 非法返回 0。"""
    if not txt:
        return 0
    total = 0
    for v, u in re.findall(r"(\d+)([hms])", str(txt)):
        total += int(v) * {"h": 3600, "m": 60, "s": 1}[u]
    return total


TASK_KEY_RES = [
    re.compile(r"\s*\([^()]*@[^()]*\)"),        # (vllm@sha / vllm@v0.34.0)
    re.compile(r"\s*card-\(part \d+-\d+\)"),    # card-(part 1-1)
]


def norm_task(job):
    """job_display_name -> 任务名：去掉版本/commit 括号、part 后缀，以及 '/ 步骤' 尾巴。

    这样才能把同一条流水线不同 commit、不同分片的实例归并成一个任务
    （原始 job_display_name 有 1400+ 种，归一后 600 多种）。
    """
    s = (job or "").strip()
    for rx in TASK_KEY_RES:
        s = rx.sub("", s)
    s = re.sub(r"\s*/.*$", "", s)
    return s.strip() or (job or "").strip()


STEP_5MIN = 300
BUCKETS_5MIN = 24 * 60 * 60 // STEP_5MIN          # 288
TIME_LABELS_5MIN = ["%02d:%02d" % (i * 5 // 60, i * 5 % 60) for i in range(BUCKETS_5MIN)]


def rle_encode(series):
    """把 288 桶序列压成 [值, 游程长度, ...]（保留开头全零游程、去掉结尾全零游程）。

    保留开头的零游程是为了让前端解码时能从下标 0 顺次铺满，结尾零游程由前端按 0 补齐。
    数据里非零桶只占 ~6%，游程编码把逐任务 5 分钟序列从 ~730KB 压到 ~100KB。
    """
    runs = []
    n = len(series)
    i = 0
    while i < n:
        v = series[i]
        j = i
        while j < n and series[j] == v:
            j += 1
        runs.append(v)
        runs.append(j - i)
        i = j
    while len(runs) >= 2 and runs[-2] == 0:
        runs.pop()
        runs.pop()
    return runs


def collect_runner(windows, raw_root, day):
    """按「任务名」归类 Runner 的运行 / 排队（口径全部来自 env 记录，不单采队列）。

    排队区间 = [created_at - wait_duration, created_at)，运行区间 = [created_at, expires_at)。
    只统计带 job_display_name 的记录：系统 pod（nginx 缓存 / provisioner 之类）没有任务名，
    不属于「Runner 排队」，不参与本表（它们仍计入资源页的整机口径）。
    再排除不持有 NPU 卡的纯 CPU 任务（CPU 不算）：它们跑在构建 / 管理节点上，
    映射不到机型、只会形成「未知机型」并稀释真实机型的实例数。

    返回每条任务：
      project / repo / platform / name —— 聚合键：社区 × 仓库 × 平台 × 任务名
                           （platform 取 gitcode / github / codearts，判不出为空）；
      running / waiting —— 当天该任务处于运行 / 排队状态的实例数；
      r5 / w5           —— 逐 5 分钟（288 桶 = 00:00 ~ 23:55）的运行 / 排队实例数，
                           以 [值, 游程长度, ...] 紧凑编码（页面用它画堆叠时序柱）；
      p50 / p90 / pmax  —— 排队时长分位（秒，仅取 wait>0 的实例）；
      cards / models    —— 该任务的卡时、机型卡时构成。
    """
    if not raw_root or not os.path.isdir(raw_root):
        return None
    pairs = raw_pairs(windows, raw_root)
    if not pairs:
        return None

    g_end = max(p[3] for p in pairs)
    cut = min(datetime.now(UTC), g_end)
    day0 = datetime(day.year, day.month, day.day, tzinfo=CST)
    d0 = day0.astimezone(UTC)
    d1 = (day0 + timedelta(days=1)).astimezone(UTC)
    ip2type, _ = load_node_types(pairs, day)

    # 先按 env_id 合并去重（一条 pod 会在多个槽里反复出现），字段取「更完整的那份」
    envs = {}
    for _tag, d, _ws, _we in pairs:
        for fpath in rawio.raw_files(d):
            for env in rawio.load_rows(fpath):
                if (env.get("cluster") or "").strip() in EXCLUDE_CLUSTERS:
                    continue
                cm = env.get("extend_env_comments") or {}
                job = (cm.get("job_display_name") or "").strip()
                if not job:
                    continue
                proj, _rule, repo = resolve_org(cm)
                plat, plat_rank = platform_of(env, cm, repo)
                eid = env.get("env_id") or ("%s|%s" % (env.get("name"), env.get("cluster")))
                created = parse_ts(env.get("created_at"))
                expires = parse_ts(env.get("expires_at"))
                wait = parse_dur(env.get("wait_duration"))
                c = env_cards(env)
                rec = envs.get(eid)
                if rec is None:
                    envs[eid] = dict(job=job, created=created, expires=expires, wait=wait,
                                     cards=c, node_ip=(env.get("node_ip") or "").strip(),
                                     name=(env.get("name") or "").strip(),
                                     proj=proj, repo=repo, plat=plat, plat_rank=plat_rank,
                                     # GitHub 有 workflow_run_id；GitCode 只有 pipeline_run_id，
                                     # 但它就是 atomgit API 的 run 主键，两者取到即同一个 run id。
                                     run=(cm.get("workflow_run_id")
                                          or cm.get("pipeline_run_id") or "").strip(),
                                     # job 级定位：GitCode 编号跳转要拼
                                     # {repository_url 去 .git}/actions/runs/{run}/job/{job_external_id}
                                     job_ext=(cm.get("job_external_id") or "").strip(),
                                     repo_url=(cm.get("repository_url") or "").strip(),
                                     # 流水线名（workflow_ref 的文件名，如 pr_test.yaml）
                                     wf=workflow_name(cm))
                else:
                    if created and (rec["created"] is None or created < rec["created"]):
                        rec["created"] = created
                    if expires and (rec["expires"] is None or expires > rec["expires"]):
                        rec["expires"] = expires
                    if wait > rec["wait"]:
                        rec["wait"] = wait
                    if c > rec["cards"]:
                        rec["cards"] = c
                    if not rec["node_ip"]:
                        rec["node_ip"] = (env.get("node_ip") or "").strip()
                    if not rec["name"]:
                        rec["name"] = (env.get("name") or "").strip()
                    if not rec["repo"] and repo:
                        rec["proj"], rec["repo"] = proj, repo
                    if plat and (plat_rank > rec["plat_rank"] or not rec["plat"]):
                        rec["plat"], rec["plat_rank"] = plat, plat_rank
                    if not rec["run"]:
                        rec["run"] = (cm.get("workflow_run_id")
                                      or cm.get("pipeline_run_id") or "").strip()
                    if not rec["job_ext"]:
                        rec["job_ext"] = (cm.get("job_external_id") or "").strip()
                    if not rec["repo_url"]:
                        rec["repo_url"] = (cm.get("repository_url") or "").strip()
                    if not rec["wf"]:
                        rec["wf"] = workflow_name(cm)

    def state_span(lo, hi):
        """区间 [lo, hi) 内「桶起点」落在其中的桶：该桶代表这一时刻的瞬时状态。

        时序图与容量快照同口径（快照取整 5 分钟那一刻的在册/已用卡数），所以占用
        只能算「此刻仍在运行」的实例。按重叠计会把桶内 17:31 才起、17:33 就结束的
        任务也算进 17:30，同一节点多批任务叠加后出现「占用卡数 > 在册卡数」的假超限。
        """
        if hi <= lo:
            return None
        i0 = int(math.ceil((lo - d0).total_seconds() / float(STEP_5MIN)))
        i1 = int(math.ceil((hi - d0).total_seconds() / float(STEP_5MIN))) - 1
        if i0 < 0:
            i0 = 0
        if i1 > BUCKETS_5MIN - 1:
            i1 = BUCKETS_5MIN - 1
        if i1 < i0:
            return None
        return i0, i1

    def pct(vals, q):
        if not vals:
            return 0
        vs = sorted(vals)
        return int(vs[min(len(vs) - 1, int(len(vs) * q))])

    tasks = {}
    mods = {}
    for rec in envs.values():
        if rec["created"] is None:
            continue
        if rec["cards"] <= 0:
            # 纯 CPU 任务（不持有 NPU 卡）不算：它们跑在构建 / 管理节点上，
            # 既映射不到任何 NPU 机型，也会稀释真实机型的运行 / 排队实例数。
            continue
        # 同一实例只落一个机型（node_ip → npuModel），所以按机型聚合与按任务聚合
        # 是同一批实例的两种切法：Σ机型.running == Σ任务.running，口径严格对齐。
        model = ip2type.get(rec["node_ip"]) or UNKNOWN_TYPE
        if model == UNKNOWN_TYPE:
            # 有卡但 node_ip 缺失 / 不在容量快照里，归不到具体机型：单列「未知机型」
            # 只会污染机型表，直接不计入 Runner 口径。
            continue
        # 聚合粒度：社区 × 仓库 × 平台 × 任务名。仅「未归属」任务做名称归一化（去掉版本 /
        # commit 括号、分片与步骤后缀），有归属的任务保留原始 job_display_name。
        # 平台必须进 key：同名仓库跨平台（如 Ascend/pytorch 同时在 GitHub 与 GitCode 跑）
        # 时，不加平台会把两个平台的实例混成一行、卡时与排队分位全被搅在一起。
        tname = norm_task(rec["job"]) if rec["proj"] == UNASSIGNED else rec["job"]
        key = (rec["proj"], rec["repo"], rec["plat"], tname)
        t = tasks.get(key)
        if t is None:
            t = tasks[key] = dict(id=len(tasks), name=tname,
                                  proj=rec["proj"], repo=rec["repo"], plat=rec["plat"],
                                  wf={},
                                  running=0, waiting=0, waits=[],
                                  r=[0] * BUCKETS_5MIN, w=[0] * BUCKETS_5MIN,
                                  rc=[0] * BUCKETS_5MIN, wc=[0] * BUCKETS_5MIN,
                                  mm=defaultdict(lambda: dict(
                                      r=[0] * BUCKETS_5MIN, w=[0] * BUCKETS_5MIN,
                                      rc=[0] * BUCKETS_5MIN, wc=[0] * BUCKETS_5MIN)),
                                  models=defaultdict(float), cards=0.0)

        # 流水线名只做展示：同一任务名可能跨多条流水线，取实例数最多的那条（并列取字典序）。
        if rec["wf"]:
            t["wf"][rec["wf"]] = t["wf"].get(rec["wf"], 0) + 1

        md = mods.get(model)
        if md is None:
            md = mods[model] = dict(running=0, waiting=0, waits=[],
                                    r=[0] * BUCKETS_5MIN, w=[0] * BUCKETS_5MIN,
                                    rc=[0] * BUCKETS_5MIN, wc=[0] * BUCKETS_5MIN,
                                    cards=0.0, inst=[])

        a_raw = rec["created"]
        b_raw = rec["expires"]
        b_eff = b_raw or cut
        a = max(a_raw, d0)
        b = min(b_eff, d1)
        if b <= a:
            continue
        run_sec = (b - a).total_seconds()
        q0 = max(rec["created"] - timedelta(seconds=rec["wait"]), d0)
        q1 = min(rec["created"], d1)
        wait_sec = max(0.0, (q1 - q0).total_seconds()) if rec["wait"] > 0 else 0.0

        # 实例区间（秒，相对当天 00:00 CST）：页面按顶部「日期＋时段」筛选汇总表时，
        # 用它精确重算该时段的运行/排队实例数、等待分位与占用卡时，而不是只能看全天。
        # 用秒而不是分钟，避免取整把卡时算高。
        # [运行起, 运行止, 排队起, 排队止, 排队时长秒, 卡数, 任务id, 实例名, 未释放标记,
        #  run_id, job_external_id, repository_url]
        # 后三个用于「编号」跳转流水线：
        #   GitHub  → https://github.com/{repo}/actions/runs/{run_id}
        #   GitCode → {repository_url 去 .git}/actions/runs/{run_id}/job/{job_external_id}
        # 起止存原始值（可跨天为负 / 超过 86400），下钻明细要显示真实排队与运行时间；
        # 运行/排队序列仍用裁剪后的 a/b 计算，不受影响。
        md["inst"].append([
            int(round((a_raw - d0).total_seconds())),
            int(round((b_eff - d0).total_seconds())),
            int(round(((a_raw - timedelta(seconds=rec["wait"])) - d0).total_seconds())),
            int(round((a_raw - d0).total_seconds())),
            int(round(rec["wait"])) if rec["wait"] > 0 else 0,
            int(rec["cards"]),
            t["id"],
            rec["name"] or "",
            1 if b_raw is None else 0,
            rec["run"] or "",
            rec["job_ext"] or "",
            rec["repo_url"] or "",
        ])

        t["running"] += 1
        md["running"] += 1
        rs = state_span(a, b)
        tm = t["mm"][model]
        if rs:
            for i in range(rs[0], rs[1] + 1):
                t["r"][i] += 1
                t["rc"][i] += rec["cards"]
                tm["r"][i] += 1
                tm["rc"][i] += rec["cards"]
                md["r"][i] += 1
                md["rc"][i] += rec["cards"]
        if wait_sec > 0:
            t["waiting"] += 1
            md["waiting"] += 1
            ws = state_span(q0, q1)
            if ws:
                for i in range(ws[0], ws[1] + 1):
                    t["w"][i] += 1
                    t["wc"][i] += rec["cards"]
                    tm["w"][i] += 1
                    tm["wc"][i] += rec["cards"]
                    md["w"][i] += 1
                    md["wc"][i] += rec["cards"]
        if rec["wait"] > 0:
            t["waits"].append(rec["wait"])
            md["waits"].append(rec["wait"])
        if rec["cards"] > 0:
            ch = rec["cards"] * run_sec / 3600.0
            t["cards"] += ch
            t["models"][model] += ch
            md["cards"] += ch

    out = []
    for _key, t in tasks.items():
        row = {
            "id": t["id"],
            "name": t["name"],
            "project": t["proj"],
            "repo": t["repo"],
            "platform": t["plat"],
            "workflow": (sorted(t["wf"].items(), key=lambda x: (-x[1], x[0]))[0][0]
                         if t["wf"] else ""),
            "running": t["running"],
            "waiting": t["waiting"],
            "p50": pct(t["waits"], 0.5),
            "p90": pct(t["waits"], 0.9),
            "pmax": max(t["waits"]) if t["waits"] else 0,
            "cards": round(t["cards"], 3),
            "models": {m: round(v, 3) for m, v in
                       sorted(t["models"].items(), key=lambda x: (-x[1], x[0]))},
            "r5": rle_encode(t["r"]),
            "w5": rle_encode(t["w"]),
            "rc5": rle_encode(t["rc"]),
            "wc5": rle_encode(t["wc"]),
        }
        # mmk = 该任务实际出现过的机型（含只在排队、没有运行卡时的机型），下钻按它筛任务。
        row["mmk"] = sorted(t["mm"].keys())
        out.append(row)

    # 按资源类型（机型）聚合：运行/排队实例数、等待分位、卡时；
    # r5/w5 = 逐 5 分钟实例数，rc5/wc5 = 逐 5 分钟卡数（申请 / 占用），页面 hover 用。
    mout = []
    for name, md in mods.items():
        waits = md["waits"]
        mout.append({
            "name": name,
            "running": md["running"],
            "waiting": md["waiting"],
            "avg": int(round(sum(waits) / len(waits))) if waits else 0,
            "p50": pct(waits, 0.5),
            "p90": pct(waits, 0.9),
            "pmax": max(waits) if waits else 0,
            "cards": round(md["cards"], 3),
            "r5": rle_encode(md["r"]),
            "w5": rle_encode(md["w"]),
            "rc5": rle_encode(md["rc"]),
            "wc5": rle_encode(md["wc"]),
            "inst": md["inst"],
        })

    out.sort(key=lambda x: (-(x["running"] + x["waiting"]), -x["p90"], x["name"]))
    mout.sort(key=lambda x: (-(x["running"] + x["waiting"]), x["name"]))
    return {
        "tasks": out,
        "models": mout,
        "totals": {
            "tasks": len(out),
            "running": sum(x["running"] for x in out),
            "waiting": sum(x["waiting"] for x in out),
            "cards": round(sum(x["cards"] for x in out), 3),
        },
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", required=True, help="2026-11-30")
    ap.add_argument("--raw-root", default=paths.RAW_DIR,
                    help="raw 根目录（含 <date>/ 子目录与 _day.json）；默认 out/raw")
    ap.add_argument("--out", required=True, help="输出的 .js 路径")
    ap.add_argument("--no-projects", action="store_true", help="只做集群维度，不聚合社区维度")
    ap.add_argument("--warmup", action="store_true",
                    help="标记为预热日：归档保留但页面日期控件不列出该天（跨天任务仍需计入）")
    args = ap.parse_args()

    day_path = os.path.join(args.raw_root, args.date, "_day.json")
    if not os.path.isfile(day_path):
        raise SystemExit("没有找到 %s 的天级归档：%s\n先跑 collect_day.py 把这一天的整点槽采齐"
                         % (args.date, day_path))
    windows = load_day(day_path)
    doc = windows[0][3]
    heat = doc.get("heatmap") or {}
    slots = (doc.get("window") or {}).get("slots") or []

    day = datetime.strptime(args.date, "%Y-%m-%d").replace(tzinfo=CST)
    HOURS = 24

    # 覆盖秒数与每小时占用在天级折叠（lib/daily.py）时已经算好：
    # hour_coverage_seconds 是当天所有槽的并集，槽之间首尾相接，天然不重叠
    union_sec = [float(v or 0.0) for v in (heat.get("hour_coverage_seconds") or [])]
    union_sec = (union_sec + [0.0] * HOURS)[:HOURS]

    clusters = []
    for row in heat.get("clusters") or []:
        if (row.get("cluster") or "").strip() in EXCLUDE_CLUSTERS:
            continue
        occ_h = [round(float(v or 0.0), 3) for v in (row.get("occupied_by_hour") or [])]
        occ_h = (occ_h + [0.0] * HOURS)[:HOURS]
        cov_h = [round(float(v or 0.0), 1) for v in (row.get("coverage_seconds") or [])]
        cov_h = (cov_h + [0.0] * HOURS)[:HOURS]
        avg_h = []
        for h in range(HOURS):
            base = union_sec[h] or cov_h[h]
            avg_h.append(round(occ_h[h] / (base / 3600.0), 2) if base > 0 else None)
        clusters.append({
            "name": row.get("cluster"),
            "total_cards": row.get("total_cards"),
            "pods": row.get("pods") or 0,
            "pods_with_cards": row.get("pods_with_cards") or 0,
            "occupied_card_hours": round(sum(occ_h), 3),
            "occupied_by_hour": occ_h,
            "avg_cards_by_hour": avg_h,
            "coverage_seconds": cov_h,
        })

    totals_occ = [round(sum(c["occupied_by_hour"][h] for c in clusters), 3) for h in range(HOURS)]
    totals_avg = [None] * HOURS
    for h in range(HOURS):
        if union_sec[h] > 0:
            totals_avg[h] = round(totals_occ[h] / (union_sec[h] / 3600.0), 2)

    cap_total = sum(c["total_cards"] or 0 for c in clusters)
    covered_hours = sum(union_sec) / 3600.0
    occupied = sum(totals_occ)
    cap_card_hours = cap_total * covered_hours

    # 社区维度 / 资源池维度
    projects = None
    pools = None
    cluster_models = None
    pdiag = {}
    raw_root = args.raw_root

    # 掉卡监控：只看容量快照，所以即使 --no-projects 也照常输出
    cap_pairs = raw_pairs(windows, raw_root)
    cap_by_hour = load_capacity_by_hour(cap_pairs, day) if cap_pairs else None
    # 5 分钟一帧的「在册卡数 / 占用卡数」时序（页面实时曲线用）
    cap_5min = load_capacity_series_5min(cap_pairs, day) if cap_pairs else None

    runner = None
    repo_map = {}
    if not args.no_projects:
        projects, pools, pdiag, cluster_models = collect_projects(windows, raw_root, day)
        # Runner 排队（按任务名归类）：同样只依赖 env 记录，随社区维度一起产出
        runner = collect_runner(windows, raw_root, day)
        # 速查表「项目与仓库映射」：与卡时视图同源，只取各社区当天有卡时的仓库
        repo_map = collect_day_repos(projects)

    # 资源池 × 机型 挂到 clusters[]：只有 env 记录能给出机型，所以放在 collect_projects 之后
    # 顺带核对「各机型在册卡数之和」与池总卡数：两者来自不同接口字段，允许小差
    for c in clusters:
        c["models"] = (cluster_models or {}).get(c["name"], [])
        if c["models"] and c["total_cards"]:
            s = sum(m["cards"] for m in c["models"])
            if abs(s - c["total_cards"]) > max(4, 0.05 * c["total_cards"]):
                print("  [warn] %s 机型卡数合计 %d ≠ 池总卡数 %d" % (c["name"], s, c["total_cards"]))

    slim = {
        "schema": "resource-day/1",
        "date": args.date,
        "hours": HOURS,
        "warmup": True if args.warmup else False,
        "capacity": {"total_cards": cap_total},
        "capacity_by_hour": cap_by_hour,
        "capacity_5min": cap_5min,
        "windows": [
            {"start_cst": s.get("start_cst"), "end_cst": s.get("end_cst"),
             "hours": s.get("hours")}
            for s in slots
        ],
        "clusters": clusters,
        "totals_by_hour": totals_occ,
        "totals_avg_by_hour": totals_avg,
        "hour_coverage_seconds": [round(v, 1) for v in union_sec],
        "covered_hours": round(covered_hours, 3),
        "occupied_card_hours": round(occupied, 3),
        "capacity_card_hours": round(cap_card_hours, 3),
        "avg_occupied_cards": round(occupied / covered_hours, 2) if covered_hours > 0 else None,
        "utilization": round(occupied / cap_card_hours, 6) if cap_card_hours > 0 else None,
        "projects": projects if projects is not None else [],
        "repo_map": repo_map,
        "pools": pools if pools is not None else [],
        "runner": runner if runner is not None else {"tasks": [], "totals": {}},
        "meta": {
            "source": "pod-history-api",
            "slots_merged": len(slots),
            "files": [os.path.basename(day_path)],
            "project_dim": pdiag,
        },
    }

    os.makedirs(os.path.dirname(args.out), exist_ok=True)
    # runner 段每条任务带 3 个 24 元数组（r/w/ch），indent=2 会让每个元素占一行、把包撑到 3 倍；
    # 用占位符把它单独压成一行（紧凑 JSON）塞回去，其余部分维持可读的缩进。
    runner_payload = slim["runner"]
    slim["runner"] = "@@RUNNER@@"
    body = json.dumps(slim, ensure_ascii=False, indent=2)
    body = body.replace('"@@RUNNER@@"', json.dumps(
        runner_payload, ensure_ascii=False, separators=(",", ":")))
    with open(args.out, "w", encoding="utf-8") as fp:
        fp.write(HEAD)
        fp.write(TPL % (args.date, body))

    print("已写出 %s（%d 字节）" % (args.out, os.path.getsize(args.out)))
    print("  整半点槽 %d 个 · 覆盖 %.2f 小时 · 集群 %d 个 · 卡数 %d" % (
        len(slots), covered_hours, len(clusters), cap_total))
    print("  容量卡时 %.1f / 占用卡时 %.3f / 平均同时占用 %s 卡 / 使用率 %.2f%%" % (
        cap_card_hours, occupied, slim["avg_occupied_cards"], 100 * (slim["utilization"] or 0)))
    holes = [("%02d" % h) for h in range(HOURS) if union_sec[h] <= 0]
    print("  未采集小时：%s" % (", ".join(holes) if holes else "无"))

    if cap_by_hour is None:
        print("  [warn] 掉卡监控未生成：raw 目录下没有与窗口同名的子目录")
    else:
        ev = cap_by_hour["changes"]
        lost = sum(e["delta"] for e in ev if e["delta"] < 0)
        gain = sum(e["delta"] for e in ev if e["delta"] > 0)
        print("\n  掉卡监控：容量快照变化 %d 次 · 掉卡 %d 卡 / 加卡 %+d 卡" % (len(ev), lost, gain))
        for e in ev:
            print("    %s  %-15s %s → %s (%+d)  %s" % (
                e["t"], e["cluster"], e["prev"], e["cur"], e["delta"],
                " / ".join("%s %d→%d" % (n["ip"], n["prev"], n["cur"]) for n in e["nodes"])))

    if projects is None:
        print("  [warn] 社区维度未生成：%s" % pdiag.get("skipped", "未知原因"))
    else:
        tot = sum(p["card_hours"] for p in projects)
        print("\n  社区维度：%d 个 · 合计 %.1f 卡时（集群口径 %.1f，差 %+.1f / %+.2f%%）" % (
            len(projects), tot, occupied, tot - occupied,
            100.0 * (tot - occupied) / occupied if occupied else 0.0))
        print("  env 合并：%d 个（跨窗口重复 %d）· 窗口 %s" % (
            pdiag["envs"], pdiag["env_dedup"], pdiag["span_cst"]))
        print("  时间来源：%s" % " / ".join(
            "%s %.1f" % (k, v) for k, v in pdiag["by_mode"].items()))
        print("  社区排名：")
        for p in projects:
            print("    %8.1f  %5.1f%%  %4d pods  %s" % (
                p["card_hours"], 100.0 * p["card_hours"] / tot if tot else 0.0,
                p["pods"], p["name"]))
        if occupied and abs(tot - occupied) > occupied * 0.01:
            print("  [warn] 社区合计与集群占用差超过 1%%，请检查 raw 与归档窗口是否一致")

        if pools:
            ptot = sum(p["card_hours"] for p in pools)
            print("\n  机型维度（npuModel）：%d 种机型 · 合计 %.1f 卡时（差 %+.1f）· 在册卡数 %d"
                  % (len(pools), ptot, ptot - occupied, pdiag.get("pool_cards", 0)))
            for p in pools:
                print("    %8.1f  %5.1f%%  %4d 卡  %4d pods  %s" % (
                    p["card_hours"], 100.0 * p["card_hours"] / ptot if ptot else 0.0,
                    p["cards"], p["pods"], p["name"]))
            if pdiag.get("pool_unknown_ch"):
                print("  [warn] 有 %.1f 卡时没匹配到机型（node_ip 不在 capacity 节点表里）"
                      % pdiag["pool_unknown_ch"])

        if cluster_models:
            print("\n  资源池 × 机型：%d 个资源池 · 合计 %.1f 卡时（集群口径 %.1f，差 %+.1f）"
                  % (len(cluster_models), pdiag.get("cluster_models_ch", 0.0), occupied,
                     pdiag.get("cluster_models_ch", 0.0) - occupied))
            for name in sorted(cluster_models, key=lambda k: -sum(m["card_hours"] for m in cluster_models[k])):
                lst = cluster_models[name]
                print("    %8.1f  %2d 种机型  %s  →  %s" % (
                    sum(m["card_hours"] for m in lst), len(lst), name,
                    " / ".join("%s %.1f(%d卡)" % (m["name"], m["card_hours"], m["cards"])
                               for m in lst)))

    if runner:
        rt = runner["totals"]
        print("\n  Runner 排队（按任务名）：%d 个任务 · 运行实例 %d / 排队实例 %d · 卡时 %.1f" % (
            rt["tasks"], rt["running"], rt["waiting"], rt["cards"]))
        for x in runner["tasks"][:12]:
            print("    %4d 运行 / %4d 排队  p90=%-6d  %5.1f 卡时  %s" % (
                x["running"], x["waiting"], x["p90"], x["cards"], x["name"][:56]))


if __name__ == "__main__":
    main()

# -*- coding: utf-8 -*-
"""社区归并：用 PR 看板的「社区 ↔ 仓库」映射，替代 organization 字段硬归纳。

为什么不再直接用 organization
------------------------------
同一台机器上跑的 env，organization 字段的语义并不统一。例如 organization=Ascend
下面同时挂着 sglang / pytorch / docs / Ascend-CI / MindSpeed-LLM / MindSpeed-Ops，
它们在 PR 看板里分属 SgLang、AscendForPyTorch、MindSpeed 等不同社区；
反过来 vllm-project、sgl-project 这些 org 又能一一对上社区。
所以正确做法是「拿仓库全名去映射表里撞社区」，撞不到才回落到 organization 原值。

归并层级（命中即停）
--------------------
1. 人工钉住的归属    -> overrides 里写的社区名    （rule = "override"）
2. 仓库全名精确命中  -> PR 看板社区名           （rule = "pr-full"）
3. 仓库短名唯一命中  -> PR 看板社区名           （rule = "pr-short"）
4. 组织级整挂        -> orgOverrides 里写的社区名（rule = "org-override"）
5. organization 原值                          （rule = "organization"）
6. 都没有 -> 未归属                            （rule = "unassigned"）

orgOverrides 用于「某个 org 下的仓库全部算同一个社区」，例如 vllm-project 下
除 vllm-ascend 之外还有 vllm-omni 等仓库，业务上都算 vllm-ascend 社区。

映射文件由 tools/build_community_map.py 从
openlibing-pr-rca/out/work/step_1_scope.json 生成，不要手工维护社区名单；
overrides / orgOverrides 两段是人工维护的个别例外（例如 Ascend/sglang 这种 fork
按业务口径要挂到 Ascend，而不是短名撞到 SgLang），重新生成时会原样保留。
"""
import json
import os
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import paths  # noqa: E402

UNASSIGNED = "未归属"


class CommunityMap(object):
    def __init__(self, communities=None, overrides=None, org_overrides=None):
        self.communities = communities or {}
        self.overrides = dict((k.lower(), v) for k, v in (overrides or {}).items())
        self.org_overrides = dict((k.lower(), v) for k, v in (org_overrides or {}).items())
        self._exact = {}
        self._short = defaultdict(set)
        for name, repos in self.communities.items():
            for full in repos:
                self._exact[full.lower()] = name
                self._short[full.split("/")[-1].lower()].add(name)

    def __len__(self):
        return len(self.communities)

    def resolve(self, repo, org):
        """返回 (社区名, 归并规则)。"""
        r = (repo or "").strip().strip("/")
        if r:
            hit = self.overrides.get(r.lower())
            if hit:
                return hit, "override"
            hit = self._exact.get(r.lower())
            if hit:
                return hit, "pr-full"
            cand = self._short.get(r.split("/")[-1].lower())
            if cand and len(cand) == 1:
                return next(iter(cand)), "pr-short"
        # 组织级整挂：organization 字段或仓库首段命中即整挂到指定社区
        for key in ((org or "").strip(), r.split("/")[0] if r else ""):
            if key:
                hit = self.org_overrides.get(key.lower())
                if hit:
                    return hit, "org-override"
        org = (org or "").strip()
        if org:
            return org, "organization"
        return UNASSIGNED, "unassigned"

    def missing(self, repos):
        """返回既没全名命中、也没短名命中的仓库（用于巡检映射缺口）。"""
        out = []
        for r in repos:
            rule = self.resolve(r, None)[1]
            if rule == "unassigned":
                out.append(r)
        return out


_CACHE = {}


def load(path=None):
    """读取映射表；文件不存在时返回空映射（全部回落到 organization）。"""
    p = path or paths.COMMUNITY_MAP
    if p in _CACHE:
        return _CACHE[p]
    raw = {}
    if os.path.isfile(p):
        with open(p, "r", encoding="utf-8") as f:
            raw = json.load(f) or {}
    cm = CommunityMap(raw.get("communities") or {},
                      raw.get("overrides") or {},
                      raw.get("orgOverrides") or {})
    _CACHE[p] = cm
    return cm

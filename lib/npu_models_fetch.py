# -*- coding: utf-8 -*-
"""机型台账（config/npu_models/<date>.json）补抓：按天并发调用 CDP 抓取脚本。

台账来自 openLibing 资源运营看板 ops-resource-pool-detail 接口，依赖 Chrome 已登录
www.openlibing.com。缺失时出包会回退到未拆分的机型名（如 Ascend 910 C），
所以统一流程里把它作为一个独立阶段补齐。
"""
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(BASE, "tools", "fetch_npu_models_cdp.js")
OUT_DIR = os.path.join(BASE, "config", "npu_models")


def _fetch_one(day, out_dir, force):
    out = os.path.join(out_dir, day + ".json")
    if not force and os.path.isfile(out) and os.path.getsize(out) > 100:
        return day, True, "已存在"
    cmd = ["node", SCRIPT, day, day, out]
    res = subprocess.run(cmd, cwd=BASE, capture_output=True, text=True,
                         encoding="utf-8", errors="replace")
    if res.returncode != 0:
        tail = (res.stderr or res.stdout or "").strip().splitlines()
        return day, False, tail[-1] if tail else "node 退出 %d" % res.returncode
    return day, True, "已抓取"


def fetch_days(days, threads=5, force=False, out_dir=None, log=print):
    out_dir = out_dir or OUT_DIR
    os.makedirs(out_dir, exist_ok=True)
    ok = []
    with ThreadPoolExecutor(max_workers=max(1, threads), thread_name_prefix="models") as pool:
        futs = {pool.submit(_fetch_one, d, out_dir, force): d for d in sorted(set(days))}
        for fut in as_completed(futs):
            day, good, msg = fut.result()
            log("  [机型] %s %s（%s）" % (day, "OK" if good else "失败", msg))
            if good:
                ok.append(day)
    return ok

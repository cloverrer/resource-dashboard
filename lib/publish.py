# -*- coding: utf-8 -*-
"""raw → 页面派生包的统一发布入口。

职责
----
单一事实源是 out/raw/<date>/（env 记录 + _capacity.json + _day.json）。
页面实际读的是派生包 out/archive/<YYYY>/<YYYY-MM>/<date>.js 和合并后的 days.js，
它们只是 raw 的物化视图（raw 单日 ≈ 71 MB，派生包 ≈ 0.4 MB，瘦身约 170 倍，
所以派生这一层要保留；要治的是「派生包落后于 raw」这个漂移问题）。

折库（collect_day.py / tools/fold_leftover_stage.py）结束后调用 publish_dates()，
把受影响的当天包重出并重建 days.js，派生包永远跟得上 raw，不再需要手工跑 emit。

设计
----
- 走命令行契约（emit_archive_js.py / tools/build_manifest.py），不重复实现聚合逻辑；
  用 sys.executable 拉起，避开 WindowsApps 下 0 字节的 python.exe 占位入口。
- 原样保留已有派生包的 warmup 标记（预热日不在页面日期控件里列出）。
- 任何一天出包失败只记日志、不抛异常，采集流程不受影响。
"""
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paths  # noqa: E402

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WARMUP_RE = re.compile(r'"warmup":\s*(true|false)')


def pack_path(archive_root, date):
    y, m, _ = date.split("-")
    return os.path.join(archive_root, y, "%s-%s" % (y, m), date + ".js")


def existing_warmup(path):
    """读已有派生包里的 warmup 标记；文件不存在/读不到都当 False。"""
    if not os.path.isfile(path):
        return False
    try:
        with open(path, encoding="utf-8") as fp:
            m = WARMUP_RE.search(fp.read())
    except OSError:
        return False
    return bool(m and m.group(1) == "true")


def _run(cmd):
    return subprocess.run(cmd, cwd=BASE, capture_output=True, text=True,
                          encoding="utf-8", errors="replace")


def publish_dates(dates, raw_dir=None, archive_root=None, log=print, threads=5):
    """重出给定日期的派生包并重建 days.js。返回成功重出的日期列表。

    threads：并行出包的进程数（每天一个 emit 子进程，彼此写不同文件，可并发）。
    """
    raw_dir = os.path.abspath(raw_dir or paths.RAW_DIR)
    archive_root = os.path.abspath(archive_root or paths.ARCHIVE_DIR)
    emit_py = os.path.join(BASE, "emit_archive_js.py")
    mani_py = os.path.join(BASE, "tools", "build_manifest.py")

    def emit_one(date):
        day_path = os.path.join(raw_dir, date, "_day.json")
        if not os.path.isfile(day_path):
            return date, False, "没有天级归档"
        out_path = pack_path(archive_root, date)
        cmd = [sys.executable, emit_py, "--date", date,
               "--raw-root", raw_dir, "--out", out_path]
        if existing_warmup(out_path):
            cmd.append("--warmup")
        res = _run(cmd)
        if res.returncode != 0:
            tail = (res.stderr or res.stdout or "").strip().splitlines()
            return date, False, tail[-1] if tail else "无输出"
        return date, True, ""

    ok = []
    targets = sorted(set(dates))
    if targets:
        with ThreadPoolExecutor(max_workers=max(1, threads), thread_name_prefix="emit") as pool:
            futs = [pool.submit(emit_one, d) for d in targets]
            for fut in as_completed(futs):
                date, good, msg = fut.result()
                if good:
                    ok.append(date)
                else:
                    log("  [publish] %s 出包失败：%s" % (date, msg))

    if ok:
        res = _run([sys.executable, mani_py, "--archive-root", archive_root])
        if res.returncode == 0:
            log("  [publish] 已重出 %s，并重建 days.js" % ", ".join(sorted(ok)))
        else:
            tail = (res.stderr or res.stdout or "").strip().splitlines()
            log("  [publish] days.js 重建失败：%s" % (tail[-1] if tail else "无输出"))
    return ok

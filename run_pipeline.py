# -*- coding: utf-8 -*-
"""统一采集流水线：env 采集 → 容量快照 → 机型台账 → 重出页面，一条命令串完。

增量采集和补采走同一个入口，每个阶段统一 5 线程：

    python run_pipeline.py --slot                                      # 定时增量：按游标采到当前整点
    python run_pipeline.py --backfill --start 2026-12-05T00:00 --end 2026-12-11T11:00
    python run_pipeline.py --date 2026-12-11                           # 单日（按 6 小时窗口切分）

阶段说明
--------
1. env 采集：collect_day.py，集群之间共用 5 线程池，窗口默认 6 小时、间隔 5 秒；
2. 容量快照：lib/capacity_fetch.py，6 小时分片、5 线程并发，按天合并去重；
3. 机型台账：lib/npu_models_fetch.py，按天 5 线程并发抓 openLibing（需 Chrome 已登录）；
   历史日期已有台账时跳过，当天每次刷新，--force-models 可强制全量重抓；
4. 重出页面：lib/publish.py，5 个 emit 子进程并发，最后统一重建 days.js。
"""
import argparse
import datetime as dt
import os
import re
import subprocess
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(BASE, "lib"))
import capacity_fetch  # noqa: E402
import npu_models_fetch  # noqa: E402
import paths  # noqa: E402
import publish  # noqa: E402

CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc
DAYS_RE = re.compile(r"已更新的天级归档：(.+)$")


def log(msg):
    print(msg, flush=True)


def run_collect(args):
    """阶段 1：拉起 collect_day.py 采集 env 记录，返回受影响的日期列表。"""
    cmd = [sys.executable, os.path.join(BASE, "collect_day.py"),
           "--threads", str(args.threads), "--gap", str(args.gap), "--no-publish"]
    if args.mode == "slot":
        cmd.append("--slot")
    elif args.mode == "date":
        cmd += ["--date", args.date, "--day-chunk-minutes", str(args.chunk_minutes)]
    else:
        cmd += ["--backfill", "--day-chunk-minutes", str(args.chunk_minutes)]
        if args.start:
            cmd += ["--start", args.start]
        if args.end:
            cmd += ["--end", args.end]

    log("[阶段1/4] env 采集（%d 线程，窗口 %d 分钟）" % (args.threads, args.chunk_minutes))
    days = []
    proc = subprocess.Popen(cmd, cwd=BASE, stdout=subprocess.PIPE,
                            stderr=subprocess.STDOUT, text=True,
                            encoding="utf-8", errors="replace", bufsize=1)
    for line in proc.stdout:
        sys.stdout.write(line)
        sys.stdout.flush()
        m = DAYS_RE.search(line.strip())
        if m:
            days = [x.strip() for x in m.group(1).split(",") if x.strip()]
    proc.wait()
    if proc.returncode != 0:
        raise SystemExit("采集阶段失败（exit %d）" % proc.returncode)
    return days


def stage_capacity(days, args):
    """阶段 2：按天补容量快照（5 分钟帧），历史日期整天、当天裁到当前时刻。"""
    if args.skip_capacity:
        log("[阶段2/4] 容量快照：--skip-capacity，跳过")
        return
    if not days:
        log("[阶段2/4] 容量快照：本次没有新增日期，跳过")
        return
    now = dt.datetime.now(CST)
    # 补采指定了 --end（如 14:30）时容量也裁到该时刻，避免出现 env 没采到的尾部帧
    cap_limit = capacity_fetch.parse_cst(args.end).astimezone(CST) if args.end else now
    log("[阶段2/4] 容量快照 %s（%d 线程）" % (", ".join(days), args.threads))
    for day in days:
        d0 = dt.datetime.fromisoformat(day).replace(tzinfo=CST)
        d1 = d0 + dt.timedelta(days=1)
        end = min(d1, now, cap_limit)
        if end <= d0:
            continue
        capacity_fetch.backfill(d0.astimezone(UTC), end.astimezone(UTC),
                                chunk_minutes=args.chunk_minutes,
                                threads=args.threads, gap=args.gap,
                                raw_dir=paths.RAW_DIR, log=log)


def stage_models(days, args):
    """阶段 3：补机型台账。历史日期已有文件就跳过，当天总是刷新。"""
    if args.skip_models:
        log("[阶段3/4] 机型台账：--skip-models，跳过")
        return
    if not days:
        log("[阶段3/4] 机型台账：本次没有新增日期，跳过")
        return
    today = dt.datetime.now(CST).date().isoformat()
    targets = []
    for day in days:
        path = os.path.join(npu_models_fetch.OUT_DIR, day + ".json")
        if args.force_models or day == today or not os.path.isfile(path):
            targets.append(day)
    if not targets:
        log("[阶段3/4] 机型台账：%s 均已存在，跳过（--force-models 可强制重抓）" % ", ".join(days))
        return
    log("[阶段3/4] 机型台账 %s（%d 线程）" % (", ".join(targets), args.threads))
    ok = npu_models_fetch.fetch_days(targets, threads=args.threads,
                                     force=True, log=log)
    missing = [d for d in targets if d not in ok]
    if missing:
        log("!! 机型台账缺失：%s（多为 openLibing 登录过期，重新登录后重跑本流程即可）"
            % ", ".join(missing))


def stage_publish(days, args):
    if args.skip_publish:
        log("[阶段4/4] 重出页面：--skip-publish，跳过")
        return []
    if not days:
        log("[阶段4/4] 重出页面：本次没有新增日期，跳过")
        return []
    log("[阶段4/4] 重出页面 %s（%d 线程）" % (", ".join(days), args.threads))
    return publish.publish_dates(days, raw_dir=paths.RAW_DIR, log=log,
                                 threads=args.threads)


def main():
    ap = argparse.ArgumentParser(description="统一采集流水线（采集/补采一体，每阶段 5 线程）")
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument("--slot", action="store_true", help="增量：按游标采到当前整点")
    mode.add_argument("--backfill", action="store_true", help="补采：配合 --start/--end")
    mode.add_argument("--date", default=None, help="单日：YYYY-MM-DD（北京时间）")
    ap.add_argument("--start", default=None, help="补采起点（北京时间 YYYY-MM-DDTHH:MM）")
    ap.add_argument("--end", default=None, help="补采终点（北京时间 YYYY-MM-DDTHH:MM，不含）")
    ap.add_argument("--threads", type=int, default=5, help="各阶段并发线程数，默认 5")
    ap.add_argument("--gap", type=float, default=5.0, help="请求/分片间隔秒数，默认 5")
    ap.add_argument("--chunk-minutes", type=int, default=360, help="采集窗口宽度，默认 360（6 小时）")
    ap.add_argument("--force-models", action="store_true", help="强制重抓所有日期的机型台账")
    ap.add_argument("--skip-capacity", action="store_true", help="跳过容量快照阶段")
    ap.add_argument("--skip-models", action="store_true", help="跳过机型台账阶段")
    ap.add_argument("--skip-publish", action="store_true", help="跳过重出页面阶段")
    args = ap.parse_args()

    if args.date:
        args.mode = "date"
    elif args.backfill:
        args.mode = "backfill"
        if args.start and args.end and args.end <= args.start:
            raise SystemExit("--end 必须晚于 --start")
    else:
        args.mode = "slot"

    log("===== 统一采集流程开始（%s，%d 线程）=====" % (
        {"slot": "增量", "backfill": "补采", "date": "单日"}[args.mode], args.threads))
    days = run_collect(args)
    if days:
        log("本次涉及日期：%s" % ", ".join(days))
    else:
        log("本次没有新增/更新的日期，后续阶段跳过")
        return 0

    stage_capacity(days, args)
    stage_models(days, args)
    ok = stage_publish(days, args)
    log("===== 流程结束：采集 %d 天，重出 %d 天 =====" % (len(days), len(ok)))
    return 0


if __name__ == "__main__":
    sys.exit(main())

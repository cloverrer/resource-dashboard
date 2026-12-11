# -*- coding: utf-8 -*-
"""容量快照补采（线程池版）：按时间分片并发拉取，按天合并进 out/raw/<date>/_capacity.json。

口径
----
capacity 接口必须带 start_time/end_time 才返回历史多帧（不带只给当前一帧）。
默认按 6 小时分片，分片之间用线程池并发（默认 5），合并按 (cluster, snapshot_time)
去重，重复补采幂等。
"""
import datetime as dt
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import requests  # noqa: E402
import urllib3  # noqa: E402
import daily  # noqa: E402
import paths  # noqa: E402

urllib3.disable_warnings()

BASE = "https://pod-history-api.test.osinfra.cn"
CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc


def parse_cst(txt):
    raw = txt.strip().replace(" ", "T")
    d = dt.datetime.fromisoformat(raw)
    if d.tzinfo is None:
        d = d.replace(tzinfo=CST)
    return d.astimezone(UTC)


def _fmt(ts):
    return ts.astimezone(CST).strftime("%m-%d %H:%M")


def fetch(start, end, retries=3):
    params = {
        "start_time": start.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "end_time": end.strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
    last = None
    for i in range(retries):
        try:
            resp = requests.get(BASE + "/api/v1/clusters/capacity", params=params,
                                timeout=300, verify=False)
            resp.raise_for_status()
            return resp.json().get("snapshots") or []
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(5)
    raise last


def _merge(snaps, raw_dir, lock, log):
    by_day = {}
    for snap in snaps:
        stamp = (snap.get("snapshot_time") or "").strip()
        if not stamp:
            continue
        t = dt.datetime.fromisoformat(stamp)
        if t.tzinfo is None:
            t = t.replace(tzinfo=UTC)
        by_day.setdefault(t.astimezone(CST).date().isoformat(), []).append(snap)
    with lock:
        for day_str, rows in sorted(by_day.items()):
            path = os.path.join(raw_dir, day_str, "_capacity.json")
            n, _ = daily.merge_capacity(path, {"snapshots": rows})
            log("  [容量] %s ← %d 帧（累计 %d 帧）" % (day_str, len(rows), n))


def backfill(start, end, chunk_minutes=360, threads=5, gap=0.0, raw_dir=None, log=print):
    """start/end 为 UTC datetime；返回合计拉到的帧数。"""
    raw_dir = os.path.abspath(raw_dir or paths.RAW_DIR)
    if end <= start:
        log("[容量] 时间范围为空，跳过")
        return 0
    step = dt.timedelta(minutes=chunk_minutes)
    chunks = []
    cur = start
    while cur < end:
        nxt = min(cur + step, end)
        chunks.append((cur, nxt))
        cur = nxt

    lock = threading.Lock()
    total = 0
    with ThreadPoolExecutor(max_workers=max(1, threads), thread_name_prefix="cap") as pool:
        futs = {}
        for s, e in chunks:
            futs[pool.submit(fetch, s, e)] = (s, e)
            if gap:
                time.sleep(gap)
        for fut in as_completed(futs):
            s, e = futs[fut]
            try:
                snaps = fut.result()
            except Exception as exc:  # noqa: BLE001
                log("  [容量] %s~%s 失败：%s" % (_fmt(s), _fmt(e), str(exc)[:120]))
                continue
            total += len(snaps)
            _merge(snaps, raw_dir, lock, log)
    log("[容量] 补采完成：合计 %d 帧（%d 个分片 / %d 线程）" % (total, len(chunks), threads))
    return total

# -*- coding: utf-8 -*-
"""排队任务采集器（GitCode / GitHub），每 5 分钟一帧，时间轴与 capacity 对齐。

为什么这样设计
--------------
- 页面「各类NPU机型实时使用率」用的是容量接口的 5 分钟快照，帧时间戳是
  UTC 整 5 分钟（`YYYY-MM-DDTHH:MM:00+00:00`）。本采集器把每次采样**钉在同一个
  5 分钟槽**上（snapshot_time = 当前时刻向下取整到 5 分钟），这样排队记录能和
  容量帧按 snapshot_time 直接对齐。
- 只采「当前正在排队」的任务：GitCode 用 job.status == QUEUED；GitHub 用
  run.status == queued（外加 in_progress run 下 status == queued 的 job）。
- 输出 out/raw/<date>/_queue.json，按 (snapshot_time, platform, repo, kind, ref)
  去重累加，同一槽重复采是幂等的。

平台范围取自 config/queue_scope.json（由 tools/build_queue_scope.py 生成），
只采 gitcode / github；codearts 暂未适配（跳过）。

用法
----
  python collect_queue.py --dry-run                 # 只打印槽时间与范围，不请求网络
  python collect_queue.py                            # 采全部 gitcode+github 仓
  python collect_queue.py --repo Ascend/pytorch      # 只采一个仓（冒烟）
  python collect_queue.py --community MindSpeed      # 只采一个社区
"""
import argparse
import datetime as dt
import json
import os
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import paths  # noqa: E402
import requests  # noqa: E402
import urllib3  # noqa: E402

urllib3.disable_warnings()

CST = dt.timezone(dt.timedelta(hours=8))
UTC = dt.timezone.utc
STEP_MIN = 5               # 槽宽：与容量快照一致
MAX_PAGES = 3              # 每个列表接口最多翻几页（每页 100）
STALE_SECONDS = 21600      # 等待超过 6h 标记 stale（GitHub 会残留数月的 queued run）
GC_BASE = "https://api.atomgit.com/api/v8"
GH_BASE = "https://api.github.com"
GH_VER = "2026-03-10"
UA = "Mozilla/5.0 (queue-collector; resource-dashboard)"

GC_TOKEN = None
GH_TOKEN = None
_tls = threading.local()


def _sess():
    s = getattr(_tls, "s", None)
    if s is None:
        s = requests.Session()
        s.verify = False
        _tls.s = s
    return s


def _http(url, headers, tries=4):
    """GET 返回 (code, json|None, text)。429/5xx 退避重试。"""
    last = ""
    for i in range(tries):
        try:
            r = _sess().get(url, headers=headers, timeout=30)
        except Exception as exc:  # noqa: BLE001
            last = str(exc)[:150]
            time.sleep(2.0)
            continue
        if r.status_code == 200:
            try:
                return 200, r.json(), ""
            except ValueError:
                return 200, None, r.text[:200]
        if r.status_code in (429, 500, 502, 503, 504):
            ra = r.headers.get("Retry-After")
            wait = float(ra) if (ra and ra.isdigit()) else min(20.0, 4.0 * (i + 1))
            last = "HTTP %d" % r.status_code
            time.sleep(wait)
            continue
        return r.status_code, None, r.text[:200]
    return None, None, last


def gc_get(path):
    h = {"User-Agent": UA, "Accept": "application/json"}
    if GC_TOKEN:
        h["Authorization"] = "Bearer " + GC_TOKEN
    return _http(GC_BASE + path, h)


def gh_get(path):
    h = {"User-Agent": UA, "Accept": "application/vnd.github+json",
         "X-GitHub-Api-Version": GH_VER}
    if GH_TOKEN:
        h["Authorization"] = "Bearer " + GH_TOKEN
    return _http(GH_BASE + path, h)


def gh_runs(repo, status, gap):
    """翻页取某状态下的 run 列表。"""
    out, page = [], 1
    while page <= MAX_PAGES:
        code, data, err = gh_get("/repos/%s/actions/runs?status=%s&per_page=100&page=%d"
                                 % (repo, status, page))
        time.sleep(gap)
        if code != 200:
            print("    [gh] %s runs(%s,p%d) HTTP %s %s" % (repo, status, page, code, err), flush=True)
            break
        rows = pick_list(data, ("workflow_runs",))
        out += rows
        if len(rows) < 100:
            break
        page += 1
    return out


def pick_list(data, prefer):
    for n in prefer:
        if isinstance(data.get(n), list):
            return data[n]
    for v in data.values():
        if isinstance(v, list):
            return v
    return []


def parse_iso(txt):
    if not txt:
        return None
    t = str(txt).strip().replace("Z", "+00:00")
    try:
        d = dt.datetime.fromisoformat(t)
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=UTC)


def cst_str(ms):
    if not ms:
        return None
    return dt.datetime.fromtimestamp(ms / 1000.0, CST).strftime("%Y/%m/%d %H:%M:%S")


# ---------------------------------------------------------------- GitCode
def collect_gitcode(repo, community, now_ms, gap):
    """返回该仓当前排队的记录列表（job 级 status==QUEUED）。"""
    out = []
    runs, seen = [], set()
    for st in ("RUNNING", "INIT"):
        page = 1
        while page <= MAX_PAGES:
            code, data, err = gc_get("/repos/%s/actions/runs?status=%s&per_page=100&page=%d"
                                     % (repo, st, page))
            time.sleep(gap)
            if code != 200:
                print("    [gc] %s runs(%s,p%d) HTTP %s %s" % (repo, st, page, code, err), flush=True)
                break
            rows = pick_list(data, ("workflow_runs", "runs", "content"))
            for r in rows:
                rid = r.get("workflow_run_id") or r.get("id")
                if rid and rid not in seen:
                    seen.add(rid)
                    runs.append(r)
            if len(rows) < 100:
                break
            page += 1
    for r in runs:
        rid = r.get("workflow_run_id") or r.get("id")
        code, data, err = gc_get("/repos/%s/actions/runs/%s/jobs" % (repo, rid))
        time.sleep(gap)
        if code != 200:
            print("    [gc] %s run %s jobs HTTP %s %s" % (repo, rid, code, err), flush=True)
            continue
        for j in pick_list(data, ("jobs", "workflow_jobs", "content")):
            if (j.get("status") or "").upper() != "QUEUED":
                continue
            ms = j.get("apply_time")
            out.append({
                "platform": "gitcode", "community": community, "repo": repo,
                "kind": "job", "run_id": rid, "run_name": r.get("workflow_name"),
                "job_id": j.get("id") or j.get("job_id"), "job_name": j.get("name"),
                "status": "queued", "enqueue_ms": ms, "enqueue_time": cst_str(ms),
                "waited_seconds": int((now_ms - ms) / 1000.0) if ms else None,
                "trigger": j.get("trigger_type") or r.get("event"),
                "actor": j.get("creator_name") or j.get("actor_name"),
            })
    return out


# ---------------------------------------------------------------- GitHub
def collect_github(repo, community, now_ms, gap):
    out = []

    def add_run(r):
        ms = int(parse_iso(r.get("created_at")).timestamp() * 1000) if parse_iso(r.get("created_at")) else None
        out.append({
            "platform": "github", "community": community, "repo": repo,
            "kind": "run", "run_id": r.get("id"), "run_name": r.get("name"),
            "job_id": None, "job_name": None, "status": r.get("status"),
            "enqueue_ms": ms, "enqueue_time": cst_str(ms),
            "waited_seconds": int((now_ms - ms) / 1000.0) if ms else None,
            "trigger": r.get("event"), "actor": (r.get("actor") or {}).get("login"),
        })

    for r in gh_runs(repo, "queued", gap):
        add_run(r)

    for r in gh_runs(repo, "in_progress", gap):
        rid = r.get("id")
        code, data2, err = gh_get("/repos/%s/actions/runs/%s/jobs?filter=latest&per_page=100" % (repo, rid))
        time.sleep(gap)
        if code != 200:
            print("    [gh] %s run %s jobs HTTP %s %s" % (repo, rid, code, err), flush=True)
            continue
        for j in pick_list(data2, ("jobs",)):
            if (j.get("status") or "").lower() != "queued":
                continue
            ms = int(parse_iso(j.get("created_at")).timestamp() * 1000) if parse_iso(j.get("created_at")) else None
            out.append({
                "platform": "github", "community": community, "repo": repo,
                "kind": "job", "run_id": rid, "run_name": r.get("name"),
                "job_id": j.get("id"), "job_name": j.get("name"), "status": "queued",
                "enqueue_ms": ms, "enqueue_time": cst_str(ms),
                "waited_seconds": int((now_ms - ms) / 1000.0) if ms else None,
                "trigger": j.get("name"), "actor": None,
            })
    return out


# ---------------------------------------------------------------- 落盘
def merge_queue(path, records, slot_iso, stale_after=STALE_SECONDS):
    """按 (snapshot_time, platform, repo, kind, ref) 去重累加。"""
    old = {}
    if os.path.exists(path):
        try:
            old = json.load(open(path, encoding="utf-8")) or {}
        except (ValueError, OSError):
            old = {}
    frames = {}
    for rec in list(old.get("snapshots") or []):
        ref = rec.get("job_id") or rec.get("run_id")
        frames[(rec.get("snapshot_time"), rec.get("platform"), rec.get("repo"),
                rec.get("kind"), ref)] = rec
    for rec in records:
        rec = dict(rec)
        rec["snapshot_time"] = slot_iso
        w = rec.get("waited_seconds")
        rec["stale"] = bool(w is not None and w > stale_after)
        ref = rec.get("job_id") or rec.get("run_id")
        frames[(slot_iso, rec["platform"], rec["repo"], rec["kind"], ref)] = rec
    snaps = [frames[k] for k in sorted(frames, key=lambda k: (str(k[0]), str(k[1]),
                                                              str(k[2]), str(k[3]), str(k[4])))]
    doc = {"schema": "queue-snapshot/1", "count": len(snaps), "snapshots": snaps,
           "merged_at": dt.datetime.now(CST).isoformat(timespec="seconds")}
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fp:
        json.dump(doc, fp, ensure_ascii=False, indent=2)
        fp.write("\n")
    return len(snaps)


def current_slot(now):
    n = now.replace(second=0, microsecond=0)
    return n - dt.timedelta(minutes=n.minute % STEP_MIN)


def load_scope(scope_path, platforms):
    doc = json.load(open(scope_path, encoding="utf-8"))
    plats = doc.get("platforms") or {}
    out = []
    for p in platforms:
        for e in plats.get(p) or []:
            out.append((p, e["repo"], e.get("community")))
    return out


def read_gh_token(root):
    """从某目录下的 config.local.json / config.json 读 github.token，返回 (token, 来源)。"""
    for name in ("config.local.json", "config.json"):
        p = os.path.join(root, name)
        if not os.path.exists(p):
            continue
        try:
            doc = json.load(open(p, encoding="utf-8"))
        except (ValueError, OSError):
            continue
        tok = (doc.get("github") or {}).get("token")
        if tok:
            return tok, os.path.join(os.path.basename(os.path.normpath(root)), name)
    return None, None


def main():
    global GC_TOKEN, GH_TOKEN
    ap = argparse.ArgumentParser()
    ap.add_argument("--scope", default=os.path.join(paths.CONFIG_DIR, "queue_scope.json"))
    ap.add_argument("--platforms", default="gitcode,github")
    ap.add_argument("--community", default=None, help="仅采该社区（可逗号分隔）")
    ap.add_argument("--repo", default=None, help="仅采该仓，如 Ascend/pytorch（可逗号分隔）")
    ap.add_argument("--limit", type=int, default=0, help="最多采前 N 个仓（0=不限）")
    ap.add_argument("--threads", type=int, default=5)
    ap.add_argument("--gap", type=float, default=0.3, help="每次请求后的间隔秒")
    ap.add_argument("--stale-after-seconds", type=int, default=STALE_SECONDS,
                    help="等待超过该秒数标记 stale（默认 %d）" % STALE_SECONDS)
    ap.add_argument("--slot", default=None, help="指定槽时间(北京时间 YYYY-MM-DDTHH:MM)，默认取当前 5 分钟槽")
    ap.add_argument("--raw-dir", default=paths.RAW_DIR)
    ap.add_argument("--pr-root", default=os.path.join(os.path.dirname(paths.ROOT), "openlibing-pr-rca"),
                    help="GitHub token 兜底来源（读其 config.local.json）")
    ap.add_argument("--dry-run", action="store_true", help="只打印范围与槽，不请求网络")
    args = ap.parse_args()

    GC_TOKEN = os.environ.get("GC_TOKEN") or None
    gh_src = None
    GH_TOKEN = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or None
    if GH_TOKEN:
        gh_src = "环境变量"
    else:
        GH_TOKEN, gh_src = read_gh_token(paths.ROOT)          # 本机备份优先
        if not GH_TOKEN:
            GH_TOKEN, gh_src = read_gh_token(args.pr_root)    # pr 项目兜底

    now = dt.datetime.now(CST)
    slot = parse_iso(args.slot) if args.slot else current_slot(now)
    if slot and slot.tzinfo is None:
        slot = slot.replace(tzinfo=CST)
    slot_iso = slot.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:00+00:00")
    day = slot.astimezone(CST).date().isoformat()
    now_ms = int(now.timestamp() * 1000)

    scope = load_scope(args.scope, [p.strip() for p in args.platforms.split(",") if p.strip()])
    if args.community:
        want = {c.strip() for c in args.community.split(",")}
        scope = [t for t in scope if t[2] in want]
    if args.repo:
        want = {r.strip() for r in args.repo.split(",")}
        scope = [t for t in scope if t[1] in want]
    if args.limit:
        scope = scope[:args.limit]

    print("槽时间: %s CST = %s" % (slot.strftime("%Y/%m/%d %H:%M:%S"), slot_iso))
    print("落盘:   %s" % os.path.join(args.raw_dir, day, "_queue.json"))
    print("平台:   %s  鉴权: GitCode=%s GitHub=%s" % (
        args.platforms, "带" if GC_TOKEN else "匿名",
        ("带(%s)" % gh_src) if GH_TOKEN else "匿名"))
    print("范围:   %d 个仓" % len(scope))
    for p, repo, comm in scope:
        print("   [%s] %s (%s)" % (p, repo, comm))
    if args.dry_run:
        return 0

    if not scope:
        print("范围为空，退出")
        return 1

    records, failed = [], []
    lock = threading.Lock()

    def work(item):
        p, repo, comm = item
        fn = collect_gitcode if p == "gitcode" else collect_github
        try:
            got = fn(repo, comm, now_ms, args.gap)
            if got:
                with lock:
                    records.extend(got)
                print("  [%s] %s → %d 条排队" % (p, repo, len(got)), flush=True)
        except Exception as exc:  # noqa: BLE001
            with lock:
                failed.append((p, repo, str(exc)[:120]))
            print("  [%s] %s 失败: %s" % (p, repo, str(exc)[:120]), flush=True)

    with ThreadPoolExecutor(max_workers=args.threads) as pool:
        list(pool.map(work, scope))

    path = os.path.join(args.raw_dir, day, "_queue.json")
    total = merge_queue(path, records, slot_iso, args.stale_after_seconds)
    n_stale = sum(1 for r in records if r.get("waited_seconds") is not None
                  and r["waited_seconds"] > args.stale_after_seconds)
    print("\n本次采到 %d 条排队记录（其中疑似残留 %d 条），合并后 %s 共 %d 条；失败仓 %d 个" % (
        len(records), n_stale, path, total, len(failed)))
    for p, repo, err in failed:
        print("   失败 [%s] %s: %s" % (p, repo, err))
    return 0


if __name__ == "__main__":
    sys.exit(main())

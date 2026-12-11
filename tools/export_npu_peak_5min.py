# -*- coding: utf-8 -*-
"""按天 × NPU 类型导出「整体 / 单一产品」峰值时段（5 分钟粒度）。

与 export_npu_peak.py 口径一致，唯一区别：时段分辨率从「小时」细化到「5 分钟」。
归档里的社区维度只有小时桶，所以这里回到 out/raw/<date>/ 的 env 原始记录，
按 5 分钟桶重算每个社区、每个机型型号的占用卡数（复用 emit_archive_js 的取数逻辑）。

- 不分资源池：同一天同一型号在所有集群合并；分母 = 该型号全部集群在册卡数之和。
- 整体峰值时段：全部产品合计占用 ÷ 该卡总数 ≥ 70% 的连续 5 分钟段。
- 单一产品峰值时段：任一产品占用 ÷ 该卡总数 ≥ 50% 的连续 5 分钟段，标注主导产品。
- 只列出存在「单一产品峰值时段」的行。
- 「超过」一律取 ≥。

输出：out/export/NPU峰值时段_整体70_单一产品50_YYYYMMDD-YYYYMMDD.xlsx（覆盖同名文件）
"""
import os
import sys
from collections import defaultdict
from datetime import datetime, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "lib"))

import emit_archive_js as E  # noqa: E402
from openpyxl import Workbook  # noqa: E402
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side  # noqa: E402
from openpyxl.utils import get_column_letter  # noqa: E402

DATES = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
TH_OVERALL = 0.70
TH_SINGLE = 0.50
NB = E.BUCKETS_5MIN          # 288
STEP = E.STEP_5MIN           # 300 秒

ZEBRA_A = "FFFFFF"
ZEBRA_B = "F7F9FC"
HEAD_BG = "1F4E79"
HEAD_FG = "FFFFFF"
BORDER = "D9DEE7"
FONT = "Microsoft YaHei"


def fmt_time(i):
    mm = i * 5
    return "%02d:%02d" % (mm // 60, mm % 60)


def merge_true(flags):
    segs = []
    i, n = 0, len(flags)
    while i < n:
        if not flags[i]:
            i += 1
            continue
        j = i
        while j < n and flags[j]:
            j += 1
        segs.append((i, j))
        i = j
    return segs


def merge_envs(rawdir, d0, d1):
    """跨集群读 raw env，按 env_id 合并（字段取更完整的一份）。"""
    envs = {}
    for fpath in E.rawio.raw_files(rawdir):
        for env in E.rawio.load_rows(fpath):
            if (env.get("cluster") or "").strip() in E.EXCLUDE_CLUSTERS:
                continue
            c = E.env_cards(env)
            if c <= 0:
                continue
            if not (env.get("node_ip") or "").strip():
                continue
            eid = env.get("env_id") or ("%s|%s" % (env.get("name"), env.get("cluster")))
            created = E.parse_ts(env.get("created_at"))
            expires = E.parse_ts(env.get("expires_at"))
            cm = env.get("extend_env_comments") or {}
            rec = envs.get(eid)
            if rec is None:
                envs[eid] = dict(created=created, expires=expires, cards=c, comments=cm,
                                 node_ip=(env.get("node_ip") or "").strip())
            else:
                if not rec["node_ip"]:
                    rec["node_ip"] = (env.get("node_ip") or "").strip()
                if created and (rec["created"] is None or created < rec["created"]):
                    rec["created"] = created
                if expires and (rec["expires"] is None or expires > rec["expires"]):
                    rec["expires"] = expires
                if c > rec["cards"]:
                    rec["cards"] = c
                if not rec["comments"] and cm:
                    rec["comments"] = cm
    return envs


def collect():
    now = datetime.now(E.UTC)
    rows = []
    for date in DATES:
        y, m, dd = (int(x) for x in date.split("-"))
        day0 = datetime(y, m, dd, tzinfo=E.CST)
        d0 = day0.astimezone(E.UTC)
        d1 = (day0 + timedelta(days=1)).astimezone(E.UTC)
        rawdir = os.path.join(ROOT, "out", "raw", date)
        pairs = [(date, rawdir, d0, d1)]
        ip2type, type_cards = E.load_node_types(pairs, day0)
        cut = min(now, d1)

        envs = merge_envs(rawdir, d0, d1)
        model_org = defaultdict(lambda: defaultdict(lambda: [0.0] * NB))   # 型号 -> 社区 -> [288]
        model_tot = defaultdict(lambda: [0.0] * NB)                        # 型号 -> [288]

        for rec in envs.values():
            if rec["created"] is None:
                continue
            a = max(rec["created"], d0)
            b = min(rec["expires"] or cut, d1)
            if b <= a:
                continue
            model = ip2type.get(rec["node_ip"]) or E.UNKNOWN_TYPE
            org, _src, _repo = E.resolve_org(rec["comments"])
            cards = rec["cards"]
            i0 = int((a - d0).total_seconds() // STEP)
            i1 = int(((b - d0).total_seconds() - 1e-6) // STEP)
            if i0 < 0:
                i0 = 0
            if i1 > NB - 1:
                i1 = NB - 1
            if i1 < i0:
                continue
            for i in range(i0, i1 + 1):
                bs = d0 + timedelta(seconds=i * STEP)
                be = bs + timedelta(seconds=STEP)
                ov = (min(b, be) - max(a, bs)).total_seconds()
                if ov <= 0:
                    continue
                v = cards * ov / STEP
                model_org[model][org][i] += v
                model_tot[model][i] += v

        for model, cards in type_cards.items():
            if cards <= 0:
                continue
            overall = [model_tot[model][i] / cards for i in range(NB)]
            ov_segs = merge_true([r >= TH_OVERALL for r in overall])

            best_org = [""] * NB
            best_ratio = [0.0] * NB
            for org, arr in model_org[model].items():
                for i in range(NB):
                    r = arr[i] / cards
                    if r > best_ratio[i]:
                        best_ratio[i] = r
                        best_org[i] = org
            sg_segs = merge_true([best_ratio[i] >= TH_SINGLE for i in range(NB)])
            if not sg_segs:
                continue

            ov_txt = []
            for a, b in ov_segs:
                pk = max(overall[a:b])
                ov_txt.append("%s~%s(%d%%)" % (fmt_time(a), fmt_time(b), round(pk * 100)))

            sg_txt = []
            for a, b in sg_segs:
                dom, dom_r = "", 0.0
                for i in range(a, b):
                    if best_ratio[i] > dom_r:
                        dom_r = best_ratio[i]
                        dom = best_org[i]
                sg_txt.append("%s~%s %s(%d%%)" % (fmt_time(a), fmt_time(b), dom,
                                                  round(dom_r * 100)))

            rows.append({"date": date, "model": model, "cards": cards,
                         "overall": ov_txt, "single": sg_txt})
    return rows


def cell_lines(segs, width):
    """估算一段多行文本在给定列宽下占用的显示行数（CJK 按 2 列宽计）。"""
    if not segs:
        return 1
    lines = 0
    for s in segs:
        w = sum(2 if ord(ch) > 0x2E7F else 1 for ch in s)
        lines += max(1, (w + width - 2) // (width - 1))
    return max(1, lines)


def build(rows, out_path):
    wb = Workbook()
    thin = Side(style="thin", color=BORDER)
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    head_font = Font(name=FONT, size=10, bold=True, color=HEAD_FG)
    head_fill = PatternFill("solid", fgColor=HEAD_BG)
    head_align = Alignment(horizontal="center", vertical="center", wrap_text=True)
    center = Alignment(horizontal="center", vertical="center", wrap_text=True)
    left = Alignment(horizontal="left", vertical="center", wrap_text=True)

    ws = wb.active
    ws.title = "峰值时段"
    headers = ["日期(按天)", "NPU类型",
               "整体峰值时间段（超过该卡总数的70%）",
               "单一产品峰值时间段（超过该卡总数的50%）"]
    widths = [14, 18, 46, 56]
    ws.append(headers)
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
        cell = ws.cell(row=1, column=i)
        cell.font = head_font
        cell.fill = head_fill
        cell.alignment = head_align
        cell.border = border
    ws.row_dimensions[1].height = 34
    ws.freeze_panes = "A2"

    ri = 2
    for r in sorted(rows, key=lambda r: (r["date"], r["model"])):
        vals = [r["date"], r["model"],
                "\n".join(r["overall"]) or "—",
                "\n".join(r["single"]) or "—"]
        ws.append(vals)
        lines = max(cell_lines(r["overall"], widths[2]), cell_lines(r["single"], widths[3]))
        ws.row_dimensions[ri].height = lines * 15 + 6
        fill = PatternFill("solid", fgColor=(ZEBRA_B if ri % 2 == 0 else ZEBRA_A))
        for ci in range(1, 5):
            cell = ws.cell(row=ri, column=ci)
            cell.border = border
            cell.fill = fill
            cell.font = Font(name=FONT, size=10)
            cell.alignment = left if ci >= 3 else center
        ri += 1

    ws3 = wb.create_sheet("口径说明")
    ws3.column_dimensions["A"].width = 100
    notes = [
        "按天 × NPU 类型 的峰值时段（不分资源池，5 分钟粒度）",
        "",
        "统计范围：2026-11-30 ~ 2026-12-04",
        "不分资源池：同一天同一 NPU 型号在所有集群的数据合并统计",
        "分母（该卡总数）：该 NPU 型号在所有集群的在册卡数之和（_capacity.json 快照）",
        "整体峰值时间段：该型号全部产品合计占用 ÷ 该卡总数 ≥ 70% 的连续 5 分钟段，括号内为段内峰值",
        "单一产品峰值时间段：任一产品占用 ÷ 该卡总数 ≥ 50% 的连续 5 分钟段，标注段内主导产品",
        "只列出存在「单一产品峰值时间段」的行；没有单一产品达标的日期×型号不统计",
        "「超过」一律取 ≥（大于等于）；逐 5 分钟判定，相邻达标桶合并为一段",
        "时段格式 HH:MM~HH:MM 表示左闭右开（如 09:00~09:30 = 9:00~9:25 六桶连续达标）",
        "分子由 out/raw/<date>/ 的 env 原始记录按 5 分钟桶重算占用卡数（复用 emit_archive_js 取数逻辑）",
        "gy006 集群按既有出包口径整体排除",
    ]
    for i, t in enumerate(notes, 1):
        c = ws3.cell(row=i, column=1, value=t)
        c.font = Font(name=FONT, size=11, bold=(i == 1))
        c.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
    ws3.row_dimensions[1].height = 22

    wb.save(out_path)
    return out_path


def main():
    rows = collect()
    out_dir = os.path.join(ROOT, "out", "export")
    os.makedirs(out_dir, exist_ok=True)
    name = "NPU峰值时段_整体70_单一产品50_%s-%s.xlsx" % (
        DATES[0].replace("-", ""), DATES[-1].replace("-", ""))
    out = os.path.join(out_dir, name)
    build(rows, out)
    print("行数:", len(rows))
    print("输出:", out)
    for r in sorted(rows, key=lambda r: (r["date"], r["model"])):
        print(" ", r["date"], r["model"], "cards=%d" % r["cards"])
        print("      整体:", "; ".join(r["overall"]) or "-")
        print("      单一:", "; ".join(r["single"]) or "-")


if __name__ == "__main__":
    main()

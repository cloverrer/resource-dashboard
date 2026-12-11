# -*- coding: utf-8 -*-
"""按天 × NPU 类型导出「整体 / 单一产品」峰值时段。

口径（2026-12-08 修订）
----------------------
- 不分资源池：把同一天所有集群的同型号卡合并统计（分母 = 该 NPU 型号在所有集群的在册卡数之和）。
- 整体峰值时段：该型号全部产品合计占用卡数 ÷ 该型号总卡数 ≥ 70% 的连续小时段。
- 单一产品峰值时段：任一产品占用卡数 ÷ 该型号总卡数 ≥ 50% 的连续小时段，并标注主导产品。
- 「超过」一律取大于等于（≥70% / ≥50%）。
- 分子取归档里社区维度的 by_hour（小时桶恰好 1 小时，数值等价于该小时平均占用卡数）。

输出：out/export/NPU峰值时段_整体70_单一产品50_YYYYMMDD-YYYYMMDD.xlsx
  Sheet「峰值时段」+ Sheet「口径说明」
"""
import json
import os
import re
import sys
from collections import defaultdict

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATES = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
TH_OVERALL = 0.70
TH_SINGLE = 0.50
HOURS = 24

ZEBRA_A = "FFFFFF"
ZEBRA_B = "F7F9FC"
HEAD_BG = "1F4E79"
HEAD_FG = "FFFFFF"
BORDER = "D9DEE7"
FONT = "Microsoft YaHei"


def load(date):
    f = os.path.join(BASE, "out", "archive", "2026", date[:7], date + ".js")
    txt = open(f, encoding="utf-8").read()
    return json.loads(re.search(r"=\s*(\{.*\});\s*$", txt, re.S).group(1))


def merge_true(flags):
    """把布尔序列里连续为真的下标合并成 [(start, end_exclusive), ...]。"""
    segs = []
    i = 0
    n = len(flags)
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


def fmt_seg(a, b):
    return "%02d:00~%02d:00" % (a, b)


def collect():
    """返回 [(date, model, cards, overall_segs, single_segs)] 明细。"""
    result = []
    for date in DATES:
        d = load(date)
        model_cards = defaultdict(int)
        model_byhour = defaultdict(lambda: [0.0] * HOURS)
        model_org_byhour = defaultdict(lambda: defaultdict(lambda: [0.0] * HOURS))
        for c in d.get("clusters", []):
            for m in c.get("models", []):
                name = m.get("name")
                if not name:
                    continue
                model_cards[name] += m.get("cards") or 0
                mb = m.get("by_hour") or []
                for h in range(HOURS):
                    model_byhour[name][h] += (mb[h] if h < len(mb) else 0) or 0
                for o in m.get("orgs", []):
                    ob = o.get("by_hour") or []
                    for h in range(HOURS):
                        model_org_byhour[name][o.get("name")][h] += (ob[h] if h < len(ob) else 0) or 0

        for name, cards in model_cards.items():
            if cards <= 0:
                continue
            # 整体
            overall = [model_byhour[name][h] / cards for h in range(HOURS)]
            ov_segs = merge_true([r >= TH_OVERALL for r in overall])
            # 单一产品：每小时取占用率最高的产品
            best_org = [""] * HOURS
            best_ratio = [0.0] * HOURS
            for org, arr in model_org_byhour[name].items():
                for h in range(HOURS):
                    r = arr[h] / cards
                    if r > best_ratio[h]:
                        best_ratio[h] = r
                        best_org[h] = org
            sg_segs = merge_true([best_ratio[h] >= TH_SINGLE for h in range(HOURS)])
            # 只统计存在「单一产品峰值时段」的行；没有单一产品达标的日子/型号不列出
            if not sg_segs:
                continue

            ov_pairs = []
            for a, b in ov_segs:
                pk = max(overall[a:b])
                ov_pairs.append((pk, a, "%s(%d%%)" % (fmt_seg(a, b), round(pk * 100))))
            ov_txt = [t for _r, _a, t in sorted(ov_pairs, key=lambda x: (x[0], x[1]))]

            sg_pairs = []
            for a, b in sg_segs:
                dom, dom_r = "", 0.0
                for h in range(a, b):
                    if best_ratio[h] > dom_r:
                        dom_r = best_ratio[h]
                        dom = best_org[h]
                sg_pairs.append((dom_r, a,
                                 "%s %s(%d%%)" % (fmt_seg(a, b), dom, round(dom_r * 100))))
            sg_txt = [t for _r, _a, t in sorted(sg_pairs, key=lambda x: (x[0], x[1]))]

            result.append({
                "date": date,
                "model": name,
                "cards": cards,
                "overall": ov_txt,
                "single": sg_txt,
            })
    return result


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
               "整体峰值时间段（占用 ÷ 该卡总资源 ≥ 70%）",
               "单一产品峰值时间段（占用 ÷ 该卡总资源 ≥ 50%）"]
    widths = [14, 18, 44, 52]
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

    rows_sorted = sorted(rows, key=lambda r: (r["date"], r["model"]))
    ri = 2
    for r in rows_sorted:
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
        "按天 × NPU 类型 的峰值时段（不分资源池）",
        "",
        "统计范围：2026-11-30 ~ 2026-12-04",
        "不分资源池：同一天同一 NPU 型号在所有集群的数据合并统计",
        "分母（该卡总资源）：该 NPU 型号在当前所有集群的在册卡数之和（含未分配的卡），",
        "                  注意是「总资源」而非「已分配卡数」——占用率 = 占用卡数 ÷ 总资源",
        "整体峰值时间段：该型号全部产品合计占用 ÷ 该卡总资源 ≥ 70% 的连续小时段，括号内为段内峰值",
        "单一产品峰值时间段：任一产品占用 ÷ 该卡总资源 ≥ 50% 的连续小时段，标注段内主导产品",
        "只列出存在「单一产品峰值时间段」的行；没有单一产品达标的日期×型号不统计",
        "「超过」一律取 ≥（大于等于）；逐小时判定，相邻达标小时合并为一段",
        "时段格式 HH:00~HH:00 表示左闭右开（如 09:00~11:00 = 9、10 两点连续达标）",
        "分子取社区维度 by_hour；小时桶恰好 1 小时，数值等价于该小时平均占用卡数",
        "gy006 集群按既有出包口径整体排除",
        "数据源：out/archive/2026/ 逐日归档（emit_archive_js.py 生成的物化视图）",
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
    os.makedirs(os.path.join(BASE, "out", "export"), exist_ok=True)
    name = "NPU峰值时段_整体70_单一产品50_%s-%s.xlsx" % (
        DATES[0].replace("-", ""), DATES[-1].replace("-", ""))
    out = os.path.join(BASE, "out", "export", name)
    build(rows, out)
    print("行数:", len(rows))
    print("输出:", out)
    for r in sorted(rows, key=lambda r: (r["date"], r["model"])):
        print(" ", r["date"], r["model"], "cards=%d" % r["cards"],
              "| 整体:", "; ".join(r["overall"]) or "-",
              "| 单一:", "; ".join(r["single"]) or "-")


if __name__ == "__main__":
    main()

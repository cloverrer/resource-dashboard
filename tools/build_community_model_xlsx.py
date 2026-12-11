# -*- coding: utf-8 -*-
"""社区 × NPU机型 卡时占比 -> xlsx（11-30 ~ 12-04）。

口径：
- 总卡时（分母）＝该机型全部卡时 = 在册卡数 × 覆盖小时数（占用 + 空闲），整数；
- 分子＝该社区在该机型上的占用卡时（按任务实际存活时长，含小数）；
- 单元格展示「57.0%（占用卡时/总卡时）」，括号内给出两者具体数值。
"""
import json
import os
import re

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCH = os.path.join(ROOT, "out", "archive")
OUT = os.path.join(ROOT, "out", "社区×机型卡时占比_1130-1204.xlsx")
DAYS = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
HOURS = 24
pat = re.compile(r"""window\.RESOURCE_DAYS\[['"]([\d-]+)['"]]\s*=\s*""")

comm, model_use, model_cards = {}, {}, {}
for d in DAYS:
    p = os.path.join(ARCH, d[:4], d[:7], d + ".js")
    txt = open(p, encoding="utf-8").read()
    obj, _ = json.JSONDecoder().raw_decode(txt, pat.search(txt).end())
    for pool in obj.get("pools") or []:
        mo = pool.get("name")
        model_use[mo] = model_use.get(mo, 0.0) + float(pool.get("card_hours") or 0)
        model_cards[mo] = model_cards.get(mo, 0) + int(pool.get("cards") or 0)
        for sub in pool.get("projects") or []:
            c = sub.get("name")
            comm.setdefault(c, {})
            comm[c][mo] = comm[c].get(mo, 0.0) + float(sub.get("card_hours") or 0)

# 机型总卡时（全部）= 在册卡数 × 24h/天（整数）；占用 = 任务实际吃掉的部分
model_cap = {mo: model_cards[mo] * HOURS for mo in model_cards}
model_idle = {mo: model_cap[mo] - model_use[mo] for mo in model_cap}

# 区间内出现过的机型全部列出（不用页面的图表噪声阈值，保持统计口径完整）
models = sorted(model_cap, key=lambda k: -model_cap[k])
comm_tot = {c: sum(comm[c].values()) for c in comm}
comms = sorted(comm, key=lambda k: -comm_tot[k])
grand_use = sum(model_use.values())
grand_cap = sum(model_cap.values())
NM, NC = len(models), len(comms)
TOTROW = 2 + NC


def f1(v):
    return "{:,.1f}".format(v)


def f0(v):
    return "{:,.0f}".format(v)


FONT = "微软雅黑"
HEAD_FILL = PatternFill("solid", fgColor="1F3864")
HEAD_FONT = Font(name=FONT, bold=True, color="FFFFFF", size=10)
Z1 = PatternFill("solid", fgColor="FFFFFF")
Z2 = PatternFill("solid", fgColor="F7F9FC")
TOT_FILL = PatternFill("solid", fgColor="DCE6F5")
TOT_FONT = Font(name=FONT, bold=True, size=10, color="1F3864")
BASE_FONT = Font(name=FONT, size=10)
NAME_FONT = Font(name=FONT, size=10, bold=True)
CEN = Alignment(horizontal="center", vertical="center", wrap_text=True)
LEFT = Alignment(horizontal="left", vertical="center")
thin = Side(style="thin", color="D9DEE7")
BORD = Border(left=thin, right=thin, top=thin, bottom=thin)

wb = Workbook()
ws = wb.active
ws.title = "社区×机型卡时占比"

ws.cell(1, 1, "社区 \\ 机型")
ws.cell(1, 2, "占用卡时")
ws.cell(1, 3, "占全部总卡时")
for j, mo in enumerate(models):
    ws.cell(1, 4 + j, mo)

for i, cname in enumerate(comms):
    r = 2 + i
    ws.cell(r, 1, cname)
    ws.cell(r, 2, round(comm_tot[cname], 3)).number_format = "#,##0.0"
    ws.cell(r, 3, comm_tot[cname] / grand_cap).number_format = "0.0%"
    for j, mo in enumerate(models):
        v = comm[cname].get(mo, 0.0)
        if v > 0:
            ws.cell(r, 4 + j, "%.1f%%（%s/%s）" % (100.0 * v / model_cap[mo], f1(v), f0(model_cap[mo])))
        else:
            ws.cell(r, 4 + j, "–")

# 页脚：机型总卡时（全部）/ 其中占用 / 其中空闲 / 使用率
foot = [
    ("机型总卡时（全部·占用+空闲）", {mo: model_cap[mo] for mo in models}, "#,##0"),
    ("　其中·占用卡时", {mo: model_use[mo] for mo in models}, "#,##0.0"),
    ("　其中·空闲卡时", {mo: model_idle[mo] for mo in models}, "#,##0.0"),
]
r = TOTROW
ws.cell(r, 1, foot[0][0])
ws.cell(r, 2, round(grand_cap, 3)).number_format = "#,##0"
ws.cell(r, 3, 1.0).number_format = "0.0%"
for j, mo in enumerate(models):
    ws.cell(r, 4 + j, round(model_cap[mo], 3)).number_format = "#,##0"
for k, (label) in enumerate(foot[1:]):
    rr = r + 1 + k
    ws.cell(rr, 1, label[0])
    ws.cell(rr, 2, round(sum(label[1].values()), 3)).number_format = "#,##0.0"
    for j, mo in enumerate(models):
        ws.cell(rr, 4 + j, round(label[1][mo], 3)).number_format = "#,##0.0"
R2 = r + 3
ws.cell(R2, 1, "机型使用率（占用/总卡时）")
for j, mo in enumerate(models):
    ws.cell(R2, 4 + j, model_use[mo] / model_cap[mo]).number_format = "0.0%"

NOTE = ("口径：区间 2026-11-30 ~ 2026-12-04（5 天）；总卡时＝该机型全部卡时（在册卡数 × 24h × 天数，含占用与空闲）；"
        "单元格＝该社区占用卡时 ÷ 该机型总卡时，括号内＝占用卡时/总卡时（卡·小时）；"
        "机型为区间内出现过的全部机型（npu-32 仅 11-30 出现、占用 0.121）；gy006 已剔除。")
ws.cell(R2 + 2, 1, NOTE)
ws.merge_cells(start_row=R2 + 2, start_column=1, end_row=R2 + 2, end_column=4 + NM)
ws.cell(R2 + 2, 1).font = Font(name=FONT, size=9, italic=True, color="64748B")
ws.cell(R2 + 2, 1).alignment = Alignment(horizontal="left", vertical="center")

for c in range(1, 4 + NM):
    cell = ws.cell(1, c)
    cell.font = HEAD_FONT
    cell.fill = HEAD_FILL
    cell.alignment = CEN
for rr in range(2, R2 + 1):
    for c in range(1, 4 + NM):
        cell = ws.cell(rr, c)
        cell.border = BORD
        cell.alignment = LEFT if c == 1 else CEN
        if rr >= TOTROW:
            cell.fill = TOT_FILL
            cell.font = TOT_FONT
        else:
            cell.fill = Z2 if (rr % 2) == 1 else Z1
            cell.font = NAME_FONT if c == 1 else BASE_FONT

ws.column_dimensions["A"].width = 24
ws.column_dimensions["B"].width = 12
ws.column_dimensions["C"].width = 12
for j in range(NM):
    ws.column_dimensions[get_column_letter(4 + j)].width = 24
ws.freeze_panes = "B2"
ws.row_dimensions[1].height = 30

wb.save(OUT)
print("已生成", OUT, os.path.getsize(OUT), "字节")
print("全部总卡时（容量）=", grand_cap, " 占用合计=", round(grand_use, 3))
for mo in models:
    print("  %-16s 总卡时=%8d  占用=%10.3f  使用率=%.1f%%" % (
        mo, model_cap[mo], model_use[mo], 100.0 * model_use[mo] / model_cap[mo]))

# -*- coding: utf-8 -*-
"""生成「社区 × NPU机型 卡时占比」汇报页（11-30 ~ 12-04）。

口径：
- 数据源 = 按日页面包 out/archive/.../<date>.js 的 pools[].projects[]（机型 → 各社区卡时）；
- 单元格 = 该社区在该机型上的卡时 ÷ 该机型 5 天总卡时（列归一，每列合计 100%）；
- gy006 在出包层已剔除，本页同样不含。
"""
import datetime as dt
import json
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(ROOT) if os.path.basename(ROOT) == "tools" else ROOT
ARCH = os.path.join(ROOT, "out", "archive")
DAYS = ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]
OUT = os.path.join(ROOT, "out", "html", "community_model_share.html")

pat = re.compile(r"""window\.RESOURCE_DAYS\[['"]([\d-]+)['"]]\s*=\s*""")

comm, model_tot = {}, {}
for d in DAYS:
    p = os.path.join(ARCH, d[:4], d[:7], d + ".js")
    txt = open(p, encoding="utf-8").read()
    m = pat.search(txt)
    obj, _ = json.JSONDecoder().raw_decode(txt, m.end())
    for pool in obj.get("pools") or []:
        mo = pool.get("name")
        model_tot[mo] = model_tot.get(mo, 0.0) + float(pool.get("card_hours") or 0)
        for sub in pool.get("projects") or []:
            c = sub.get("name")
            comm.setdefault(c, {})
            comm[c][mo] = comm[c].get(mo, 0.0) + float(sub.get("card_hours") or 0)

models = sorted(model_tot, key=lambda k: -model_tot[k])
comms = sorted(comm, key=lambda k: -sum(comm[k].values()))
grand = sum(model_tot.values())
comm_tot = {c: sum(comm[c].values()) for c in comms}


def fmt(v):
    return "{:,.1f}".format(v)


def pct_cell(v, tot, colmax):
    if tot <= 0:
        return "0", "#f7f9fc", "#9aa4b2"
    p = 100.0 * v / tot
    a = 0.06 + 0.94 * (v / colmax if colmax else 0)
    bg = "rgba(37,99,235,%.3f)" % a
    fg = "#ffffff" if a > 0.55 else "#0f172a"
    return "%.1f" % p, bg, fg


colmax = {mo: max(comm[c].get(mo, 0.0) for c in comms) for mo in models}

rows = []
for c in comms:
    tds = []
    for mo in models:
        v = comm[c].get(mo, 0.0)
        p, bg, fg = pct_cell(v, model_tot[mo], colmax[mo])
        if v <= 0:
            tds.append('<td class="z">–</td>')
        else:
            tds.append('<td style="background:%s;color:%s" title="%s 卡时">%s%%</td>'
                       % (bg, fg, fmt(v), p))
    share = 100.0 * comm_tot[c] / grand if grand else 0
    rows.append(
        '<tr><td class="nm">%s</td><td class="tt">%s</td><td class="sh">%.1f%%</td>%s</tr>'
        % (c, fmt(comm_tot[c]), share, "".join(tds)))

head_cells = "".join(
    '<th class="mo"><span>%s</span></th>' % mo for mo in models)

model_sum = "".join(
    '<td class="ms">%s<br><b>%.1f%%</b></td>' % (fmt(model_tot[mo]), 100 * model_tot[mo] / grand)
    for mo in models)

stamp = dt.datetime.now().strftime("%Y/%m/%d %H:%M:%S")
html = """<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>社区 × 资源机型 卡时占比（11-30 ~ 12-04）</title>
<style>
:root{{--bd:#e3e8ef;--ink:#0f172a;--muted:#64748b;--bg:#f5f7fa}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--bg);color:var(--ink);
  font:14px/1.5 "Segoe UI","Microsoft YaHei",system-ui,sans-serif;padding:24px}}
.wrap{{max-width:1500px;margin:0 auto;background:#fff;border:1px solid var(--bd);
  border-radius:14px;box-shadow:0 8px 30px rgba(15,23,42,.06);overflow:hidden}}
.head{{padding:22px 26px 16px;border-bottom:1px solid var(--bd);
  background:linear-gradient(180deg,#fbfcfe,#fff)}}
h1{{margin:0 0 6px;font-size:20px}}
.sub{{color:var(--muted);font-size:13px}}
.kpis{{display:flex;gap:26px;margin-top:14px;flex-wrap:wrap}}
.kpi{{background:#f8fafc;border:1px solid var(--bd);border-radius:10px;padding:8px 16px}}
.kpi b{{display:block;font-size:19px}}
.kpi span{{color:var(--muted);font-size:12px}}
.scroll{{overflow:auto;max-height:74vh}}
table{{border-collapse:separate;border-spacing:0;width:100%;font-size:12.5px}}
th,td{{padding:6px 8px;text-align:center;border-bottom:1px solid #eef2f7;white-space:nowrap}}
thead th{{position:sticky;top:0;z-index:3;background:#f1f5f9;font-weight:600;
  border-bottom:1px solid var(--bd);height:104px;vertical-align:bottom}}
thead th.mo{{padding:0 4px}}
thead th.mo span{{display:inline-block;writing-mode:vertical-rl;transform:rotate(180deg);
  height:96px;font-size:12px;color:#334155}}
td.nm,th.nm{{position:sticky;left:0;z-index:2;background:#fff;text-align:left;
  font-weight:600;border-right:2px solid var(--bd);min-width:150px}}
thead th.nm{{z-index:4;background:#f1f5f9}}
td.tt{{text-align:right;font-variant-numeric:tabular-nums}}
td.sh{{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}}
td.z{{color:#cbd5e1}}
td.ms{{background:#f8fafc;font-weight:600;color:#334155}}
tfoot td,tfoot th{{position:sticky;bottom:0;background:#f8fafc;border-top:2px solid var(--bd);
  font-weight:600;z-index:1}}
tfoot th.nm{{z-index:4;background:#f8fafc}}
.note{{padding:14px 26px 20px;color:var(--muted);font-size:12.5px;line-height:1.7;
  border-top:1px solid var(--bd);background:#fbfcfe}}
.note b{{color:#334155}}
</style></head><body>
<div class="wrap">
  <div class="head">
    <h1>社区 × 资源机型 卡时占比</h1>
    <div class="sub">统计区间 2026-11-30 ~ 2026-12-04（共 5 天）&nbsp;·&nbsp;生成时间 {stamp}</div>
    <div class="kpis">
      <div class="kpi"><b>{grand}</b><span>总卡时（卡·小时）</span></div>
      <div class="kpi"><b>{nc}</b><span>社区数</span></div>
      <div class="kpi"><b>{nm}</b><span>NPU 机型数</span></div>
    </div>
  </div>
  <div class="scroll">
    <table>
      <thead><tr>
        <th class="nm">社区 \\ 机型</th><th>总卡时</th><th>占总卡时</th>{head}
      </tr></thead>
      <tbody>{rows}</tbody>
      <tfoot><tr>
        <th class="nm">各机型合计（占全部）</th><th>{grand}</th><th>100.0%</th>{msum}
      </tr></tfoot>
    </table>
  </div>
  <div class="note">
    <b>口径说明</b>：单元格为该社区在该机型上占用的卡时 ÷ <b>该机型 5 天总卡时</b>（按列归一，每一列合计 100%）；
    颜色深浅表示该机型内部的占比高低。<br>
    卡时 = Σ(占用卡数 × 占用时长)，仅统计有 node_ip 且带卡的 env；<b>gy006 集群</b>整体不计入统计口径。<br>
    数据源：pod-history-api 天级归档 → 页面包 <code>pools[].projects[]</code>。<b>未归属</b>为无仓库映射的未知来源。
  </div>
</div></body></html>
""".format(stamp=stamp, grand=fmt(grand), nc=len(comms), nm=len(models),
           head=head_cells, rows="\n".join(rows), msum=model_sum)

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, "w", encoding="utf-8", newline="\n") as fp:
    fp.write(html)
print("已生成 %s（%d 字节）" % (OUT, os.path.getsize(OUT)))

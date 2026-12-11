/* 数据自洽性门禁（单日口径）
 * 用法：node check_charts_data.js <charts.js 绝对路径>
 * 校验：常量 ↔ 项目 ↔ 集群 ↔ 趋势数组 的合计完全对齐，且分时引擎的行/列边际可加。
 */
const fs = require('fs');
const src = fs.readFileSync(process.argv[2], 'utf8');

function grab(name) {
  const m = src.match(new RegExp('var ' + name + '\\s*=\\s*(\\[[\\s\\S]*?\\]);'));
  if (!m) throw new Error('missing ' + name);
  return eval(m[1]);
}

const projects = grab('projects');
const trendA = grab('trendAttributed');
const trendU = grab('trendUnattributed');
const clusters = grab('clusters');
const days = grab('days');

/* PROJECT_KIND 是对象字面量，grab() 只认数组，这里单独截取求值 */
function grabObj(name) {
  const at = src.indexOf('var ' + name + ' = {');
  if (at < 0) throw new Error('missing ' + name);
  const end = src.indexOf('\n  };', at) + 5;
  return new Function(src.slice(at, end) + '\nreturn ' + name + ';')();
}
const PROJECT_KIND = grabObj('PROJECT_KIND');

const sum = (a) => a.reduce((x, y) => x + y, 0);

/* ---------- 单日基线（与页面正文一致） ---------- */
const CARDS = 1406, TOTAL = 33744, OCC = 28109, ATTR = 25185, UNATTR = 2924;
const D = days.length;

const out = [];
const chk = (label, got, want) => out.push(`${got === want ? 'OK  ' : 'FAIL'} ${label}: ${got} vs ${want}`);

const pHours = sum(projects.map(p => p.hours));
const pPods = sum(projects.map(p => p.pods));
const cCards = sum(clusters.map(c => c.cards));
const cCap = sum(clusters.map(c => c.capacity));
const cOcc = sum(clusters.map(c => c.occupied));
const tA = sum(trendA), tU = sum(trendU);

chk('统计天数', D, 1);
chk('趋势数组长度＝天数', trendA.length, D);
chk('趋势数组长度＝天数', trendU.length, D);
chk('项目卡时合计', pHours, ATTR);
chk('项目 Pod 合计', pPods, 904);
chk('集群卡数合计', cCards, CARDS);
chk('集群容量合计', cCap, TOTAL);
chk('集群占用合计', cOcc, OCC);
chk('趋势已分配合计', tA, ATTR);
chk('趋势未分配合计', tU, UNATTR);
chk('趋势合计＝占用', tA + tU, OCC);
chk('已分配＋未分配＝占用', ATTR + UNATTR, OCC);

const capBad = clusters.filter(c => c.capacity !== c.cards * 24).map(c => `${c.name}:${c.capacity}≠${c.cards * 24}`);
out.push(`${capBad.length === 0 ? 'OK  ' : 'FAIL'} 每集群容量＝卡数×24h: ${capBad.join(',') || '—'}`);

const overCap = clusters.filter(c => c.occupied > c.capacity).map(c => c.name);
out.push(`${overCap.length === 0 ? 'OK  ' : 'FAIL'} 占用不得超过容量: ${overCap.join(',') || '—'}`);

const gy = clusters.filter(c => /^gy/.test(c.name));
const gyUtil = gy.map(c => c.occupied / c.capacity * 100);
out.push(`gy 集群数: ${gy.length}，使用率 ${Math.min(...gyUtil).toFixed(1)}%~${Math.max(...gyUtil).toFixed(1)}%`);
const low = clusters.filter(c => c.occupied / c.capacity * 100 < 67).map(c => `${c.name} ${(c.occupied / c.capacity * 100).toFixed(1)}%`);
out.push(`低于 67%: ${low.join(' / ') || '—'}`);
out.push(`整体使用率 ${(cOcc / cCap * 100).toFixed(2)}%，分配率 ${(ATTR / cOcc * 100).toFixed(2)}%`);
out.push(`当日合计 ${(tA + tU)}（已分配 ${tA} ＋ 未分配 ${tU}）`);

/* ---------- 分时引擎可加性断言（日期 × 时段 × 纵轴三维） ---------- */
// 拼两段纯计算代码：① 常量/项目/集群/趋势 ② 分时引擎；中间渲染 IIFE 全部跳过
const s1 = src.indexOf('var clusters = [');
const s1End = src.indexOf('/* ---------- 通用工具');
const s2 = src.indexOf('var HOURS = 24;');
const retMark = 'return {\n      days: days,';
const rp = src.indexOf(retMark, s2);
if (s1 < 0 || s1End < 0 || s2 < 0 || rp < 0) throw new Error('missing slot engine');
const seg1 = src.slice(s1, s1End);
const seg2 = src.slice(s2, src.indexOf('})();', rp) + 5);

const slotFn = new Function(seg1 + '\n' + seg2 +
  '\nreturn { slotData: slotData, SLOT_CAP: SLOT_CAP, HOURS: HOURS, clusters: clusters,' +
  ' TOTAL_CARDS: TOTAL_CARDS, TOTAL_CAPACITY: TOTAL_CAPACITY };');
const S = slotFn();
const SD = S.slotData;
const dims = SD.dims;
const byKey = SD.dimByKey;
const SLOT_CAP = S.SLOT_CAP;

chk('纵轴维度数', dims.length, 2);
chk('TOTAL_CARDS', S.TOTAL_CARDS, CARDS);
chk('TOTAL_CAPACITY＝卡数×24', S.TOTAL_CAPACITY, TOTAL);
chk('每小时容量＝总卡数', SLOT_CAP, CARDS);
chk('资源池维度合计', byKey.cluster.total, OCC);
chk('社区维度合计', byKey.project.total, OCC);
out.push(`${byKey.kind === undefined ? 'OK  ' : 'FAIL'} 任务类型维度已下线: ${byKey.kind === undefined}`);
chk('资源池行数', byKey.cluster.rows.length, S.clusters.length);
chk('社区行数（含未分配）', byKey.project.rows.length, projects.length + 1);
chk('每维度格子数', byKey.cluster.rows.length * D * S.HOURS, 13 * 1 * 24);
chk('每小时容量换算（容量÷天数÷24）', byKey.cluster.rows[0].capPerHour, S.clusters[0].cards);

let rowBad = 0;
byKey.cluster.rows.forEach(r => {
  const c = S.clusters.find(x => x.name === r.name);
  if (!c || r.total !== c.occupied) { rowBad++; out.push(`FAIL 资源池行合计 ${r.name}: ${r.total}`); }
});
chk('资源池行合计不达标数', rowBad, 0);

let pBad = 0;
projects.forEach(p => {
  const r = byKey.project.rows.find(x => x.name === p.name);
  if (!r || r.total !== p.hours) { pBad++; out.push(`FAIL 社区行合计 ${p.name}: ${r ? r.total : 'missing'}`); }
});
chk('社区行合计不达标数', pBad, 0);
chk('未分配行合计', byKey.project.rows.find(r => r.name === '未分配 runner').total, UNATTR);

/* 任务类型维度下线后，CI/训练 拆分仍被分时形态使用，用项目卡时 + PROJECT_KIND 独立复核一次 */
const ciHours = projects.filter(p => PROJECT_KIND[p.name] && PROJECT_KIND[p.name].type === 'ci').reduce((s, p) => s + p.hours, 0);
const trainHours = projects.filter(p => PROJECT_KIND[p.name] && PROJECT_KIND[p.name].type === 'train').reduce((s, p) => s + p.hours, 0);
chk('CI + 训练合计', ciHours + trainHours, ATTR);
chk('缺 CI/训练 标记的项目数', projects.filter(p => !PROJECT_KIND[p.name]).length, 0);

let dayBad = 0;
SD.total.forEach((row, d) => {
  const s = sum(row);
  if (s !== trendA[d] + trendU[d]) { dayBad++; out.push(`FAIL ${days[d]} 行合计: ${s}`); }
});
chk('逐日行合计不达标数', dayBad, 0);

let colBad = 0;
for (let h = 0; h < S.HOURS; h++) {
  if (!(sum(SD.total.map(r => r[h])) > 0)) { colBad++; }
}
chk('空列小时数', colBad, 0);

let negBad = 0;
byKey.cluster.rows.forEach(r => r.matrix.forEach(row => row.forEach(v => { if (v < 0) negBad++; })));
chk('负值格数', negBad, 0);

/* 任意窗口切片都应等于逐小时求和（口径可加性） */
function slice(arr, s, e) { let t = 0; for (let i = s; i < e; i++) t += arr[i]; return t; }
const win = [[0, 24], [8, 12], [18, 22], [20, 21]];
let winBad = 0;
win.forEach(([s, e]) => {
  const all = slice(SD.total[0], s, e);
  const parts = projects.reduce((acc, p) => acc + slice(SD.byProject[p.name][0], s, e), 0) + slice(SD.unattributed[0], s, e);
  if (all !== parts) { winBad++; out.push(`FAIL 窗口 ${s}-${e} 合计: ${all} vs ${parts}`); }
});
chk('窗口切片不达标数', winBad, 0);

const lastDay = D - 1;
const lastRow = SD.total[lastDay];
const peak = lastRow.indexOf(Math.max(...lastRow));
const trough = lastRow.indexOf(Math.min(...lastRow));
out.push(`每小时容量 ${SLOT_CAP} 卡时；${days[lastDay]} 合计 ${fmtInt(sum(lastRow))}`);
out.push(`${days[lastDay]} 峰值 ${peak} 时 ${fmtInt(lastRow[peak])}（占容量 ${(lastRow[peak] / SLOT_CAP * 100).toFixed(1)}%），低谷 ${trough} 时 ${fmtInt(lastRow[trough])}（${(lastRow[trough] / SLOT_CAP * 100).toFixed(1)}%）`);
out.push('资源池当日占用（占容量）: ' + byKey.cluster.rows
  .map(r => `${r.name} ${fmtInt(r.dayTotals[lastDay])}/${Math.round(r.capPerHour * 24)} = ${(r.dayTotals[lastDay] / (r.capPerHour * 24) * 100).toFixed(1)}%`)
  .join(' · '));
out.push('社区当日 Top3: ' + byKey.project.rows.slice()
  .sort((a, b) => b.dayTotals[lastDay] - a.dayTotals[lastDay]).slice(0, 3)
  .map(r => `${r.name} ${fmtInt(r.dayTotals[lastDay])}`).join(' / '));
out.push(`CI 占已分配 ${(ciHours / ATTR * 100).toFixed(1)}%，训练 ${(trainHours / ATTR * 100).toFixed(1)}%`);

function fmtInt(n) { return Number(n).toLocaleString('en-US'); }

console.log(out.join('\n'));
if (out.some(l => l.startsWith('FAIL'))) { process.exit(1); }

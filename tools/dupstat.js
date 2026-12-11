const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'out', 'raw');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'community_repos.json'), 'utf8'));

const repo2c = new Map();
for (const [c, repos] of Object.entries(cfg.communities || {})) {
  for (const r of repos) repo2c.set(r.toLowerCase(), c);
}
const overrides = new Map(Object.entries(cfg.overrides || {}).map(([k, v]) => [k.toLowerCase(), v]));
const orgOv = new Map(Object.entries(cfg.orgOverrides || {}));

function communityOf(cm) {
  const org = (cm.organization || '').trim();
  let repo = (cm.job_repository || '').trim();
  if (!repo && cm.repository) {
    const rep = String(cm.repository).trim();
    repo = rep.includes('/') ? rep : (org ? org + '/' + rep : rep);
  }
  const rl = repo.toLowerCase();
  if (repo2c.has(rl)) return [repo2c.get(rl), repo];
  if (overrides.has(rl)) return [overrides.get(rl), repo];
  if (orgOv.has(org)) return [orgOv.get(org), repo || org];
  if (org) return [org, repo || org];
  return ['未归属', repo];
}

function parseDur(v) {
  if (typeof v === 'number') return v;
  let total = 0;
  for (const m of String(v || '').matchAll(/(\d+)([hms])/g)) {
    total += Number(m[1]) * ({ h: 3600, m: 60, s: 1 }[m[2]]);
  }
  return total;
}

function normTask(job) {
  const raw = (job || '').trim();
  let s = raw.replace(/\s*\([^()]*@[^()]*\)/g, '');
  s = s.replace(/\s*card-\(part \d+-\d+\)/g, '');
  s = s.replace(/\s*\/.*$/, '');
  return s.trim() || raw;
}

const dates = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04'];
const STEP = 300000;
const BUCKETS = 288;

const hist = {};                 // 同时刻同名任务实例数 -> 出现次数（按 bucket×key）
const perDay = {};
const affected = new Set();      // (社区|仓库|任务名)
const triples = new Map();       // key -> 该三元组的最多同时实例数 / 重复桶数
const examples = [];             // {t, c, repo, name, jobs, pods}
let scannedEnvs = 0;
let usableEnvs = 0;

for (const date of dates) {
  const dir = path.join(RAW, date);
  if (!fs.existsSync(dir)) continue;
  const dayStart = Date.parse(date + 'T00:00:00+08:00');
  const buckets = new Array(BUCKETS).fill(null).map(() => new Map());
  let dayUsable = 0;

  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json') || f.startsWith('_')) continue;
    if (f === 'gy006.json') continue;
    const arr = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const list = Array.isArray(arr) ? arr : (arr.snapshots || arr.records || []);
    const byId = new Map();
    for (const r of list) {
      scannedEnvs++;
      const id = r.env_id || r.name;
      if (!id) continue;
      const prev = byId.get(id);
      if (!prev) { byId.set(id, r); continue; }
      const pc = Date.parse(prev.created_at), rc = Date.parse(r.created_at);
      if (rc < pc) { prev.created_at = r.created_at; }
      if ((r.wait_duration || 0) > (prev.wait_duration || 0)) prev.wait_duration = r.wait_duration;
      const pe = prev.expires_at ? Date.parse(prev.expires_at) : 0;
      const re = r.expires_at ? Date.parse(r.expires_at) : 0;
      if (re > pe) prev.expires_at = r.expires_at;
      if (!prev.extend_env_comments && r.extend_env_comments) prev.extend_env_comments = r.extend_env_comments;
    }
    for (const r of byId.values()) {
      const cm = r.extend_env_comments || {};
      const jobName = cm.job_display_name || '';
      if (!jobName) continue;
      const devs = ((r.resource_summary || {}).devices) || [];
      let cards = 0;
      for (const d of devs) cards += Number(d.npu || 0);
      if (!cards) cards = (r.npu_list || []).length;
      if (!cards) continue;
      const created = Date.parse(r.created_at);
      if (!isFinite(created)) continue;
      const wait = parseDur(r.wait_duration);
      const qs = created - wait * 1000;
      const end = r.expires_at ? Date.parse(r.expires_at) : dayStart + 86400000;
      if (!isFinite(end)) continue;
      const [community, repo] = communityOf(cm);
      const name = community === '未归属' ? normTask(jobName) : jobName.trim();
      const key = community + '|' + repo + '|' + name;
      let b0 = Math.ceil((qs - dayStart) / STEP);
      let b1 = Math.ceil((end - dayStart) / STEP) - 1;
      if (b1 < 0 || b0 > BUCKETS - 1) continue;
      b0 = Math.max(0, b0); b1 = Math.min(BUCKETS - 1, b1);
      dayUsable++;
      for (let b = b0; b <= b1; b++) {
        let m = buckets[b].get(key);
        if (!m) { m = { pods: 0, meta: [community, repo, name] }; buckets[b].set(key, m); }
        m.pods++;
        let tr = triples.get(key);
        if (!tr) {
          tr = { c: community, repo, name, max: 0, dup: 0, hasJob: false };
          triples.set(key, tr);
        }
        if (m.pods > tr.max) tr.max = m.pods;
        if (m.pods === 2) tr.dup++;
        if (cm.job_id) tr.hasJob = true;
      }
    }
  }
  usableEnvs += dayUsable;

  let dayPairs = 0, dayMax = 0;
  for (let b = 0; b < BUCKETS; b++) {
    for (const [key, m] of buckets[b]) {
      const n = m.pods;
      if (n < 2) continue;
      dayPairs++;
      hist[n] = (hist[n] || 0) + 1;
      affected.add(key);
      if (n > dayMax) dayMax = n;
      const t = new Date(dayStart + b * STEP + 8 * 3600000).toISOString().replace('T', ' ').slice(0, 19);
      examples.push({ date, t, c: m.meta[0], repo: m.meta[1], name: m.meta[2], jobs: n, pods: n });
    }
  }
  perDay[date] = { dayPairs, dayMax, dayUsable };
}

examples.sort((a, b) => b.pods - a.pods);
const totalPairs = examples.length;
const extraPods = examples.reduce((s, e) => s + (e.pods - 1), 0);
const allN = [];
for (const [n, c] of Object.entries(hist)) for (let i = 0; i < c; i++) allN.push(Number(n));
allN.sort((a, b) => a - b);
const pct = p => allN[Math.min(allN.length - 1, Math.floor(allN.length * p))];
const bucketsDef = [[2, 2], [3, 5], [6, 10], [11, 20], [21, 50], [51, 100], [101, 999]];
const ranges = bucketsDef.map(([lo, hi]) => {
  const cnt = allN.filter(n => n >= lo && n <= hi).length;
  return `${lo}${hi === 999 ? '+' : (hi === lo ? '' : '-' + hi)}: ${cnt}`;
});

console.log('日期范围:', dates[0], '~', dates[dates.length - 1], '(排除 gy006, 北京时间 5 分钟桶)');
console.log('扫描 env 记录:', scannedEnvs, ' 参与统计(有任务名):', usableEnvs);
console.log('按天(命中桶×键 数 / 当天最大同名任务实例数):', JSON.stringify(perDay));
console.log('---');
console.log('同时刻同名(社区+仓库+任务名)的桶×键 总数:', totalPairs);
console.log('多出来的实例合计(sum(n-1)):', extraPods);
console.log('同名实例数: 中位', pct(0.5), ' P90', pct(0.9), ' P99', pct(0.99), ' 最大', allN[allN.length - 1]);
console.log('分布:', ranges.join(' | '));
console.log('受影响的三元组数:', affected.size);
console.log('--- TOP 15:');
for (const e of examples.slice(0, 15)) {
  console.log(`  ${e.t}  实例=${e.pods}  [${e.c}] ${e.repo} :: ${e.name}`);
}
const trList = [...triples.values()].filter(t => t.max >= 2).sort((a, b) => b.max - a.max);
console.log('--- 三元组 TOP 20 (最多同时实例 / 出现重复的桶数):');
for (const t of trList.slice(0, 20)) {
  console.log(`  max=${t.max}  buckets=${t.dup}  job_id=${t.hasJob ? 'Y' : 'N'}  [${t.c}] ${t.repo} :: ${t.name}`);
}
console.log('三元组 max>=10:', trList.filter(t => t.max >= 10).length, ' max>=50:', trList.filter(t => t.max >= 50).length);

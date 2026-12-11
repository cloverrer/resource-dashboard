/* 生成 out/html/js/gh_private.js：把 token 看不到的 GitHub 仓库列为黑名单。
 * 用法：node tools/check_gh_repos.js
 * 依据：out/raw 下带 workflow_run_id 的 job_repository，逐个请求 /repos/{repo}；
 *      200 = 可访问，404/403/401 = 私仓或无权限，页面编号不再给链接。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'out', 'raw');
const cfgPath = path.join(ROOT, 'config.local.json');
if (!fs.existsSync(cfgPath)) {
  console.error('缺少 config.local.json（需要 github.token）');
  process.exit(1);
}
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const token = (cfg.github || {}).token;
if (!token) {
  console.error('config.local.json 缺少 github.token');
  process.exit(1);
}
const H = {
  Authorization: 'Bearer ' + token,
  Accept: 'application/vnd.github+json',
  'User-Agent': 'res-dashboard',
};

const repos = new Set();
for (const d of fs.readdirSync(RAW)) {
  const dir = path.join(RAW, d);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json') || f.startsWith('_')) continue;
    let j;
    try {
      j = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    } catch (e) {
      continue;
    }
    for (const r of Object.values(j)) {
      const c = (r && r.extend_env_comments) || {};
      const repo = (c.job_repository || '').trim();
      if (repo && (c.workflow_run_id || '').trim()) repos.add(repo);
    }
  }
}

(async () => {
  const list = [...repos].sort();
  const blocked = [];
  let i = 0;
  async function worker() {
    while (i < list.length) {
      const repo = list[i++];
      let status = 0;
      try {
        const r = await fetch('https://api.github.com/repos/' + repo, { headers: H });
        status = r.status;
      } catch (e) {
        status = -1;
      }
      if (status !== 200) blocked.push(repo);
      console.log((status === 200 ? 'OK   ' : 'BLOCK') + ' ' + status + ' ' + repo);
      await new Promise(r => setTimeout(r, 120));
    }
  }
  await Promise.all([worker(), worker()]);
  blocked.sort();
  const out = '/* 由 tools/check_gh_repos.js 生成：token 无法访问的仓库，编号不给链接 */\n' +
    'window.GH_BLOCKED_REPOS = ' + JSON.stringify(blocked, null, 0) + ';\n';
  const dest = path.join(ROOT, 'out', 'html', 'js', 'gh_private.js');
  fs.writeFileSync(dest, out, 'utf8');
  console.log('仓库总数 ' + list.length + '，黑名单 ' + blocked.length + '：' + blocked.join(', '));
})();

// 通过 Chrome CDP 拉取资源运营看板 ops-resource-pool-detail 原始返回，存为 npu_models 配置。
// 用法: node tools/fetch_npu_models_cdp.js <startDate> <endDate> <outFile>
const fs = require('fs');

const LIST_URL = 'http://localhost:9222/json/list';

function rpc(ws, idRef, method, params) {
  return new Promise((resolve, reject) => {
    const id = ++idRef.n;
    const onMsg = (e) => {
      let msg;
      try { msg = JSON.parse(String(e.data)); } catch { return; }
      if (msg.id !== id) return;
      ws.removeEventListener('message', onMsg);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id, method, params }));
    setTimeout(() => { ws.removeEventListener('message', onMsg); reject(new Error('rpc timeout ' + method)); }, 120000);
  });
}

(async () => {
  const START = process.argv[2];
  const END = process.argv[3];
  const OUT = process.argv[4];
  if (!START || !END || !OUT) {
    console.error('用法: node fetch_npu_models_cdp.js <startDate> <endDate> <outFile>');
    process.exit(1);
  }

  const list = await (await fetch(LIST_URL)).json();
  const pages = list.filter(t => t.type === 'page' && /openlibing\.com/.test(t.url || ''));
  if (!pages.length) throw new Error('未找到 openlibing.com 页面，请确认 Chrome 已登录');
  const target = pages[0];
  console.log('using tab:', target.url);

  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true });
    ws.addEventListener('error', rej, { once: true });
  });

  const idRef = { n: 0 };
  const expr = `(async () => {
    const c = document.cookie.split('; ').find(x => x.startsWith('csrf-token-open-li-bing='));
    const csrf = c ? c.split('=').slice(1).join('=') : '';
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 60000);
    const res = await fetch('/gateway/openlibing-ops/common/detail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Csrf-Token-Open-Li-Bing': csrf },
      body: JSON.stringify({ category: 'ops-resource-pool-detail', startDate: ${JSON.stringify(START)}, endDate: ${JSON.stringify(END)} }),
      signal: ctrl.signal
    });
    clearTimeout(to);
    return JSON.stringify({ _csrfLen: csrf.length, _status: res.status, _body: await res.text() });
  })()`;

  const r = await rpc(ws, idRef, 'Runtime.evaluate', {
    expression: expr, awaitPromise: true, returnByValue: true,
  });
  ws.close();

  const val = r && r.result && r.result.value;
  if (!val) throw new Error('no result: ' + JSON.stringify(r));
  const wrap = JSON.parse(val);
  console.log('csrf length =', wrap._csrfLen, '| http status =', wrap._status, '| body length =', wrap._body.length);

  let j;
  try { j = JSON.parse(wrap._body); } catch (e) { throw new Error('响应不是 JSON: ' + wrap._body.slice(0, 500)); }
  console.log('code =', j.code, '| messageCn =', j.messageCn);
  const recs = (j.data && j.data.records) || [];
  const pools = recs.filter(x => !x.isSummary);
  let machineCount = 0;
  for (const p of pools) machineCount += (p.machines || []).length;
  console.log('records =', recs.length, '| 资源池(非汇总) =', pools.length, '| machines =', machineCount);

  fs.writeFileSync(OUT, wrap._body, 'utf8');
  console.log('saved ->', OUT);
  process.exit(0);
})().catch(e => { console.error('[ERROR]', e.message); process.exit(1); });

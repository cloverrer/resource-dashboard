/* 资源运营看板 · 静态原型图表
 * 约定：
 * 1) 全部颜色从 CSS 变量读取（--chart-*），不在 JS 里硬编码品牌色
 * 2) svg renderer + 关闭动画，保证静态截图与逐帧一致
 * 3) tooltip 挂到 body，避免被 .panel 的 overflow 裁掉
 * 4) 数据为空时给出可见的空状态，而不是留白
 */
(function () {
  'use strict';

  if (typeof echarts === 'undefined') {
    return;
  }

  var root = document.documentElement;

  function token(name, fallback) {
    var value = getComputedStyle(root).getPropertyValue(name);
    return (value && value.trim()) || fallback;
  }

  var C = {
    series1: token('--chart-series-1', '#0969DA'),
    series2: token('--chart-series-2', '#8250DF'),
    series3: token('--chart-series-3', '#06B6D4'),
    series4: token('--chart-series-4', '#BF3989'),
    other: token('--chart-other', '#C3CEE0'),
    accent: token('--chart-accent', '#0969DA'),
    accent2: token('--chart-accent-2', '#8250DF'),
    warning: token('--chart-warning', '#FAAD14'),
    grid: token('--chart-grid', 'rgba(11,18,32,0.09)'),
    axis: token('--chart-axis', '#64748B'),
    label: token('--chart-label', '#64748B'),
    tooltipBg: token('--chart-tooltip-bg', '#FFFFFF'),
    ink: token('--page-text', '#0B1220'),
    border: token('--page-border', '#DCE3ED')
  };

  var FONT = "'Helvetica Neue', Arial, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans CJK SC', sans-serif";

  /* 机型分类色：--chart-cat-1..10（堆叠柱按机型取色），仍从 CSS 变量读，不在 JS 里写死 */
  var CAT_COLORS = (function () {
    var out = [];
    for (var i = 1; i <= 10; i++) {
      out.push(token('--chart-cat-' + i, '#6E7781'));
    }
    return out;
  })();

  /* ---------- 口径常量（与页面正文一致） ----------
   * 统计范围：单日（页面默认落在「当天」，当天没有归档时取最新一天）。
   *   分母卡时 = Σ clusters[].cards × 统计小时数
   * cards 取自 GET /api/v1/clusters/capacity 返回的 total_cards（最新快照见 out/raw/<date>/_capacity.json，
   * 14 集群合计约 1,487 卡）。容量稳定时与逐帧积分只差 0.01%，但不再依赖快照帧的完整性。
   * 下面 clusters[] 只是归档缺失时的兜底样例；页面有归档时一律走归档口径。
   */
  var clusters = [
    { name: 'gy-004', cards: 224, capacity: 5376, occupied: 4477 },
    { name: 'cn12-001', cards: 192, capacity: 4608, occupied: 3839 },
    { name: 'sz-lab', cards: 192, capacity: 4608, occupied: 3840 },
    { name: 'gy-005', cards: 144, capacity: 3456, occupied: 2879 },
    { name: 'verl-hb3', cards: 144, capacity: 3456, occupied: 2879 },
    { name: 'aiframework-hb3', cards: 112, capacity: 2688, occupied: 2239 },
    { name: 'hk-001', cards: 104, capacity: 2496, occupied: 2079 },
    { name: 'gy-001', cards: 88, capacity: 2112, occupied: 1759 },
    { name: 'gy003', cards: 72, capacity: 1728, occupied: 1439 },
    { name: 'wlcb-001', cards: 64, capacity: 1536, occupied: 1280 },
    { name: 'wlcb-002', cards: 64, capacity: 1536, occupied: 1280 },
    { name: 'sh-002', cards: 56, capacity: 1344, occupied: 1120 },
    { name: 'sh-001', cards: 23, capacity: 552, occupied: 460 },
    { name: 'gy006', cards: 8, capacity: 192, occupied: 160 }
  ];

  var TOTAL_CARDS = clusters.reduce(function (s, c) { return s + c.cards; }, 0);  // 1,487

  function fmt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function pct(part, whole) {
    return (part / whole * 100).toFixed(1) + '%';
  }

  /* tooltip 里要拼 HTML（任务名来自 env.name，可能带 < > &），统一在这里转义。
     下面明细表那段 IIFE 里也有一个同名函数，作用域互不干扰 */
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
    });
  }

  /* 日期口径：以已加载的归档（window.RESOURCE_DAYS）为准，可选日＝归档键本身（ISO 全量日期），
     不写死任何日期。日期控件的下界＝最早可选日、上界＝最新可选日，
     默认落在「当天」（当天有归档时），否则落在最新一天。
     带 warmup 标记的是「预热日」（提前一天补采，只为把跨天任务的存活集带进正式窗口），
     归档保留但不进选择器——所以 11-30 这类预热日不会出现在日期控件里。 */
  /* 日包一律写 window.RESOURCE_DAYS['<date>']；这里必须拿到同一个对象引用，
     而不是「当天日包没加载时自己造一个空对象」——否则后面按需注入的日包落在另一个对象上，
     这个变量永远看不到新数据。 */
  var DAYDATA = (typeof window !== 'undefined')
    ? (window.RESOURCE_DAYS = window.RESOURCE_DAYS || {})
    : {};
  /* 跨天索引（out/html/data/index.js）：天数清单、社区并集、机型配色、各天覆盖小时、
     最新一天的资源池清单等。页面原先靠一个 29 MB 的 days.js 一次加载全部天数，
     现在只同步加载 index.js（几十 KB）+ 默认当天的日包，其余天数在切天时按需注入。 */
  var IDX = (typeof window !== 'undefined' && window.RESOURCE_INDEX) || null;
  var DATA_BASE = './data/';
  var LOADING = {};

  /* 按天产物按年月日分层：./data/2026/2026-12/2026-12-14/{day.js,runner.js}
     原来 out/archive 的平铺 <date>.js 已废弃，数据只留在页面目录里。 */
  function dayDir(label) {
    return DATA_BASE + label.slice(0, 4) + '/' + label.slice(0, 7) + '/' + label + '/';
  }
  function dayUrl(label) { return dayDir(label) + 'day.js'; }
  function runnerUrl(label) { return dayDir(label) + 'runner.js'; }

  var days = (IDX && IDX.days && IDX.days.length) ? IDX.days.slice()
    : Object.keys(DAYDATA).filter(function (d) {
        return !(DAYDATA[d] && DAYDATA[d].warmup);
      }).sort();

  var DAY_INDEX = {};
  days.forEach(function (d, i) { DAY_INDEX[d] = i; });

  function dayLoaded(label) {
    return !!(label && DAYDATA[label]);
  }

  /* 按需注入某天的数据包：<script src="./data/<年>/<年-月>/<date>/day.js">，加载完回调。
     同一天并发请求会合并到一次加载里，避免重复注入。 */
  function loadDay(label, cb) {
    if (!label || dayLoaded(label)) { if (cb) { cb(null); } return; }
    if (LOADING[label]) { if (cb) { LOADING[label].push(cb); } return; }
    LOADING[label] = cb ? [cb] : [];
    var el = document.createElement('script');
    el.src = dayUrl(label);
    el.async = true;
    el.onload = function () { finishLoad(label, null); };
    el.onerror = function () { finishLoad(label, new Error('日包加载失败：' + label)); };
    document.head.appendChild(el);
  }

  function finishLoad(label, err) {
    var queue = LOADING[label] || [];
    delete LOADING[label];
    if (!err) {
      clearDayCaches(label);
      if (typeof slotData !== 'undefined' && slotData && slotData.reset) {
        slotData.reset(DAY_INDEX[label]);
      }
    }
    queue.forEach(function (fn) { try { fn(err); } catch (e) { /* 单个回调失败不影响其它 */ } });
  }

  /* Runner 时刻明细单独成文件（单天占六成以上体积），只有真正看「Runner 排队」页才取 */
  function loadRunnerDay(label, cb) {
    if (!label || runnerLoaded(label)) { if (cb) { cb(null); } return; }
    var key = label + '|runner';
    if (LOADING[key]) { if (cb) { LOADING[key].push(cb); } return; }
    LOADING[key] = cb ? [cb] : [];
    var el = document.createElement('script');
    el.src = runnerUrl(label);
    el.async = true;
    el.onload = function () {
      var q = LOADING[key] || []; delete LOADING[key];
      q.forEach(function (fn) { try { fn(null); } catch (e) { /* ignore */ } });
    };
    el.onerror = function () {
      var q = LOADING[key] || []; delete LOADING[key];
      q.forEach(function (fn) { try { fn(new Error('runner 加载失败：' + label)); } catch (e) { /* ignore */ } });
    };
    document.head.appendChild(el);
  }

  function runnerLoaded(label) {
    if (!label) { return false; }
    var a = DAYDATA[label];
    if (a && a.runner) { return true; }
    var pool = (typeof window !== 'undefined' && window.RESOURCE_RUNNER) || {};
    return !!pool[label];
  }

  /* 某天数据到位后要清掉按天缓存，否则会留下「未加载时算出来的空集」 */
  function clearDayCaches(label) {
    delete PROJECTS_CACHE[label];
    delete POOLS_CACHE[label];
    delete CLUSTERS_CACHE[label];
  }

  /* ---------- 真实归档（out/html/data/YYYY/YYYY-MM/<date>/day.js，由 emit_archive_js.py 生成） ----------
   * 采集是「每小时一次、不断补全当天」，落到页面上按「小时」画格子，所以归档里每格存两个数：
   *   avg_cards_by_hour[h]：该小时覆盖期内的平均同时占用卡数（按整小时折算，可直接对容量求比例）
   *   coverage_seconds[h] ：该小时实际被采到多少秒；0 表示「没采」，不是「占用为 0」
   * 两者一起用，才能把「没采到的格子留白」和「采到了但没人用（浅灰 0 档）」区分开。
   * DAYDATA / dayOf 必须先于 projectsOf 求值，否则 projects 取到的是 undefined。
   */

  function dayOf(dayLabel) {
    return dayLabel ? (DAYDATA[dayLabel] || null) : null;
  }

  /* 窗口分母：容量 = Σ卡数 × 窗口内实际覆盖小时数（没采到的小时既不进分子也不进分母），
     占用 = 窗口内各小时卡时之和。归档缺失时返回 null，由调用方决定回退口径 */
  function archiveWindowOf(a, start, end) {
    if (!a) { return null; }
    var covSec = 0;
    var occ = 0;
    for (var h = start; h < end; h++) {
      covSec += (a.hour_coverage_seconds[h] || 0);
      occ += (a.totals_by_hour[h] || 0);
    }
    var hours = covSec / 3600;
    return {
      hours: hours,
      cards: a.capacity.total_cards,
      cap: a.capacity.total_cards * hours,
      occupied: occ
    };
  }

  /* ---------- 社区（项目）维度：只取采集数据里真实出现过的社区 ----------
   * 社区名 = extend_env_comments.organization 原值；取不到时按 job_repository /
   * repository_url / repository 首段兜底，再取不到归入「未归属」。
   * 归档里出现几个社区就展示几个，数据里没出现的一律不展示 —— 页面不再保留硬编码社区名单。
   * 归档 projects[] 结构：{ name, card_hours, pods, by_hour[24], repos[{name, card_hours}] }
   */
  var UNASSIGNED_NAME = '未归属';
  var PROJECTS_CACHE = {};

  function projectsOf(dayLabel) {
    if (PROJECTS_CACHE[dayLabel]) { return PROJECTS_CACHE[dayLabel]; }
    var a = dayOf(dayLabel);
    /* 当天包还没取回来时不写缓存：切天加载完成后要能重新算一次 */
    if (!a) { return []; }
    var list = (a.projects && a.projects.length) ? a.projects.map(function (p) {
      return {
        name: p.name,
        hours: p.card_hours,
        pods: p.pods,
        byHour: (p.by_hour || []).slice(),
        repos: p.repos || [],
        /* 未归属专用：按 env 名称家族聚合的卡时，tooltip 用它替代仓库清单 */
        names: p.names || []
      };
    }) : [];
    PROJECTS_CACHE[dayLabel] = list;
    return list;
  }

  /* 取「某一天」某社区自己的归档记录：仓库构成（repos）、任务家族（names）、Pod 数都是当天的真实值。
     不能拿上面那份 projects 并集（来自 IDX.projects）：索引里每个社区只留「首次出现那天」的整条记录，
     按它等比缩放会把那天的仓库构成搬到别的日期 —— 例如 verl-project/uni-agent 只在 12-01~12-03 出现过，
     但按 12-01 的构成缩放后，12-25/12-26 的 tooltip 里也会凭空出现「uni-agent 卡时 3.455」。 */
  function dayProjectOf(dayIdx, name) {
    var list = projectsOf(days[dayIdx]) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === name) { return list[i]; }
    }
    return null;
  }

  /* 社区列表取所有归档日的并集：不同天出现的社区并不完全一样（各天各有增删）。
     并集之后再按「该天该窗口卡时 > 0」过滤，
     这样切到哪一天都只显示当天真实出现过的社区，不会带出 0 值行。
     并集直接取 index.js 预算好的 IDX.projects（口径与 projectsOf 相同：按天升序，
     某社区第一次出现时的那条记录整条留下），不再遍历所有天 —— 未加载的天只会给出空集。 */
  var projects = (IDX && IDX.projects && IDX.projects.length)
    ? IDX.projects.map(function (p) {
        return {
          name: p.name,
          hours: p.card_hours,
          pods: p.pods || 0,
          byHour: (p.by_hour || []).slice(),
          repos: p.repos || [],
          names: p.names || []
        };
      })
    : (function () {
        var seen = {}, out = [];
        days.forEach(function (d) {
          projectsOf(d).forEach(function (p) {
            if (!seen[p.name]) { seen[p.name] = 1; out.push(p); }
          });
        });
        return out;
      })();

  /* ---------- 机型维度：env.node_ip → openLibing 看板 machines[].npuModel ----------
   * 归档 pools[] 结构：{ name, cards, card_hours, pods, by_hour[24], projects[{name, card_hours, pods}] }
   * cards 是该机型在册卡数（capacity 里该机型所有节点的卡数之和），projects 是落在该机型上的社区。
   */
  var POOLS_CACHE = {};

  function poolsOf(dayLabel) {
    if (POOLS_CACHE[dayLabel]) { return POOLS_CACHE[dayLabel]; }
    var a = dayOf(dayLabel);
    if (!a) { return []; }
    var list = (a.pools && a.pools.length) ? a.pools.map(function (p) {
      return {
        name: p.name,
        cards: p.cards || 0,
        hours: p.card_hours,
        pods: p.pods || 0,
        byHour: (p.by_hour || []).slice(),
        /* 机型 × 小时 → 该小时吃卡最多的 10 个任务 [任务名, 卡时, 社区]（资源热力图下钻用） */
        tasksByHour: p.tasks_by_hour || [],
        projects: (p.projects || []).map(function (x) {
          return { name: x.name, hours: x.card_hours, pods: x.pods || 0,
                   byHour: (x.by_hour || []).slice(),
                   repos: (x.repos || []).map(function (r) {
                     return { name: r.name, hours: r.card_hours,
                              byHour: (r.by_hour || []).slice() };
                   }),
                   /* 未归属没有仓库，按 env 名称家族给出任务聚集（含分时值） */
                   names: (x.names || []).map(function (n) {
                     return { name: n.name, hours: n.card_hours, pods: n.pods || 0,
                              byHour: (n.by_hour || []).slice() };
                   }) };
        })
      };
    }) : [];
    POOLS_CACHE[dayLabel] = list;
    return list;
  }

  /* ---------- 资源池（集群）× 机型：归档 clusters[].models ----------
   * 一条 env 记录同时带 cluster 与 node_ip，所以同一个集群能被拆成「机型」几段。
   * 结构：{ name, cards, cov[24], models: [{ name, cards, hours, byHour[24] }] }
   *   cards  = 池的在册卡数（clusters[].total_cards）
   *   cov    = 每小时被采到多少秒（clusters[].coverage_seconds），用来算窗口内的容量卡时
   *   models[].cards = 该机型在该池的在册卡数（capacity 的 nodes 按机型汇总）
   * models 内已按卡时降序。
   */
  var CLUSTERS_CACHE = {};

  function clustersOf(dayLabel) {
    if (CLUSTERS_CACHE[dayLabel]) { return CLUSTERS_CACHE[dayLabel]; }
    var a = dayOf(dayLabel);
    if (!a) { return []; }
    var list = (a.clusters && a.clusters.length) ? a.clusters.map(function (c) {
      return {
        name: c.name,
        cards: c.total_cards || 0,
        cov: (c.coverage_seconds || []).slice(),
        models: (c.models || []).map(function (m) {
          return {
            name: m.name,
            cards: m.cards || 0,
            hours: m.card_hours,
            orgs: (m.orgs || []).map(function (o) {
              return { name: o.name, hours: o.card_hours,
                       byHour: (o.by_hour || []).slice(),
                       repos: (o.repos || []).map(function (r) {
                         return { name: r.name, hours: r.card_hours,
                                  byHour: (r.by_hour || []).slice() };
                       }),
                       /* 未归属没有仓库，按 env 名称家族给出任务聚集（含分时值） */
                       names: (o.names || []).map(function (n) {
                         return { name: n.name, hours: n.card_hours, pods: n.pods || 0,
                                  byHour: (n.by_hour || []).slice() };
                       }) };
            }),
            byHour: (m.by_hour || []).slice()
          };
        })
      };
    }) : [];
    CLUSTERS_CACHE[dayLabel] = list;
    return list;
  }

  /* 机型→颜色：按「所有已加载日期」的卡时合计排序后固定分配。
   * 不能按当前所选那天排，否则切日期时同一个机型会换色，跨天看图会对不上。
   * 卡时合计直接取 index.js 的 IDX.modelHours，避免为了配色把 15 天的机型明细全取回来。 */
  var MODEL_COLOR_MAP = null;

  function modelSumOf() {
    if (IDX && IDX.modelHours) { return IDX.modelHours; }
    var sums = {};
    days.forEach(function (d) {
      clustersOf(d).forEach(function (c) {
        c.models.forEach(function (m) { sums[m.name] = (sums[m.name] || 0) + m.hours; });
      });
    });
    return sums;
  }

  function modelColorOf() {
    if (MODEL_COLOR_MAP) { return MODEL_COLOR_MAP; }
    var sums = modelSumOf();
    var names = Object.keys(sums).sort(function (a, b) { return sums[b] - sums[a]; });
    var map = {};
    names.forEach(function (n, i) { map[n] = CAT_COLORS[i % CAT_COLORS.length]; });
    MODEL_COLOR_MAP = map;
    return map;
  }

  /* ---------- NPU 型号 → 芯片说明的对照表 ----------
   * 机型口径已切到 openLibing 资源运营看板（nRDashboard）的 machines[].npuModel，
   * 归档里的 pools[].name 就是接口原值，所以这里的 key 不再是 service_type。
   * 接口没给 npuModel 的节点，归档会按 service_type 归到一个独立机型：
   *   910B-20 无法区分 910B3 / 910B4 → 「910B3/910B4」
   *   npu-32 是基础设施叫法 → 原样保留（npu-28 已按 950 PR 归并）
   * 这几项在表里标 est:true，tooltip 上注明型号来源不是接口。
   * product 只是「常见整机形态」，不影响任何统计。
   */
  var POOL_TYPES = {
    'Ascend 910 C': {
      chip: '910C', detail: 'Ascend 910C（A3 双 die 合封）',
      product: 'Atlas 800T A3 / 900 A3 SuperPoD / A200T A3 Box8'
    },
    /* 910C 按服务器形态拆开：推理走 Atlas 800I A3，训练走 Atlas 800T A3 */
    '910C-800I': {
      chip: '910C-800I', detail: 'Ascend 910C · 推理形态（Atlas 800I A3 推理服务器）',
      product: 'Atlas 800I A3 推理服务器'
    },
    '910C-800T': {
      chip: '910C-800T', detail: 'Ascend 910C · 训练形态（Atlas 800T A3 训练服务器）',
      product: 'Atlas 800T A3 训练服务器'
    },
    'Ascend 910B1': {
      chip: '910B1', detail: 'Ascend 910B1（A2）',
      product: 'Atlas 800T A2 / 900 A2 PoD / 200T A2 Box16'
    },
    'Ascend 910B2': {
      chip: '910B2', detail: 'Ascend 910B2（A2）',
      product: 'Atlas 800T A2 / 900 A2 PoD / 200T A2 Box16'
    },
    'Ascend 910B3': {
      chip: '910B3', detail: 'Ascend 910B3（A2）',
      product: 'Atlas 800T A2 / 900 A2 PoD / 200T A2 Box16'
    },
    'Ascend 910B4': {
      chip: '910B4', detail: 'Ascend 910B4（A2）',
      product: 'Atlas 800T A2 / 900 A2 PoD / 200T A2 Box16'
    },
    '300I duo': {
      chip: '300I duo', detail: 'Atlas 300I Duo（310P 推理卡）',
      product: 'Atlas 300I Pro / 300I Duo 推理卡'
    },
    'Ascend 950 PR': {
      chip: '950PR', detail: 'Ascend 950 PR',
      product: 'Atlas 350 PCIe 卡 / 950 SuperPoD（待核）'
    },
    'Ascend 950 DT': {
      chip: '950DT', detail: 'Ascend 950 DT',
      product: 'Atlas 350 PCIe 卡 / 950 SuperPoD（待核）'
    },
    /* 以下两个机型：接口没给 npuModel，按 service_type 归档，芯片尚未核实 */
    '910B3/910B4': {
      chip: '910B3/910B4', detail: '910B3 或 910B4（20 核档两者区分不出来）',
      product: 'Atlas 800T A2 / 900 A2 PoD / 200T A2 Box16', est: true
    },
    'npu-32': {
      chip: '950 PR/DT', detail: 'Ascend 950 PR/DT（基础设施叫法 npu-32，业务口径归到 950 PR/DT）',
      product: 'Atlas 350 PCIe 卡 / 950 SuperPoD（待核）', est: true
    }
  };

  function poolType(raw) {
    var s = String(raw || '');
    if (POOL_TYPES[s]) { return POOL_TYPES[s]; }
    /* 没收录的型号：原样当标签，不假装认识它 */
    return { chip: s, detail: '未收录，需现场核实', product: '', est: false };
  }

  /* 展示名：把基础设施叫法换成业务口径的芯片名（npu-32 → Ascend 950 PR/DT）。
     归档与统计口径的 key 仍是原值（npu-32），只在展示时换名。 */
  var MODEL_LABEL = { 'npu-32': 'Ascend 950 PR/DT' };
  function modelName(raw) {
    var s = String(raw || '');
    return MODEL_LABEL[s] || s;
  }

  /* 坐标轴上的短名：直接用型号，如 910C / 910B3 / 300I duo / 910B3/910B4 / 950 PR/DT */
  function poolShort(raw) {
    return poolType(raw).chip;
  }

  /* 资源池（集群）简称 → openLibing 官方资源池名，如 gy-001 → 昇腾统一资源池-gy001-910B。
     映射由 tools/build_index.py 按节点 IP 交集算好放在 index.js 的 clusterPools；
     没命中就原样返回简称。注意这里只处理「资源池」，机型短名走 poolShort，别混。 */
  function clusterPoolName(cl) {
    var m = (IDX && IDX.clusterPools) || {};
    return m[cl] || cl || '';
  }

  /* 机型家族备注（芯片代号）：资源类型旁边的小字备注，如 Ascend 910B3 → A2B3。
     没收录的机型（芯片未核实的）不标，避免编造。
     npu-32 是按业务口径标注的 A5（与 950 PR/DT 同家族）。
     注意：根因「标签资源现况」弹窗内不展示家族备注。 */
  var MODEL_FAMILY = {
    'Ascend 910 C': 'A3',
    '910C-800I': 'A3',
    '910C-800T': 'A3',
    'Ascend 910B1': 'A2B1',
    'Ascend 910B2': 'A2B2',
    'Ascend 910B3': 'A2B3',
    'Ascend 910B4': 'A2B4',
    '910B3/910B4': 'A2B3/A2B4',
    '300I duo': '310P',
    'Ascend 950 PR': 'A5',
    'Ascend 950 DT': 'A5',
    'npu-32': 'A5'
  };

  function modelFamily(raw) {
    return MODEL_FAMILY[String(raw || '')] || '';
  }

  function modelFamilyTag(raw) {
    var f = modelFamily(raw);
    return f ? '<span class="mdl-fam">' + esc(f) + '</span>' : '';
  }

  /* 机型补充说明：hover 时用原生 title 出 tooltip。
     目前只有 npu-32（表里短名 950 PR/DT）需要说明数据口径。 */
  var MODEL_NOTE = {
    'npu-32': 'openLiBing侧未纳管，未知具体机型，未参与统一调度'
  };
  function modelNote(raw) {
    return MODEL_NOTE[String(raw || '')] || '';
  }
  /* 拼到 <td>/<th> 上的 class + title 片段（无备注返回空串） */
  function modelNoteAttr(raw) {
    var n = modelNote(raw);
    return n ? ' title="' + esc(n) + '"' : '';
  }
  /* 挂在任意元素上的 title 备注（如 setText 之后补 title） */
  function applyModelNote(el, raw) {
    if (!el) { return; }
    var n = modelNote(raw);
    if (n) {
      el.title = n;
      el.classList.add('mdl-note');
    } else {
      el.removeAttribute('title');
      el.classList.remove('mdl-note');
    }
  }

  /* ---------- 通用工具 ---------- */
  var instances = [];
  var mounted = [];   // 需要随顶部筛选重绘的图表：{ id, chart, build }

  /* 某天 24 小时里取一段窗口求和：四张汇总图共用同一套窗口口径 */
  function sumWindow(hoursOfDay, start, end) {
    /* 按天加载后，「还没取回来的那一天」在矩阵里是空位，按 0 处理，不要炸 */
    if (!hoursOfDay) { return 0; }
    var s = 0;
    for (var h = start; h < end; h++) { s += hoursOfDay[h]; }
    return s;
  }

  function emptyState(el, message) {
    var chart = echarts.init(el, null, { renderer: 'svg' });
    chart.setOption({
      title: {
        text: message,
        left: 'center',
        top: 'middle',
        textStyle: { color: C.label, fontSize: 13, fontWeight: 'normal', fontFamily: FONT }
      }
    });
    instances.push(chart);
  }

  /* 只建实例并登记，首帧交给渲染段的 applyAll(st) 统一驱动，
     这样四张汇总图与热力图共用同一份「日期＋时段」筛选状态 */
  function mount(id, hasData, build) {
    var el = document.getElementById(id);
    if (!el) {
      return null;
    }
    if (!hasData) {
      emptyState(el, '当前周期内没有可展示的数据');
      return null;
    }
    if (!el.clientHeight) {
      el.style.height = '360px';
    }
    var chart = echarts.init(el, null, { renderer: 'svg' });
    instances.push(chart);
    mounted.push({ id: id, chart: chart, build: build });
    return chart;
  }

  var baseTooltip = {
    appendToBody: true,
    backgroundColor: C.tooltipBg,
    borderColor: C.border,
    borderWidth: 1,
    padding: [10, 12],
    extraCssText: 'box-shadow:0 8px 24px rgba(11,18,32,.12);border-radius:8px;',
    textStyle: { color: C.ink, fontSize: 12, fontFamily: FONT }
  };

  /* ---------- 1. 各项目卡时排名 ---------- */
  mount('chart-projects', projects.length > 0, function (st) {
    /* 窗口口径：所选日、所选时段内的卡时；分母＝该窗口的容量卡时
       （Σ集群卡数 × 窗口内实际覆盖小时数，没采到的小时不进分母） */
    var win = archiveWindowOf(st.archive, st.start, st.end);
    var cap = win && win.cap > 0 ? win.cap : SLOT_CAP * st.span;
    var rows = projects.map(function (p) {
      var hours = sumWindow(slotData.byProject[p.name][st.day], st.start, st.end);
      /* 仓库明细只有「按天」卡时，用该社区当天的归档记录，再按窗口/全天比例折到当前窗口，
         保证 Σ 各仓库卡时 == 项目卡时（tooltip 里三项数据互相自洽）。
         必须用当天的记录，不能用并集里的首次出现记录：否则会把别的日期的仓库构成带过来 */
      var rec = dayProjectOf(st.day, p.name);
      var dayHours = rec ? rec.hours : 0;
      var scale = dayHours > 0 ? hours / dayHours : 0;
      return {
        name: p.name,
        hours: hours,
        /* Pod 数按卡时同比缩放，保持「卡时 / Pod」的量级不变 */
        pods: (rec && dayHours > 0 && hours > 0)
          ? Math.max(1, Math.round((rec.pods || 0) * hours / dayHours))
          : 0,
        repos: (rec && rec.repos ? rec.repos : []).map(function (r) {
          return { name: r.name, hours: r.card_hours * scale };
        }).sort(function (a, b) { return b.hours - a.hours; }),
        /* 未归属没有仓库可列，改按 env 名称家族展示（lease-env-<hash>… 这类） */
        names: (rec && rec.names ? rec.names : []).map(function (r) {
          return { name: r.name, hours: r.card_hours * scale, pods: r.pods };
        }).sort(function (a, b) { return b.hours - a.hours; })
      };
    }).sort(function (a, b) { return a.hours - b.hours; });

    return {
      animation: false,
      textStyle: { fontFamily: FONT, color: C.ink },
      grid: { left: 8, right: 86, top: 8, bottom: 28, containLabel: true },
      tooltip: {
        trigger: 'item',
        appendToBody: baseTooltip.appendToBody,
        backgroundColor: baseTooltip.backgroundColor,
        borderColor: baseTooltip.borderColor,
        borderWidth: baseTooltip.borderWidth,
        padding: baseTooltip.padding,
        extraCssText: baseTooltip.extraCssText,
        textStyle: baseTooltip.textStyle,
        /* tooltip：首行加粗显示组织（社区）卡时与占总资源比例，
           下面每行一个仓库（显示「组织/仓库」全名，避免同名仓看着像重复），
           同样给卡时与占总资源比例 —— 三列右对齐，便于逐行比较。
           单元格显式去掉 border-bottom：页面全局 th,td 有下边框，
           而 tooltip 是挂到 body 上的表格，会被误染上横线 */
        formatter: function (p) {
          var d = rows[p.dataIndex];
          var line = function (name, hours, bold) {
            var rowStyle = bold
              ? 'font-weight:700;color:' + C.ink + ';'
              : 'font-weight:400;color:' + C.ink + ';';
            return '<tr style="' + rowStyle + '">' +
              '<td style="padding:0 14px 2px 0;white-space:nowrap;border-bottom:none">' + name + '</td>' +
              '<td style="padding:0 14px 2px 0;text-align:right;white-space:nowrap;border-bottom:none">卡时 ' + fmt(hours) + '</td>' +
              '<td style="padding:0 0 2px 0;text-align:right;white-space:nowrap;border-bottom:none">占总资源 ' + pct(hours, cap) + '</td>' +
              '</tr>';
          };
          var html = line(d.name, d.hours, true);
          /* 未归属没有仓库，改列 env 名称家族（lease-env-{id}-…-main-{n} 这类），
             名字过长就截断，避免 tooltip 被撑宽 */
          var isUnassigned = d.name === UNASSIGNED_NAME;
          var shorten = function (s) {
            return s.length > 30 ? s.slice(0, 30) + '…' : s;
          };
          var list = isUnassigned ? (d.names || []) : (d.repos || []);
          list.slice(0, 8).forEach(function (r) {
            var label = isUnassigned
              ? (shorten(r.name) + (r.pods ? '（' + r.pods + ' 个）' : ''))
              : r.name;
            html += line(label, r.hours, false);
          });
          if (list.length > 8) {
            var restHours = list.slice(8).reduce(function (s, r) { return s + r.hours; }, 0);
            var restPods = list.slice(8).reduce(function (s, r) { return s + (r.pods || 0); }, 0);
            var restLabel = '其余 ' + (list.length - 8) + (isUnassigned ? ' 类任务' : ' 个仓库');
            if (isUnassigned && restPods) restLabel += '（' + restPods + ' 个）';
            html += line(restLabel, restHours, false);
          }
          return '<table style="border-collapse:collapse;font-size:12px;line-height:18px;' +
            'font-family:' + FONT + ';">' + html + '</table>';
        }
      },
      xAxis: {
        type: 'value',
        max: function (v) { return v.max * 1.16; },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
        splitLine: { lineStyle: { color: C.grid, width: 1 } }
      },
      yAxis: {
        type: 'category',
        data: rows.map(function (d) { return d.name; }),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: C.label, fontSize: 12, margin: 12 }
      },
      series: [{
        type: 'bar',
        barWidth: 15,
        itemStyle: { color: C.series1, borderRadius: [0, 4, 4, 0] },
        data: rows.map(function (d) {
          return { value: d.hours, itemStyle: { color: C.series1 } };
        }),
        label: {
          show: true,
          position: 'right',
          distance: 8,
          color: C.label,
          fontSize: 11,
          formatter: function (p) { return pct(p.value, cap); }
        },
        emphasis: { itemStyle: { color: C.accent2 } }
      }]
    };
  });

  /* ---------- 1d. 资源类型 × 小时 占用表 ----------
   * 行＝资源类型（机型），列＝所选时段内的每个小时；右上角按资源池筛选，默认全部。
   * 单元格＝占用率 +（占用卡时 / 总卡时），总卡时＝该机型在册卡数 × 该小时覆盖小时数。
   * 点单元格弹窗：该机型该小时已分配 / 未分配，以及各社区分别占了多少卡时。
   */
  var mhPool = '';
  var MH_VIEW = null;
  var MH_TOP_ORGS = 10;
  var mhModalCtx = null;
  var mhOrgOpen = {};
  /* 占用率热力色阶：[阈值, R, G, B]；50–60% 浅黄预警，之后逐步转橙、深红 */
  var MH_HEAT_STOPS = [
    [0.50, 255, 243, 191],
    [0.60, 255, 227, 133],
    [0.70, 255, 179, 64],
    [0.85, 203, 72, 26],
    [1.00, 128, 0, 16]
  ];

  function mhNum(v) {
    return fmt(Math.round(v * 10) / 10);
  }

  function mhHm(h) {
    return (h < 10 ? '0' : '') + h + ':00';
  }

  function mhDataOf(day) {
    var a = dayOf(day);
    var cov = (a && a.hour_coverage_seconds) || [];
    if (!mhPool) {
      return {
        cov: cov,
        rows: poolsOf(day).map(function (p) {
          return {
            name: p.name,
            cards: p.cards,
            byHour: p.byHour,
            orgs: (p.projects || []).map(function (x) {
              return { name: x.name, byHour: x.byHour, repos: x.repos || [], names: x.names || [] };
            })
          };
        })
      };
    }
    var c = null;
    clustersOf(day).forEach(function (x) { if (x.name === mhPool) { c = x; } });
    if (!c) { return { cov: cov, rows: [] }; }
    return {
      cov: (c.cov && c.cov.length) ? c.cov : cov,
      rows: c.models.map(function (m) {
        return { name: m.name, cards: m.cards, byHour: m.byHour, orgs: m.orgs };
      })
    };
  }

  function mhCapOf(row, cov, h) {
    return row.cards * ((cov[h] || 0) / 3600);
  }

  function renderModelHourTable(st) {
    var wrap = document.getElementById('model-hour-wrap');
    if (!wrap) { return; }
    var day = days[st.day];
    if (!dayOf(day)) {
      wrap.innerHTML = '<div class="mh-empty">当前周期内没有可展示的数据</div>';
      MH_VIEW = null;
      return;
    }
    var d = mhDataOf(day);
    /* 行序：按简称排序，npu-32（950 PR/DT）固定放最后一行 */
    var rows = d.rows.slice().sort(function (x, y) {
      var lx = x.name === 'npu-32' ? 1 : 0;
      var ly = y.name === 'npu-32' ? 1 : 0;
      if (lx !== ly) { return lx - ly; }
      return poolShort(x.name).localeCompare(poolShort(y.name));
    });
    if (!rows.length) {
      wrap.innerHTML = '<div class="mh-empty">该资源池在当前日期没有可展示的机型</div>';
      MH_VIEW = null;
      return;
    }
    var hours = [];
    for (var h = st.start; h < st.end; h++) { hours.push(h); }

    var html = '<table class="mh-table"><thead><tr>' +
      '<th class="mh-sticky mh-rowh">资源类型</th>';
    hours.forEach(function (hh) {
      html += '<th class="mh-h">' + mhHm(hh) + '</th>';
    });
    html += '</tr></thead><tbody>';
    rows.forEach(function (r, ri) {
      html += '<tr><th class="mh-sticky mh-rowh' + (modelNote(r.name) ? ' mdl-note' : '') +
        '" title="' + esc(modelNote(r.name) || modelName(r.name)) + '">' +
        esc(poolShort(r.name)) + modelFamilyTag(r.name) + '</th>';
      hours.forEach(function (hh) {
        var cap = mhCapOf(r, d.cov, hh);
        var used = r.byHour[hh] || 0;
        if (cap > 0 && used > cap) { used = cap; }
        if (!(cap > 0)) {
          html += '<td class="mh-cell mh-cell--na">—</td>';
          return;
        }
        var ratio = used / cap;
        /* <50%：蓝色热力；≥50%：浅黄（预警）→ 橙 → 深红，越高越红 */
        var bg;
        if (ratio < 0.5) {
          bg = 'rgba(9,105,218,' + (0.05 + ratio * 0.42).toFixed(3) + ')';
        } else {
          /* 50–60% 预警区保持浅黄，60% 之后才逐步加深 */
          var stops = MH_HEAT_STOPS;
          var si = 1;
          while (si < stops.length - 1 && ratio > stops[si][0]) { si++; }
          var s0 = stops[si - 1], s1 = stops[si];
          var span = s1[0] - s0[0];
          var t = span > 0 ? Math.min(1, (ratio - s0[0]) / span) : 0;
          bg = 'rgb(' + Math.round(s0[1] + (s1[1] - s0[1]) * t) + ',' +
            Math.round(s0[2] + (s1[2] - s0[2]) * t) + ',' +
            Math.round(s0[3] + (s1[3] - s0[3]) * t) + ')';
        }
        html += '<td class="mh-cell' + (ratio >= 0.85 ? ' mh-cell--hot' : '') +
          '" data-r="' + ri + '" data-h="' + hh + '" style="background:' + bg + '">' +
          '<b>' + (ratio * 100).toFixed(1) + '%</b>' +
          '<span class="mh-n">(' + mhNum(used) + '/' + mhNum(cap) + ')</span></td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table>';
    wrap.innerHTML = html;
    MH_VIEW = { day: day, rows: rows, cov: d.cov };
  }

  /* 弹窗打开期间锁住页面滚动：滚轮只作用于弹窗数据区，页面本身不滚 */
  var mhBodyLock = null;
  function lockPageScroll() {
    if (mhBodyLock) { return; }
    var sbw = window.innerWidth - document.documentElement.clientWidth;
    mhBodyLock = { overflow: document.body.style.overflow, pad: document.body.style.paddingRight };
    document.body.style.overflow = 'hidden';
    if (sbw > 0) { document.body.style.paddingRight = sbw + 'px'; }
  }
  function unlockPageScroll() {
    if (!mhBodyLock) { return; }
    document.body.style.overflow = mhBodyLock.overflow || '';
    document.body.style.paddingRight = mhBodyLock.pad || '';
    mhBodyLock = null;
  }

  function closeMhModal() {
    var m = document.getElementById('mh-modal');
    if (m) { m.hidden = true; }
    mhModalCtx = null;
    unlockPageScroll();
  }

  function openMhModal(ri, h) {
    var view = MH_VIEW;
    var modal = document.getElementById('mh-modal');
    var body = document.getElementById('mh-modal-body');
    if (!view || !modal || !body) { return; }
    var r = view.rows[ri];
    if (!r) { return; }
    var cap = mhCapOf(r, view.cov, h);
    if (!(cap > 0)) { return; }
    var used = r.byHour[h] || 0;
    if (used > cap) { used = cap; }
    var free = Math.max(0, cap - used);

    if (!mhModalCtx || mhModalCtx.ri !== ri || mhModalCtx.h !== h) { mhOrgOpen = {}; }
    mhModalCtx = { ri: ri, h: h };

    var orgs = (r.orgs || []).map(function (o) {
      return { name: o.name, hours: o.byHour[h] || 0, repos: o.repos || [], names: o.names || [] };
    }).filter(function (o) {
      return o.hours > 0.0005;
    }).sort(function (x, y) { return y.hours - x.hours; });
    var listed = orgs.slice(0, MH_TOP_ORGS);
    var rest = orgs.slice(MH_TOP_ORGS);
    var restH = rest.reduce(function (s, o) { return s + o.hours; }, 0);
    var sum = orgs.reduce(function (s, o) { return s + o.hours; }, 0);
    var gap = used - sum;
    /* 归档按 3 位小数舍入，社区合计与已分配可能差几百分之一卡时，补一行「其他」对齐 */
    if (gap > 0.01) {
      listed = listed.concat([{ name: '其他', hours: gap }]);
    }

    var share = function (v) { return (v / cap * 100).toFixed(1) + '%'; };
    /* 占比条：宽度＝占机型容量比例，与峰值表的时长条同一视觉 */
    var bar = function (v) {
      var p = cap > 0 ? Math.max(0, Math.min(1, v / cap)) : 0;
      return '<div class="peak-bar"><i style="width:' + (p * 100).toFixed(1) + '%"></i></div>';
    };
    /* 仓库卡时取该小时真实值，占比分母同为机型容量 */
    var reposAt = function (o) {
      return (o.repos || []).map(function (rp) {
        return { name: rp.name, hours: (rp.byHour && rp.byHour[h]) || 0 };
      }).filter(function (x) { return x.hours > 0.0005; })
        .sort(function (x, y) { return y.hours - x.hours; });
    };
    var repoChips = function (o) {
      var rs = reposAt(o);
      if (!rs.length) {
        return '<div class="peak-chips"><span class="peak-chip"><span>该小时没有仓库占用记录</span></span></div>';
      }
      var out = rs.slice(0, 12).map(function (x) {
        return '<span class="peak-chip mh-repo-chip"><b>' + esc(x.name) + '</b>' +
          '<span>' + mhNum(x.hours) + ' 卡时 · ' + share(x.hours) + '</span></span>';
      }).join('');
      var tail = rs.slice(12);
      if (tail.length) {
        var th = tail.reduce(function (s, x) { return s + x.hours; }, 0);
        out += '<span class="peak-chip"><span>其余 ' + tail.length + ' 个仓库 ' +
          mhNum(th) + ' 卡时 · ' + share(th) + '</span></span>';
      }
      return '<div class="peak-chips">' + out + '</div>';
    };
    /* 未归属：没有仓库，但按 env 名称家族聚成了任务，取该小时真实卡时 */
    var namesAt = function (o) {
      return (o.names || []).map(function (x) {
        return { name: x.name, hours: (x.byHour && x.byHour[h]) || 0, pods: x.pods || 0 };
      }).filter(function (x) { return x.hours > 0.0005; })
        .sort(function (x, y) { return y.hours - x.hours; });
    };
    var shortenName = function (s) { return s.length > 30 ? s.slice(0, 30) + '…' : s; };
    /* 与「项目卡时与占比」里未归属 hover 同口径：任务家族 + Pod 数 + 卡时/占比，只列最多的 10 种 */
    var taskChips = function (o) {
      var list = namesAt(o).slice(0, 10);
      return '<div class="peak-chips">' + list.map(function (x) {
        /* 名称超长会截断，title 挂全名，hover 可见 */
        return '<span class="peak-chip mh-repo-chip" title="' + esc(x.name) + '"><b>' +
          esc(shortenName(x.name)) +
          (x.pods ? '（' + x.pods + ' 个）' : '') + '</b>' +
          '<span>' + mhNum(x.hours) + ' 卡时 · ' + share(x.hours) + '</span></span>';
      }).join('') + '</div>';
    };
    /* 社区行：数字列带占比条，行尾箭头展开明细（仓库 / 未归属的任务聚集） */
    var orgRow = function (o) {
      var isUn = o.name === UNASSIGNED_NAME;
      var hasRepo = o.repos && o.repos.length > 0;
      var hasTask = isUn && namesAt(o).length > 0;
      var hasDetail = hasRepo || hasTask;
      var open = hasDetail && !!mhOrgOpen[o.name];
      var head = '<tr class="peak-row' + (open ? ' is-open' : '') + '"' +
        (hasDetail ? ' data-org="' + esc(o.name) + '"' : '') + '>' +
        '<td class="peak-mdl">' + esc(o.name) + '</td>' +
        '<td class="num"><span class="peak-val">' + mhNum(o.hours) + ' 卡时</span></td>' +
        '<td class="num"><span class="peak-val">' + share(o.hours) + '</span>' + bar(o.hours) + '</td>' +
        '<td class="mh-tbl__chev"><span class="mh-chev">' + (hasDetail ? '▸' : '') + '</span></td></tr>';
      if (!hasDetail) { return head; }
      var heading = hasTask ? '任务聚集明细 · 该小时卡时（Top 10）' : '仓库占用明细 · 该小时卡时';
      return head +
        '<tr class="peak-detail"><td colspan="4"><div class="peak-detail__inner">' +
        '<div><div class="peak-detail__h">' + heading + '</div>' +
        (hasTask ? taskChips(o) : repoChips(o)) + '</div>' +
        '</div></td></tr>';
    };
    body.innerHTML =
      '<div class="mh-m-head">' +
        '<div class="mh-m-title">' + esc(poolShort(r.name)) + ' · ' + mhHm(h) + '–' + mhHm(h + 1) +
          '<span>' + esc(mhPool ? clusterPoolName(mhPool) : '全部资源池') + '</span></div>' +
        '<div class="mh-m-sub">' + esc(view.day) +
          ' · 容量 <b>' + mhNum(cap) + ' 卡时</b>' +
          ' · 已分配 <b>' + mhNum(used) + ' 卡时</b>（' + share(used) + '）' +
          ' · 未分配 <b>' + mhNum(free) + ' 卡时</b>（' + share(free) + '）</div>' +
      '</div>' +
      '<div class="mh-m-scroll">' +
      '<table class="mh-tbl"><thead><tr>' +
        '<th>社区<span class="s">按该小时占用降序</span></th>' +
        '<th class="num">占用卡时<span class="s">该小时</span></th>' +
        '<th class="num">占比<span class="s">占机型容量</span></th>' +
        '<th class="mh-tbl__chev"></th>' +
      '</tr></thead><tbody>' +
        listed.map(orgRow).join('') +
        (rest.length
          ? '<tr class="mh-m-rest"><td>其余 ' + rest.length + ' 个社区</td>' +
            '<td class="num">' + mhNum(restH) + ' 卡时</td>' +
            '<td class="num">' + share(restH) + '</td><td></td></tr>'
          : '') +
      '</tbody></table></div>';
    modal.hidden = false;
    lockPageScroll();
  }

  (function wireMhTable() {
    var wrap = document.getElementById('model-hour-wrap');
    if (!wrap || !wrap.addEventListener) { return; }
    wrap.addEventListener('click', function (ev) {
      var node = ev.target;
      while (node && node !== wrap && !(node.getAttribute && node.getAttribute('data-h'))) {
        node = node.parentNode;
      }
      if (!node || node === wrap) { return; }
      openMhModal(parseInt(node.getAttribute('data-r'), 10), parseInt(node.getAttribute('data-h'), 10));
    });
  })();

  (function wireMhModal() {
    var modal = document.getElementById('mh-modal');
    if (!modal || !modal.addEventListener) { return; }
    modal.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t && t.getAttribute && t.getAttribute('data-close')) { closeMhModal(); return; }
      /* 社区行展开 / 收起仓库明细（同弹窗内保持展开状态，切换弹窗自动清空） */
      var node = t;
      while (node && node !== modal && !(node.getAttribute && node.getAttribute('data-org'))) {
        node = node.parentNode;
      }
      if (!node || node === modal) { return; }
      var org = node.getAttribute('data-org');
      if (!org || !mhModalCtx) { return; }
      mhOrgOpen[org] = !mhOrgOpen[org];
      /* 明细行始终渲染，仅切换 is-open 控制展开，避免整块重绘 */
      node.classList.toggle('is-open', !!mhOrgOpen[org]);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { closeMhModal(); }
    });
  })();

  /* ---------- 2. 已分配构成 ---------- */
  mount('chart-share', projects.length > 0, function (st) {
    /* 只看「已分配」：把挂不上社区的「未归属」剔掉，和下方口径文案一致 */
    var ranked = projects.filter(function (p) { return p.name !== UNASSIGNED_NAME; }).map(function (p) {
      return { name: p.name, value: sumWindow(slotData.byProject[p.name][st.day], st.start, st.end) };
    }).sort(function (a, b) { return b.value - a.value; });
    var attributed = ranked.reduce(function (sum, d) { return sum + d.value; }, 0);
    var top = ranked.slice(0, 4);
    var rest = ranked.slice(4);
    var restHours = rest.reduce(function (sum, d) { return sum + d.value; }, 0);
    var slices = top.map(function (d, i) {
      return { name: d.name, value: d.value, itemStyle: { color: [C.series1, C.series2, C.series3, C.series4][i] } };
    });
    slices.push({ name: '其余 ' + rest.length + ' 个项目', value: restHours, itemStyle: { color: C.other } });

    return {
      animation: false,
      textStyle: { fontFamily: FONT, color: C.ink },
      title: {
        text: fmt(attributed),
        subtext: '窗口已分配卡时',
        left: '32%',
        top: '43%',
        textAlign: 'center',
        textStyle: { color: C.ink, fontSize: 22, fontWeight: 600, fontFamily: FONT },
        subtextStyle: { color: C.label, fontSize: 11, fontFamily: FONT }
      },
      tooltip: {
        trigger: 'item',
        appendToBody: baseTooltip.appendToBody,
        backgroundColor: baseTooltip.backgroundColor,
        borderColor: baseTooltip.borderColor,
        borderWidth: baseTooltip.borderWidth,
        padding: baseTooltip.padding,
        extraCssText: baseTooltip.extraCssText,
        textStyle: baseTooltip.textStyle,
        formatter: function (p) {
          return '<strong>' + p.name + '</strong><br/>' +
            '卡时 ' + fmt(p.value) + '<br/>' +
            '占已分配 ' + p.percent + '%';
        }
      },
      legend: {
        orient: 'vertical',
        right: 4,
        top: 'middle',
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 12,
        textStyle: { color: C.label, fontSize: 11, fontFamily: FONT },
        formatter: function (name) {
          var hit = slices.filter(function (s) { return s.name === name; })[0];
          return name + '  ' + pct(hit ? hit.value : 0, attributed || 1);
        }
      },
      series: [{
        type: 'pie',
        radius: ['46%', '66%'],
        center: ['32%', '50%'],
        avoidLabelOverlap: true,
        padAngle: 1,
        itemStyle: { borderColor: token('--page-bg', '#FFFFFF'), borderWidth: 2, borderRadius: 3 },
        label: { show: false },
        labelLine: { show: false },
        data: slices
      }]
    };
  });

  /* ---------- 2.1 掉卡情况 ----------
   * 粒度＝接口实际返回的快照时刻（5 分钟一帧），不做小时聚合：
   *   折线  capacity_5min.total（同集群按最近一帧前向填充，缺帧不会假掉卡）
   *   柱    capacity_by_hour.changes 按事件精确时间（HH:MM）对齐到对应快照点
   * changes 每条 {t:"HH:MM", h, cluster, prev, cur, delta, nodes[{ip,prev,cur,delta}], node_more}
   * 掉卡红、加卡绿。注意：只看容量快照，不读 env.status —— rejected 的占位记录不该算成掉卡。
   */
  function capSeriesOf(dayLabel) {
    var a = dayOf(dayLabel);
    var cb = a && a.capacity_by_hour;
    return (cb && cb.total && cb.total.length) ? cb : null;
  }

  /* 是否有容量逐小时序列：优先用 index.js 的汇总标记（跨天「有一天有就画」），
     回落到当天已加载数据判断 */
  var HAS_CAP_SERIES = (IDX && typeof IDX.hasCapSeries === 'boolean')
    ? IDX.hasCapSeries
    : days.some(function (d) { return !!capSeriesOf(d); });

  function capChangesIn(cb, start, end) {
    return (cb && cb.changes ? cb.changes : []).filter(function (e) {
      return e.h >= start && e.h < end;
    });
  }

  mount('chart-card-delta', HAS_CAP_SERIES, function (st) {
    var cb = capSeriesOf(days[st.day]);
    var NEG = token('--chart-negative', '#FF4D4F');
    var POS = token('--chart-positive', '#52C41A');
    var s5 = cap5minOf(days[st.day]);
    var times = [], line = [], bars = [], byTime = {}, maxAbs = 0;

    if (!cb || !s5 || !s5.times) {
      return { animation: false, textStyle: { fontFamily: FONT, color: C.ink } };
    }

    /* 粒度＝接口实际返回的快照时刻（5 分钟一帧），不再按小时聚合 */
    for (var i = 0; i < s5.times.length; i++) {
      var hh = parseInt(s5.times[i].slice(0, 2), 10);
      if (hh < st.start || hh >= st.end) { continue; }
      times.push(s5.times[i]);
      line.push(s5.total[i] == null ? null : s5.total[i]);
      bars.push(null);
    }
    var idxOf = {};
    times.forEach(function (t, j) { idxOf[t] = j; });

    capChangesIn(cb, st.start, st.end).forEach(function (e) {
      var k = idxOf[e.t];
      if (k == null) { return; }
      bars[k] = (bars[k] || 0) + e.delta;
      (byTime[e.t] = byTime[e.t] || []).push(e);
      maxAbs = Math.max(maxAbs, Math.abs(bars[k]));
    });

    var barData = bars.map(function (v) {
      if (v === null || v === 0) { return null; }
      return { value: v, itemStyle: { color: v < 0 ? NEG : POS } };
    });

    /* 左轴不锁 0：卡数在 1400 上下，锁 0 会把 144→143 这种变化压成一条直线 */
    var vals = line.filter(function (v) { return v != null; });
    var lo = vals.length ? Math.min.apply(null, vals) : TOTAL_CARDS;
    var hi = vals.length ? Math.max.apply(null, vals) : TOTAL_CARDS;
    var padV = Math.max(2, Math.round((hi - lo) * 0.4));
    var mag = Math.max(1, maxAbs) * 2;

    return {
      animation: false,
      textStyle: { fontFamily: FONT, color: C.ink },
      grid: { left: 62, right: 58, top: 34, bottom: 26 },
      legend: {
        top: 0,
        left: 'center',
        itemWidth: 10,
        itemHeight: 8,
        itemGap: 14,
        textStyle: { color: C.label, fontSize: 11, fontFamily: FONT },
        data: ['在册卡数', '卡片增减']
      },
      tooltip: {
        trigger: 'axis',
        appendToBody: baseTooltip.appendToBody,
        backgroundColor: baseTooltip.backgroundColor,
        borderColor: baseTooltip.borderColor,
        borderWidth: baseTooltip.borderWidth,
        padding: baseTooltip.padding,
        extraCssText: baseTooltip.extraCssText,
        textStyle: baseTooltip.textStyle,
        axisPointer: { type: 'line', lineStyle: { color: C.grid, width: 1 } },
        formatter: function (ps) {
          var i = ps[0].dataIndex;
          var t = times[i];
          var html = '<strong>' + t + '</strong><br/>' +
            '在册卡数 ' + (line[i] == null ? '未采到' : fmt(line[i]) + ' 卡');
          var evs = byTime[t] || [];
          if (!evs.length) {
            html += '<br/><span style="color:' + C.label + '">该时刻无卡片增减</span>';
            return html;
          }
          evs.forEach(function (e) {
            var col = e.delta < 0 ? NEG : POS;
            html += '<div style="margin-top:6px">' +
              '<span style="color:' + col + ';font-weight:600">' +
              (e.delta > 0 ? '+' : '') + e.delta + ' 卡</span> ' +
              '<strong>' + esc(e.cluster) + '</strong> ' + e.prev + ' → ' + e.cur;
            e.nodes.forEach(function (n) {
              html += '<br/><span style="color:' + C.label + '">' + esc(n.ip) + ' ' +
                n.prev + ' → ' + n.cur + ' (' + (n.delta > 0 ? '+' : '') + n.delta + ')</span>';
            });
            if (e.node_more) {
              html += '<br/><span style="color:' + C.label + '">另有 ' + e.node_more + ' 台节点</span>';
            }
            html += '</div>';
          });
          return html;
        }
      },
      xAxis: {
        type: 'category',
        data: times,
        axisLine: { lineStyle: { color: C.grid } },
        axisTick: { show: false },
        /* 数据仍是 5 分钟快照点，刻度只每 2 小时标一个（整点、偶数小时） */
        axisLabel: {
          color: C.label,
          fontSize: 10,
          margin: 8,
          interval: function (idx, value) {
            var hh = parseInt(value.slice(0, 2), 10);
            return value.slice(3) === '00' && hh % 2 === 0;
          }
        }
      },
      yAxis: [
        {
          type: 'value',
          name: '在册卡数',
          nameTextStyle: { color: C.label, fontSize: 10, align: 'left' },
          min: Math.floor(lo - padV),
          max: Math.ceil(hi + padV),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: C.label, fontSize: 10 },
          splitLine: { lineStyle: { color: C.grid, width: 1, type: 'dashed' } }
        },
        {
          type: 'value',
          name: '增减',
          nameTextStyle: { color: C.label, fontSize: 10, align: 'right' },
          min: -mag,
          max: mag,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: C.label,
            fontSize: 10,
            formatter: function (v) { return v > 0 ? '+' + v : String(v); }
          },
          splitLine: { show: false }
        }
      ],
      series: [
        {
          name: '在册卡数',
          type: 'line',
          yAxisIndex: 0,
          step: 'end',
          symbol: 'circle',
          symbolSize: 5,
          showSymbol: false,
          connectNulls: false,
          lineStyle: { color: C.series1, width: 2 },
          itemStyle: { color: C.series1 },
          areaStyle: { color: C.series1, opacity: 0.06 },
          data: line
        },
        {
          name: '卡片增减',
          type: 'bar',
          yAxisIndex: 1,
          barMaxWidth: 26,
          data: barData,
          markLine: {
            silent: true,
            symbol: 'none',
            label: { show: false },
            lineStyle: { color: C.grid, width: 1 },
            data: [{ yAxis: 0 }]
          }
        }
      ]
    };
  });

  /* ---------- 2.2 各类 NPU 机型实时使用率（每 5 分钟） ----------
   * 数据源＝归档 capacity_5min（emit_archive_js.py 把各集群 _capacity.json 的 5 分钟
   * 快照按「时刻 × 机型」求和）：每个机型一条使用率折线，
   *   使用率 = 该机型当时占用卡数(used) / 在册卡数(cards)。
   * hover 只展示鼠标最近的那条线（zr mousemove → 找最近 series → 自绘 tooltip），
   * 除使用率外，再按当天的「机型×社区」卡时占比，把该机型此刻的占卡数拆到各社区：
   * 列出每个社区「占总卡的比例」与占卡数——占比分母是该机型的在册总卡数(cards)，
   * 不是已使用卡数(used)，所以各行占比之和＝该机型的使用率。归档只有整天的
   * 「机型×社区」卡时，没有逐 5 分钟的社区拆分，所以按当天占比分摊当下的瞬时占卡数。
   * 机型口径与下方「资源类型 × 小时占用」表一致（node_ip → npuModel）。 */
  var capUtil = function (u, c) { return c > 0 ? Math.round(u / c * 1000) / 10 : null; };

  /* 机型 → 当天的社区卡时占比列表（降序）。找不到该机型的社区明细时返回 null。 */
  function modelOrgMix(dayLabel, modelName) {
    if (!dayLabel) { return null; }
    var pool = null;
    poolsOf(dayLabel).forEach(function (p) { if (p.name === modelName) { pool = p; } });
    if (!pool || !pool.projects || !pool.projects.length) { return null; }
    var tot = pool.projects.reduce(function (s, x) { return s + (x.hours || 0); }, 0);
    if (!(tot > 0)) { return null; }
    return pool.projects.map(function (x) {
      return { name: x.name, share: (x.hours || 0) / tot };
    }).filter(function (o) { return o.share > 0; });
  }

  /* build 时挂上最新的 hover 上下文，供 zr mousemove 处理器读取；key 用于去重 */
  var capHover = null;
  /* 自绘 tooltip 元素（pointer-events:none，不会被光标压住，避免 ECharts 自带的
     item tooltip 被程序化 showTip 唤起后又被自身鼠标逻辑收掉、hover 一闪就没） */
  var capTipEl = null;

  function cap5minOf(dayLabel) {
    var a = dayOf(dayLabel);
    var s = a && a.capacity_5min;
    return (s && s.times && s.times.length) ? s : null;
  }

  /* 某机型逐 5 分钟的在册卡数（capacity_5min 快照）：掉卡会让它随时间变化，
     汇总表用它算「总卡数区间 / 总卡时」，时序图 hover 与明细表用它展示该时刻的具体卡数。 */
  function cap5minCardsOf(dayLabel, modelName) {
    var s = cap5minOf(dayLabel);
    if (!s || !s.models) { return null; }
    for (var i = 0; i < s.models.length; i++) {
      if (s.models[i].name === modelName) { return s.models[i].cards || null; }
    }
    return null;
  }

  var HAS_CAP_5MIN = (IDX && typeof IDX.hasCap5min === 'boolean')
    ? IDX.hasCap5min
    : days.some(function (d) { return !!cap5minOf(d); });

  /* 「资源类型」下拉筛选：默认选中第一个具体机型（跳过「全部」）；选中某机型时该图只画这一条线。
     选项由归档里出现过的机型名动态生成，不写死名单；统一按机型简称排序，
     与色卡 / 图例 / Runner 机型图保持同一套顺序。
     机型并集取 index.js 的 IDX.capModels（各天 capacity_5min.models 名的并集，按天升序首次出现）。 */
  var cap5minPick = '全部';
  var CAP_MODELS = (function () {
    var out;
    if (IDX && IDX.capModels && IDX.capModels.length) {
      out = IDX.capModels.slice();
    } else {
      var seen = {}, acc = [];
      days.forEach(function (d) {
        var s = cap5minOf(d);
        if (!s) { return; }
        s.models.forEach(function (m) {
          if (seen[m.name]) { return; }
          seen[m.name] = 1; acc.push(m.name);
        });
      });
      out = acc;
    }
    out.sort(function (a, b) { return poolShort(a).localeCompare(poolShort(b)); });
    return out;
  })();

  var capChart = mount('chart-cap-5min', HAS_CAP_5MIN, function (st) {
    capHover = null;
    if (capTipEl) { capTipEl.style.display = 'none'; }
    var s = cap5minOf(days[st.day]);
    if (!s) {
      return { animation: false, textStyle: { fontFamily: FONT, color: C.ink } };
    }
    /* 只保留所选时段内的帧（与顶部「日期＋时段」联动） */
    var keep = [];
    for (var i = 0; i < s.times.length; i++) {
      var h = parseInt(s.times[i].slice(0, 2), 10);
      if (h >= st.start && h < st.end) { keep.push(i); }
    }
    if (!keep.length) {
      return {
        animation: false, textStyle: { fontFamily: FONT, color: C.ink },
        title: {
          text: '当前时段没有容量快照', left: 'center', top: 'middle',
          textStyle: { color: C.label, fontSize: 13, fontWeight: 'normal', fontFamily: FONT }
        }
      };
    }
    var pick = function (arr) { return keep.map(function (i) { return arr[i]; }); };
    var times = pick(s.times);
    var colorOf = modelColorOf();
    var util = capUtil;
    /* 只留有实际占用的机型（无占用自然不显示）；图例上显示的是机型简称，故按简称排序 */
    var models = s.models.map(function (m) {
      return {
        name: m.name,
        color: colorOf[m.name] || C.other,
        cards: pick(m.cards),
        used: pick(m.used),
        sum: keep.reduce(function (a, i) { return a + m.used[i]; }, 0)
      };
    }).filter(function (m) { return m.sum > 0.5; })
      .sort(function (a, b) { return poolShort(a.name).localeCompare(poolShort(b.name)); });
    if (cap5minPick !== '全部') {
      models = models.filter(function (m) { return m.name === cap5minPick; });
    }
    if (!models.length) {
      return {
        animation: false, textStyle: { fontFamily: FONT, color: C.ink },
        title: {
          text: (cap5minPick === '全部' ? '当前时段没有机型占用数据'
                                        : cap5minPick + ' 在此时段没有占用数据'),
          left: 'center', top: 'middle',
          textStyle: { color: C.label, fontSize: 13, fontWeight: 'normal', fontFamily: FONT }
        }
      };
    }
    capHover = { models: models, times: times, dayLabel: days[st.day], key: '', html: null };

    var series = models.map(function (m) {
      return {
        name: m.name, type: 'line', symbol: 'none', smooth: false,
        lineStyle: { color: m.color, width: 2 }, itemStyle: { color: m.color },
        emphasis: { focus: 'series' },
        data: m.cards.map(function (c, k) { return util(m.used[k], c); })
      };
    });

    var cellL = 'padding:0 14px 2px 0;white-space:nowrap;border-bottom:none';
    var cellR = 'padding:0 0 2px 0;text-align:right;white-space:nowrap;border-bottom:none';
    var short = function (n) { return poolShort(n); };
    /* 自绘 tooltip 的正文：单机型使用率 + 该机型各社区占比/占卡数 */
    var capTipHtml = function (si, idx) {
      var m = models[si] || models[0];
      if (!m) { return ''; }
      var used = m.used[idx] || 0;
      var cards = m.cards[idx] || 0;
      var uv = util(used, cards);
      var dot = function (color) {
        return '<i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' +
          color + ';margin-right:6px;vertical-align:middle"></i>';
      };
      var row = function (label, dotside, text) {
        return '<tr><td style="' + cellL + '">' + dotside + label + '</td>' +
          '<td style="' + cellR + '">' + text + '</td></tr>';
      };
      var html = row(esc(short(m.name)), dot(m.color),
        (uv === null ? '—' : uv + '%') +
        ' <span style="color:' + C.label + '">(' + fmt(used) + '/' + fmt(cards) + ')</span>');
      /* 社区拆分：归档只有整天「机型×社区」卡时，按当天占比把该机型此刻的占卡数分摊到各社区。
         社区占比＝该社区分摊到的卡数 ÷ 该机型在册总卡数（相对总卡，而不是相对已使用）；
         因此各行占比之和＝该机型的使用率。 */
      var mix = modelOrgMix(capHover.dayLabel, m.name);
      if (mix && mix.length && used > 0) {
        html += '<tr><td colspan="2" style="padding:3px 0 5px 0;border-bottom:1px solid ' +
          C.border + '"></td></tr>';
        html += row('<span style="color:' + C.label + '">各社区占总卡</span>', '', '');
        var pctOf = function (frac) {
          return cards > 0 ? (frac * used / cards * 100) : 0;
        };
        var top = mix.slice(0, 8);
        top.forEach(function (o) {
          html += row(esc(o.name), '',
            pctOf(o.share).toFixed(1) + '% · ' + fmt(Math.round(o.share * used)) + ' 卡');
        });
        if (mix.length > top.length) {
          var rest = mix.slice(top.length).reduce(function (a, o) { return a + o.share; }, 0);
          html += row('其余 ' + (mix.length - top.length) + ' 个社区', '',
            pctOf(rest).toFixed(1) + '% · ' + fmt(Math.round(rest * used)) + ' 卡');
        }
      }
      return '<div style="margin-bottom:4px;font-size:11px;color:' + C.label + '">' +
        esc(times[idx]) + ' · ' + esc(short(m.name)) + '</div>' +
        (modelNote(m.name)
          ? '<div style="margin:-2px 0 5px;font-size:11px;color:' + C.label + '">' + esc(modelNote(m.name)) + '</div>'
          : '') +
        '<table style="border-collapse:collapse;font-size:12px;line-height:18px;' +
        'font-family:' + FONT + ';">' + html + '</table>';
    };
    capHover.html = capTipHtml;
    return {
      animation: false,
      textStyle: { fontFamily: FONT, color: C.ink },
      grid: { left: 8, right: 22, top: 30, bottom: 4, containLabel: true },
      legend: {
        type: 'scroll', top: 0, left: 'center', icon: 'roundRect',
        itemWidth: 12, itemHeight: 3, itemGap: 12,
        textStyle: { color: C.label, fontSize: 11, fontFamily: FONT },
        formatter: short
      },
      /* tooltip 由下方自绘（capTipEl），这里关掉 ECharts 自带 tooltip，避免它自己的
         鼠标逻辑把程序化唤起的提示收掉，造成 hover 一闪就没 */
      tooltip: { show: false },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: times,
        axisLine: { lineStyle: { color: C.grid } },
        axisTick: { show: false },
        axisLabel: {
          color: C.label, fontSize: 11, margin: 8,
          /* 每整点标一次（HH:00），其余留白，避免 288 个点把轴挤满 */
          interval: function (idx, val) { return String(val).slice(3) === '00'; }
        }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: C.label, fontSize: 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: C.grid, width: 1, type: 'dashed' } }
      },
      series: series
    };
  });

  /* 曲线本身没有 symbol，trigger:'item' 不会自己触发；用 zrender 的 mousemove 找最近的一条线，
     再用自绘 tooltip 只展示那一条——即「hover 哪条显示哪条」。 */
  if (capChart && capChart.getZr) {
    (function () {
      var zr = capChart.getZr();
      /* 自绘 tooltip：pointer-events:none，绝不会被光标压住或被 ECharts 收掉 */
      var tip = document.createElement('div');
      tip.style.cssText = 'position:fixed;left:0;top:0;z-index:9999;display:none;' +
        'pointer-events:none;box-sizing:border-box;min-width:120px;' +
        'background:' + baseTooltip.backgroundColor + ';' +
        'border:' + baseTooltip.borderWidth + 'px solid ' + baseTooltip.borderColor + ';' +
        'padding:' + baseTooltip.padding[0] + 'px ' + baseTooltip.padding[1] + 'px;' +
        'color:' + baseTooltip.textStyle.color + ';' +
        'font-size:' + baseTooltip.textStyle.fontSize + 'px;' +
        'font-family:' + FONT + ';' + baseTooltip.extraCssText;
      document.body.appendChild(tip);
      capTipEl = tip;
      var hide = function () {
        if (capHover) { capHover.key = ''; }
        tip.style.display = 'none';
        capChart.dispatchAction({ type: 'downplay' });
      };
      zr.on('mousemove', function (e) {
        if (!capHover || !capHover.models.length || !capHover.html) { return; }
        var px = (e.offsetX != null) ? e.offsetX : e.zrX;
        var py = (e.offsetY != null) ? e.offsetY : e.zrY;
        var xy;
        try { xy = capChart.convertFromPixel({ gridIndex: 0 }, [px, py]); }
        catch (err) { return; }
        if (!xy) { return; }
        var idx = (typeof xy[0] === 'number')
          ? Math.round(xy[0]) : capHover.times.indexOf(xy[0]);
        var n = capHover.models[0].cards.length;
        if (!(idx >= 0 && idx < n)) { hide(); return; }
        var yv = xy[1];
        var best = -1, bestD = Infinity;
        for (var si = 0; si < capHover.models.length; si++) {
          var u = capUtil(capHover.models[si].used[idx] || 0, capHover.models[si].cards[idx] || 0);
          if (u == null) { continue; }
          var d = Math.abs(u - yv);
          if (d < bestD) { bestD = d; best = si; }
        }
        if (best < 0) { hide(); return; }
        var key = best + '|' + idx;
        if (key !== capHover.key) {
          capHover.key = key;
          tip.innerHTML = capHover.html(best, idx);
          capChart.dispatchAction({ type: 'downplay' });
          capChart.dispatchAction({ type: 'highlight', seriesIndex: best, dataIndex: idx });
        }
        /* 定位：默认贴光标右下，越界翻到另一侧；用画布 rect 换算到视口坐标 */
        tip.style.display = 'block';
        var rect = capChart.getDom().getBoundingClientRect();
        var cx = rect.left + px, cy = rect.top + py;
        var tw = tip.offsetWidth, th = tip.offsetHeight;
        var tx = cx + 14, ty = cy + 14;
        if (tx + tw > window.innerWidth - 4) { tx = cx - tw - 14; }
        if (ty + th > window.innerHeight - 4) { ty = cy - th - 14; }
        tip.style.left = Math.max(4, tx) + 'px';
        tip.style.top = Math.max(4, ty) + 'px';
      });
      zr.on('globalout', hide);
    })();
  }

  /* ---------- 3. 每日同窗口卡时结构：按指令停做 ----------
   * 单日口径下「每日」只剩一天，这一段留着也只是把一根柱子画出来，先整段下线。
   * 注意 trendAttributed / trendUnattributed 不能一起删：下面的分时引擎用它们
   * 对齐「天 → 小时」的列合计，删掉热力图会失去约束。
   */

  /* ---------- 4. 时段热力图（单日 × 24 小时） ----------
   * 构造方式：先用「项目 × 天」整型矩阵对齐两个边际（行＝项目区间总量，列＝每日合计），
   * 再用最大余数法把每个格子切成 24 个小时，从而保证
   *   小时合计 = 每日合计 = 区间总量，任何口径切换都不会出现数字打架。
   */
  var HOURS = 24;
  /* 每小时容量 = 13 集群总卡数 × 1 小时 = 1,406 卡时
     （旧口径是 TOTAL_CAPACITY / 天数 / 24，对 5 分钟快照做积分） */
  var SLOT_CAP = TOTAL_CARDS; // 每小时容量 1,406 卡时

  /* 社区不再有「形态表」：社区列表与每小时用量全部来自归档，没有出现过的社区不参与渲染。
     （原先还有一套「资源池时段形态 + 整数矩阵摊分」的合成回退，只服务于 15 天全量矩阵；
       页面改成按天加载后矩阵按天重算，那套合成逻辑已经没有任何调用方，随之下线。） */

  /* ---------- 社区 × 小时矩阵（按天）----------
   * 页面改成按天加载后，这里不再预置「15 天 × 24 小时」的大矩阵：
   * 外层仍按 days 下标存放，但只填「当前这一天」，其余天留空位（调用方只按 st.day 取，
   * 取不到时 sumWindow 按 0 处理）。切天时由 reset(dayIdx) 补算那一行。
   * 社区维度直接用归档里的 by_hour（每小时真实卡时），不按合成形状摊分，
   * 也不补「未分配 runner」行 —— 没有归属信息的 pod 已在归档里落成「未归属」社区，补行会双计。
   */
  var slotData = (function () {
    var byProject = {};
    var total = [];

    function zeroRow() {
      var r = [];
      for (var h = 0; h < HOURS; h++) { r.push(0); }
      return r;
    }

    /* 重算第 di 天：社区分时矩阵 + 每小时整体占用（各社区之和，社区维热力图的分母） */
    function fill(di) {
      if (di < 0 || di >= days.length) { return; }
      var src = {};
      projectsOf(days[di]).forEach(function (q) { src[q.name] = q; });
      var row = zeroRow();
      projects.forEach(function (p) {
        var q = src[p.name];
        var cells = zeroRow();
        if (q) {
          for (var h = 0; h < HOURS; h++) {
            cells[h] = typeof q.byHour[h] === 'number' ? q.byHour[h] : 0;
            row[h] += cells[h];
          }
        }
        if (!byProject[p.name]) { byProject[p.name] = []; }
        byProject[p.name][di] = cells;
      });
      total[di] = row;
    }

    /* 启动时先算默认那一天（index.html 已在解析期同步插入该天日包）；
       其余天在切过去时由 reset() 补 */
    (function () {
      var boot = (typeof window !== 'undefined' && window.RESOURCE_BOOT_DAY) || '';
      var bi = days.indexOf(boot);
      fill(bi >= 0 ? bi : days.length - 1);
    })();

    return {
      days: days,
      hours: HOURS,
      total: total,
      byProject: byProject,
      reset: fill
    };
  })();

  (function () {

    var dateEl = document.getElementById('slot-date');
    var hoursEl = document.getElementById('hour-range');
    var hourLabelEl = document.getElementById('hour-range-label');
    var hourResetEl = document.getElementById('hour-reset');

    /* ---------- 日期控件：min＝最早归档日，max＝最新归档日，默认落在「当天」 ---------- */
    var TODAY = (function () {
      var t = new Date();
      return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
    })();

    /* 日期控件当前值对应的天数下标；选到窗口外就落到最新一天 */
    function curDayIdx() {
      var v = dateEl && dateEl.value ? dateEl.value : '';
      for (var i = 0; i < days.length; i++) { if (days[i] === v) { return i; } }
      return days.length - 1;
    }

    (function initDate() {
      if (!dateEl || !days.length) { return; }
      dateEl.min = days[0];
      dateEl.max = days[days.length - 1];
      /* 默认选「当天」；当天没有归档时落到最新一天 */
      dateEl.value = days.indexOf(TODAY) >= 0 ? TODAY : days[days.length - 1];
    })();

    /* ---------- 每天的可选小时区间 [lo, hi) ----------
     * lo＝第一个采到数据的小时（采集从这时才开始），hi＝最后一个采到数据的小时 + 1；
     * 当天再把 hi 收到「已经走完的整点」：16:10 时最多看到 16:00，16–17 这段不给选。
     * 该天完全没有归档时退回 0–24。 */
    function hourBounds(idx) {
      var a = dayOf(days[idx]);
      /* 该天日包还没取回来时，用 index.js 里预算的覆盖秒数（IDX.coverage）顶上，
         切天时控件范围不会先闪一下 0–24 */
      var cov = (a && a.hour_coverage_seconds) ||
        (IDX && IDX.coverage && IDX.coverage[days[idx]]) || [];
      var lo = -1, hi = -1, h;
      for (h = 0; h < HOURS; h++) {
        if ((cov[h] || 0) > 0) {
          if (lo < 0) { lo = h; }
          hi = h;
        }
      }
      if (lo < 0) { lo = 0; hi = HOURS; } else { hi += 1; }
      /* 当天：上界＝当前整点（这个小时还没走完，不算可选），默认选择＝这段可选区间的全部 */
      if (days[idx] === TODAY) {
        var nowH = new Date().getHours();
        if (nowH < hi) { hi = nowH; }
      }
      if (hi <= lo) { hi = Math.min(HOURS, lo + 1); }
      return { lo: lo, hi: hi };
    }

    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function hhmm(h) { return pad(h) + ':00'; }

    /* ---------- 时段选择：24 个小时格子 ----------
     * 交互照日期区间来：第一次点＝起点，第二次点＝终点（含该小时），选中段标浅蓝；
     * 起点定了之后鼠标划过会预览整段；「重置」回到该天默认区间（采集起 → 现在）。
     * 状态只有 sel.start / sel.end 两个整数（左闭右开），windowState() 从这里读。
     * 可点范围由 hourBounds() 决定：采集没覆盖的小时直接禁用、不上色。
     */
    var initBounds = hourBounds(curDayIdx());
    var sel = { start: initBounds.lo, end: initBounds.hi };
    var anchor = null;   /* 已点了起点、正在等终点 */
    var hoverH = null;   /* 预览用：鼠标当前所在小时 */

    function paintHours() {
      if (!hoursEl) { return; }
      var b = hourBounds(curDayIdx());
      var lo = sel.start, hi = sel.end;
      if (anchor !== null && hoverH !== null) {
        lo = Math.min(anchor, hoverH);
        hi = Math.max(anchor, hoverH) + 1;
      }
      var cells = hoursEl.children;
      for (var h = 0; h < cells.length; h++) {
        var c = cells[h];
        var off = h < b.lo || h >= b.hi;
        var inR = !off && h >= lo && h < hi;
        c.className = 'hourbar__cell' + (off ? ' is-off' : '') + (inR ? ' is-in' : '') +
          (inR && (h === lo || h === hi - 1) ? ' is-edge' : '');
        c.disabled = off;
        c.setAttribute('aria-pressed', inR ? 'true' : 'false');
        c.title = hhmm(h) + ' – ' + hhmm(h + 1) + (off ? '（不在采集范围）' : '');
      }
      if (hourLabelEl) {
        hourLabelEl.textContent = anchor !== null
          ? '再点终点小时（当前起点 ' + hhmm(anchor) + '）'
          : hhmm(sel.start) + '–' + hhmm(sel.end) + ' · ' + (sel.end - sel.start) + ' 小时';
      }
    }

    /* 日期变了：按新的一天重算可选区间。
     * reset=true（切换日期/初始化）时，默认选中该天「全部可选时段」[lo, hi)；
     * reset=false（用户点了小时格子）时，只把越界的选择收回来，保留用户的选择。 */
    function syncHours(reset) {
      var b = hourBounds(curDayIdx());
      if (reset) {
        sel.start = b.lo;
        sel.end = b.hi;
      } else {
        if (sel.start < b.lo) { sel.start = b.lo; }
        if (sel.end > b.hi) { sel.end = b.hi; }
        if (sel.end <= sel.start) { sel.start = b.lo; sel.end = b.hi; }
      }
      anchor = null;
      hoverH = null;
      paintHours();
    }

    function commitRange(s, e) {
      var b = hourBounds(curDayIdx());
      s = Math.max(b.lo, Math.min(b.hi - 1, s));
      e = Math.max(b.lo + 1, Math.min(b.hi, e));
      if (e <= s) { return; }
      sel.start = s;
      sel.end = e;
      anchor = null;
      hoverH = null;
      paintHours();
      onChange();
    }

    (function buildHours() {
      if (!hoursEl) { return; }
      var html = [];
      for (var h = 0; h < HOURS; h++) {
        html.push('<button class="hourbar__cell" type="button" data-hour="' + h +
          '" title="' + hhmm(h) + ' – ' + hhmm(h + 1) + '" aria-pressed="false">' + h + '</button>');
      }
      hoursEl.innerHTML = html.join('');

      hoursEl.addEventListener('click', function (ev) {
        if (ev.target && ev.target.disabled) { return; }
        var v = ev.target && ev.target.getAttribute ? ev.target.getAttribute('data-hour') : null;
        if (v === null) { return; }
        var h = parseInt(v, 10);
        if (isNaN(h)) { return; }
        if (anchor === null) {          /* 第一次点：记起点，等终点 */
          anchor = h;
          hoverH = h;
          paintHours();
          return;
        }
        commitRange(Math.min(anchor, h), Math.max(anchor, h) + 1);
      });

      hoursEl.addEventListener('mouseover', function (ev) {
        if (anchor === null) { return; }
        if (ev.target && ev.target.disabled) { return; }
        var v = ev.target && ev.target.getAttribute ? ev.target.getAttribute('data-hour') : null;
        if (v === null) { return; }
        var h = parseInt(v, 10);
        if (isNaN(h) || h === hoverH) { return; }
        hoverH = h;
        paintHours();
      });

      hoursEl.addEventListener('mouseleave', function () {
        if (anchor === null) { return; }
        hoverH = anchor;
        paintHours();
      });

      if (hourResetEl) {
        hourResetEl.addEventListener('click', function () {
          var b = hourBounds(curDayIdx());
          commitRange(b.lo, b.hi);
        });
      }
      paintHours();
    })();

    var dayIndex = {};
    days.forEach(function (d, i) { dayIndex[d] = i; });

    function pickDay() {
      var value = dateEl && dateEl.value ? dateEl.value : '';
      var idx = dayIndex[value];
      if (idx === undefined) {
        /* 选到窗口外就回落到最新一天，并把控件值改回来，
           否则会出现「控件显示某天、图上画的是另一天」的错位 */
        idx = days.length - 1;
        if (dateEl) { dateEl.value = days[idx]; }
      }
      return idx;
    }

    /* 当前激活的 Tab：resource＝资源运营（全天口径），queue＝Runner 排队（保留时段筛选） */
    function activeTab() {
      var t = document.querySelector('#global-tabs .tab.is-active');
      return t ? t.getAttribute('data-tab') : 'resource';
    }

    /* 读一次控件状态：日期 → 第几天，起止小时 → 窗口 */
    function windowState() {
      var day = pickDay();
      /* 资源运营页不再提供时段选择，整页数据固定按全天 00:00–24:00 计算 */
      if (activeTab() === 'resource') {
        return { day: day, start: 0, end: HOURS, span: HOURS, archive: dayOf(days[day]) };
      }
      var b = hourBounds(day);
      var s = sel.start;
      var e = sel.end;
      if (isNaN(s) || s < b.lo) { s = b.lo; }
      if (isNaN(e) || e > b.hi) { e = b.hi; }
      if (e <= s) { e = Math.min(b.hi, s + 1); }
      return {
        day: day,
        start: s,
        end: e,
        span: e - s,
        archive: dayOf(days[day])
      };
    }

    function dayLabel(st) {
      return dateEl && dateEl.value ? dateEl.value : days[st.day];
    }

    /* 页面上写死的数字都改成占位节点，随筛选重写：一处改动，图表与文案同步 */
    function setText(id, text) {
      var node = document.getElementById(id);
      if (node) { node.textContent = text; }
    }

    function windowTag(st) {
      return days[st.day] + ' ' + (st.span === HOURS ? '全天' : hhmm(st.start) + '–' + hhmm(st.end));
    }

    /* 真实归档的窗口口径：容量 = Σ卡数 × 实际覆盖小时数（不是筛选出来的整时段），
       占用 = 该窗口内各小时卡时之和。没采到的小时既不进分子也不进分母，
       所以「刚采了半小时」时 KPI 也不会被 24 小时的分母稀释成 3% */
    function archiveWindow(st) {
      return archiveWindowOf(st.archive, st.start, st.end);
    }

    function updateCopy(st) {
      /* 有归档就用归档口径：KPI 不能因为图表改动而回到构造值 */
      var real = archiveWindow(st);
      var cap = real ? real.cap : SLOT_CAP * st.span;
      var pcap = cap;      /* 排名分母＝该窗口真实容量卡时（Σ卡数 × 实际覆盖小时） */
      var tag = windowTag(st);

      setText('range-projects', tag);
      setText('den-projects', fmt(Math.round(pcap)));
      setText('range-model-hour', tag);
      setText('range-card-delta', tag);
      setText('range-cap-5min', tag);

      /* 社区（项目）维度：全部来自归档 projects[]，该窗口卡时 > 0 才进榜 */
      var ranked = projects.map(function (p) {
        return { name: p.name, hours: sumWindow(slotData.byProject[p.name][st.day], st.start, st.end) };
      }).filter(function (d) {
        return d.hours > 0;
      }).sort(function (a, b) { return b.hours - a.hours; });
      /* 已分配＝挂得上社区（有 organization / 仓库首段）的卡时；
         「未归属」是采到但挂不上社区的，归入未分配，不进已分配构成环 */
      var allHours = ranked.reduce(function (s, d) { return s + d.hours; }, 0);
      var unHours = ranked.reduce(function (s, d) {
        return s + (d.name === UNASSIGNED_NAME ? d.hours : 0);
      }, 0);
      var attributed = Math.max(0, allHours - unHours);
      var alloc = ranked.filter(function (d) { return d.name !== UNASSIGNED_NAME; });
      var top4 = alloc.slice(0, 4).reduce(function (s, d) { return s + d.hours; }, 0);
      var restN = Math.max(0, alloc.length - 4);
      var restHours = Math.max(0, attributed - top4);

      setText('tk-p-one', ranked.length ? ranked[0].name : '—');
      setText('tk-p-top', pct(ranked.length ? ranked[0].hours : 0, pcap || 1));
      setText('tk-p-four', pct(top4, pcap || 1));
      setText('tk-p-rest-n', String(restN));
      setText('tk-p-rest', pct(restHours, pcap || 1));
      setText('tk-s-four', pct(top4, attributed || 1));
      setText('tk-s-rest-n', String(restN));
      setText('tk-s-rest', pct(restHours, attributed || 1));

      /* KPI 两卡（整体卡时 / Pod 占用）：与图表同源同窗口。
         分母＝Σ卡数 × 实际覆盖小时数、占用＝窗口内卡时之和（见 archiveWindow） */
      var occupied = real ? real.occupied : sumWindow(slotData.total[st.day], st.start, st.end);

      setText('kpi-cards', fmt(real ? real.cards : SLOT_CAP));
      setText('kpi-cap', fmt(Math.round(cap)));
      setText('kpi-hours', real ? String(Math.round(real.hours * 100) / 100) : String(st.span));
      setText('kpi-occupied', fmt(Math.round(occupied)));
      setText('kpi-util', pct(occupied, cap || 1));
    }

    /* ---------- 明细表：社区 × 窗口 ----------
     * 行＝归档 projects[] 里真实出现过的社区（organization 原值），出现几个列几个，没出现的没有行；
     * 卡时与排名图、KPI 用同一个窗口求和，不另算一套。
     * tfoot 只合计「已分配」：「未归属」单独列一行（它是采到但挂不上社区的量），
     * 不计入已分配合计，否则会把挂不上社区的部分算成社区用量。 */
    function esc(s) {
      return String(s).replace(/[&<>"]/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
      });
    }

    function dec(n) {
      return Number(n).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    }

    /* 卡时/Pod 常落在 1 以下（短任务多），小于 10 时给两位小数，否则 0.0 会把差异抹平 */
    function rate(v) {
      return v >= 10 ? dec(v) : v.toFixed(2);
    }

    /* 占比格子：数字 + 一条 48px 的迷你条，条宽就是占比本身（超过 100% 截断到 100%） */
    function shareCell(value, whole) {
      var p = whole > 0 ? value / whole * 100 : 0;
      return '<span class="share-cell"><span class="metric">' + p.toFixed(1) + '%</span>' +
        '<span class="share-track"><i style="width:' +
        Math.max(0, Math.min(100, p)).toFixed(1) + '%"></i></span></span>';
    }

    function renderDetail(st) {
      var tbody = document.getElementById('detail-rows');
      if (!tbody) { return; }

      var real = archiveWindow(st);
      var cap = real && real.cap > 0 ? real.cap : SLOT_CAP * st.span;
      var when = st.span === HOURS ? '全天' : hhmm(st.start) + '–' + hhmm(st.end);

      var rows = projects.map(function (p) {
        var hours = sumWindow(slotData.byProject[p.name][st.day], st.start, st.end);
        /* 与排名图 tooltip 同口径：取该社区当天的归档记录（Pod / 主仓库都按当天算） */
        var rec = dayProjectOf(st.day, p.name);
        var dayHours = rec ? rec.hours : 0;
        /* Pod 数按卡时同比缩放，与排名图 tooltip 用同一算法 */
        var pods = (rec && dayHours > 0 && hours > 0)
          ? Math.max(0, Math.round((rec.pods || 0) * hours / dayHours))
          : 0;
        var repos = rec && rec.repos ? rec.repos : [];
        return {
          name: p.name,
          hours: hours,
          pods: pods,
          repo: repos.length ? repos[0].name : '—',
          unassigned: p.name === UNASSIGNED_NAME
        };
      }).filter(function (d) {
        return d.hours > 0;
      }).sort(function (a, b) { return b.hours - a.hours; });

      var attributed = rows.reduce(function (s, d) { return s + (d.unassigned ? 0 : d.hours); }, 0);
      var sumPods = rows.reduce(function (s, d) { return s + (d.unassigned ? 0 : d.pods); }, 0);
      var unHours = rows.reduce(function (s, d) { return s + (d.unassigned ? d.hours : 0); }, 0);
      var realN = rows.filter(function (d) { return !d.unassigned; }).length;

      /* 标题只数「真社区」：「未归属」是兜底行，不算一个社区 */
      setText('detail-title', realN + ' 个社区卡时明细（' + dayLabel(st) + ' ' + when + '）');

      tbody.innerHTML = rows.map(function (d) {
        return '<tr>' +
          '<td class="prj">' + esc(d.name) + '</td>' +
          '<td class="num">' + dec(d.hours) + '</td>' +
          '<td class="num">' + shareCell(d.hours, cap) + '</td>' +
          '<td class="num col-opt">' + (d.unassigned ? '—' : shareCell(d.hours, attributed)) + '</td>' +
          '<td class="num col-opt">' + fmt(d.pods) + '</td>' +
          '<td class="num col-opt">' + (d.pods > 0 ? rate(d.hours / d.pods) : '—') + '</td>' +
          '<td class="num col-opt">—</td>' +
          '<td class="col-opt"><span class="repo">' + esc(d.repo) + '</span></td>' +
          '</tr>';
      }).join('');

      setText('detail-sum-label', '合计（已分配 ' + rows.filter(function (d) { return !d.unassigned; }).length + ' 个社区）');
      setText('detail-sum-hours', dec(attributed));
      setText('detail-sum-share', pct(attributed, cap || 1));
      setText('detail-sum-attr', '100.0%');
      setText('detail-sum-pods', fmt(sumPods));
      setText('detail-sum-per', sumPods > 0 ? rate(attributed / sumPods) : '—');

      /* 结论句：卡时/Pod 的量级区间（识别「少任务吃大卡」的社区），以及未归属还剩多少 */
      var per = rows.filter(function (d) { return !d.unassigned && d.pods > 0; })
        .map(function (d) { return { name: d.name, v: d.hours / d.pods }; })
        .sort(function (a, b) { return b.v - a.v; });
      var bits = [];
      if (per.length) {
        bits.push('卡时/Pod 区间 ' + rate(per[per.length - 1].v) + '（' + per[per.length - 1].name + '）–' +
          rate(per[0].v) + '（' + per[0].name + '），越高说明单任务占卡越多');
      }
      if (unHours > 0.05) {
        bits.push('另有 ' + dec(unHours) + ' 卡时（占整体 ' + pct(unHours, cap || 1) +
          '）挂不上社区，列在「未归属」行、不计入已分配合计');
      }
      setText('detail-takeaway', bits.join('；') + '。');
    }

    /* ---------- Runner 排队（Job 口径：一个实例 = 一个 Job，不按任务名聚合）----------
     * 数据源＝归档 runner.tasks[]（emit_archive_js.py 由 env 记录按 job_display_name 归一产出：
     *   排队区间 = [created_at - wait_duration, created_at)，运行区间 = [created_at, expires_at)）。
     * 时序按「5 分钟一桶、一天 288 桶」统计：r5/w5 是 [值, 游程长度, ...] 游程编码
     * （非零桶只占 ~6%，编码后体积约为原始数组的 1/7），decode5 负责还原成 288 长数组。
     * 这里只按「所选日期的整天」统计：p50/p90 是整天分位，无法按小时窗口重算，
     * 所以时段筛选对本 tab 不生效（切到本 tab 时刻意把时段控件收起）。
     */
    var RUNNER_CACHE = {};
    var BUCKETS5 = 288;                      /* 一天 288 个 5 分钟桶 */
    var BUCKET_LABELS5 = (function () {
      var out = [];
      for (var i = 0; i < BUCKETS5; i++) {
        out.push(pad(Math.floor(i * 5 / 60)) + ':' + pad((i * 5) % 60));
      }
      return out;
    })();

    /* 游程编码还原成长度 BUCKETS5 的数组：开头零游程已保留，末尾零游程靠初始化的 0 补齐 */
    function decode5(flat) {
      var arr = [], i;
      for (i = 0; i < BUCKETS5; i++) { arr.push(0); }
      if (!flat) { return arr; }
      var idx = 0;
      for (i = 0; i + 1 < flat.length; i += 2) {
        var v = flat[i], c = flat[i + 1], t;
        for (t = 0; t < c && idx < BUCKETS5; t++) { arr[idx++] = v; }
      }
      return arr;
    }

    /* 通用游程解码：还原成长度 n 的数组（末尾 0 游程在出包时已省略，靠初始化的 0 补齐） */
    function decodeRle(flat, n) {
      var arr = new Array(n), i;
      for (i = 0; i < n; i++) { arr[i] = 0; }
      if (!flat) { return arr; }
      var idx = 0;
      for (i = 0; i + 1 < flat.length; i += 2) {
        var v = flat[i], c = flat[i + 1], t;
        for (t = 0; t < c && idx < n; t++) { arr[idx++] = v; }
      }
      return arr;
    }

    /* capacity_5min 的数组按「帧」存储（times 是实际快照时刻，从 00:00 起每 5 分钟一帧，
       当天还没采到的尾段没有帧），而时序图柱子是「5 分钟桶下标」；两者通常一一对应，
       但中间缺帧或尾部未采时直接按桶号取会错位 / 取空。统一按时刻文案定位帧：
         - 同一时刻 → 该帧；
         - 中间缺帧 → 退回「不晚于该时刻的最近一帧」（与出包口径一致：按集群最近一帧前向填充）；
         - 晚于最后一帧 → 当天尚未采到，返回 -1（不计入、不沿用最后一帧，避免把尾段高估）；
         - 早于第一帧 → 返回 -1。 */
    function cap5minFrameOf(s, bucket) {
      if (!s || !s.times || !s.times.length) { return -1; }
      var want = BUCKET_LABELS5[bucket];
      if (want === undefined) { return -1; }
      var lo = -1, loT = '', hiT = '';
      for (var i = 0; i < s.times.length; i++) {
        var t = s.times[i];
        if (t === want) { return i; }
        if (t < want) {
          if (lo < 0 || t > loT) { lo = i; loT = t; }
        } else if (hiT === '' || t < hiT) {
          hiT = t;
        }
      }
      /* 存在比 want 更晚的帧 ⇒ want 处在中间缺口，可前向沿用；否则 want 落在最后一帧之后 */
      if (lo >= 0 && hiT === '') { return -1; }
      return lo;
    }

    /* 时序区间跟顶部「全局筛选 · 时段」走；粒度按区间跨度自动适配：
     *   <3h → 5 分钟，<12h → 15 分钟，其余 → 30 分钟。
     *   粒度 gran＝每根柱聚合几个 5 分钟桶（5 / 15 / 30 分钟 → 1 / 3 / 6）。 */
    var GRAN_CFG = {
      '5': { group: 1, gran: '5 分钟', barMax: 26 },
      '15': { group: 3, gran: '15 分钟', barMax: 18 },
      '30': { group: 6, gran: '30 分钟', barMax: 14 }
    };

    /* 粒度：默认按区间跨度自适应（<3h 用 5 分钟、<12h 用 15 分钟、其余 30 分钟），
     * 也允许在图上手动切换。手动选择只在「当前日期 + 当前时段」内保持，
     * 日期或时段一变就回到默认规则。 */
    var runnerGranSel = null;             /* null = 按规则自动；'5' / '15' / '30' = 手动 */
    var runnerGranSig = '';               /* 当前日期+时段签名，变化时把手动选择重置为自动 */
    function runnerGranAuto(span) {
      return span < 3 ? '5' : (span < 12 ? '15' : '30');
    }

    function runnerGranFor(span) {
      return runnerGranSel || runnerGranAuto(span);
    }

    /* 0~24 的整点文案：24 是当天末尾，显示 24:00；其余补零 */
    function hourText(h) { return h >= 24 ? '24:00' : pad(h) + ':00'; }

    /* 把 288 桶的 5 分钟序列按当前「粒度 × 区间」聚合，返回
     * { labels, pc, pq, c, q, denom, b0, b1, cfg, interval }。
     * 作用域＝汇总表当前勾选的资源类型集合（runnerModelSel，数组，至少一条）：所有数字都是所选集合的合计。
     * 占用 / 申请卡数取自归档 runner.models[] 的 rc5 / wc5，每个 5 分钟桶就是该时段内申请卡数之和（整数，无小数）。
     * 15 / 30 分钟粒度只取时段起点那个 5 分钟桶的瞬时值，不做区间平均——回填数据还原不出
     * 真实执行时长，逐桶平均只会造出「半张卡」这种无意义的小数；每个粒度都是一个精确时刻。
     * pc / pq 是「占该作用域在册总卡数 denom 的百分比」，两段堆叠之和允许超过 100%；
     * c / q 为原始整数卡数，nr / nw 为该时刻运行 / 排队 Job 数（供 tooltip 展示，一个实例 = 一个 Job），
     * b0/b1 记每根柱覆盖的 5 分钟桶下标，供点击下钻反查。 */

    /* 时序图用的「该时刻在册卡数」：把选中机型逐个逐帧相加（一个机型都没有容量快照时返回 null，
       由调用方用全天在册总数补位；个别机型没有快照时，用它的全天在册卡数补位）。 */
    function cap5minCardsSum(dayLabel, names, reg) {
      if (!names || !names.length) { return null; }
      var s = cap5minOf(dayLabel);
      var arrs = names.map(function (nm) {
        return { cards: cap5minCardsOf(dayLabel, nm), fallback: (reg && reg[nm]) || 0 };
      });
      if (!arrs.some(function (a) { return !!a.cards; })) { return null; }
      var out = [];
      for (var i = 0; i < BUCKETS5; i++) {
        var fi = s ? cap5minFrameOf(s, i) : -1;
        var sum = 0;
        arrs.forEach(function (a) {
          sum += a.cards ? (fi >= 0 ? (a.cards[fi] || 0) : 0) : a.fallback;
        });
        out.push(sum);
      }
      return out;
    }

    function runnerSeriesData(st) {
      var models = runnerModels(st);
      var sel = models.filter(function (m) { return runnerModelSel.indexOf(m.name) >= 0; });
      var fullC = [], fullQ = [], fullR = [], fullW = [], i;
      for (i = 0; i < BUCKETS5; i++) { fullC.push(0); fullQ.push(0); fullR.push(0); fullW.push(0); }
      sel.forEach(function (m) {
        var cc = decode5(m.rc5), qq = decode5(m.wc5);
        var rr = decode5(m.r5), ww = decode5(m.w5);
        for (i = 0; i < BUCKETS5; i++) {
          fullC[i] += cc[i]; fullQ[i] += qq[i];
          fullR[i] += rr[i]; fullW[i] += ww[i];
        }
      });
      /* 分母 = 当前选中集合的在册卡数合计 */
      var reg = runnerRegCards(st), denom = 0;
      sel.forEach(function (m) { denom += (reg[m.name] || 0); });
      /* 该时刻的具体在册卡数（容量快照）：掉卡会让它小于全天在册数。
         100% 参考线与柱子百分比仍按全天在册数 denom 算，不随掉卡抖动。
         多选时逐机型逐帧相加；一个机型的快照都没有时退回 denom。 */
      var capCards = cap5minCardsSum(days[st.day], runnerModelSel, reg);
      var cards5 = [];
      for (i = 0; i < BUCKETS5; i++) {
        cards5.push(capCards ? capCards[i] : denom);
      }
      var cfg = GRAN_CFG[runnerGranFor(st.span)] || GRAN_CFG['30'];
      var start = Math.max(0, Math.min(23, st.start)) * 12;
      var end = Math.max(1, Math.min(24, st.end)) * 12;
      if (end <= start) { end = Math.min(BUCKETS5, start + 12); }
      var labels = [], c = [], q = [], nr = [], nw = [], b0 = [], b1 = [], j;
      if (cfg.group <= 1) {
        for (i = start; i < end; i++) {
          labels.push(BUCKET_LABELS5[i]);
          c.push(fullC[i]); q.push(fullQ[i]);
          nr.push(fullR[i]); nw.push(fullW[i]);
          b0.push(i); b1.push(i + 1);
        }
      } else {
        for (i = start; i < end; i += cfg.group) {
          j = Math.min(end, i + cfg.group);
          labels.push(BUCKET_LABELS5[i]);
          /* 取时段起点这一刻的瞬时卡数，不做区间平均（见上方口径说明） */
          c.push(fullC[i]); q.push(fullQ[i]);
          nr.push(fullR[i]); nw.push(fullW[i]);
          b0.push(i); b1.push(j);
        }
      }
      function asPct(arr) {
        return arr.map(function (v) {
          return denom > 0 ? Math.round(v / denom * 1000) / 10 : 0;
        });
      }
      /* x 轴刻度自适应稀疏：控制在约 12 个以内，区间短时全部显示 */
      var interval = labels.length <= 12 ? 0 : Math.ceil(labels.length / 12) - 1;
      return { labels: labels, c: c, q: q, nr: nr, nw: nw,
               pc: asPct(c), pq: asPct(q), denom: denom, cards5: cards5,
               b0: b0, b1: b1, cfg: cfg, interval: interval };
    }

    function runnerOf(dayLabel) {
      if (RUNNER_CACHE[dayLabel]) { return RUNNER_CACHE[dayLabel]; }
      var a = dayOf(dayLabel);
      var pool = (typeof window !== 'undefined' && window.RESOURCE_RUNNER) || {};
      /* runner 时刻明细已从日包里拆出来，先看当天日包（老包仍内嵌），再看独立文件 */
      var r = (a && a.runner) || pool[dayLabel] || null;
      /* 还没取到：返回空集但「不写缓存」，等同目录的 runner.js 到货后要能重新算 */
      if (!r) { return { tasks: [], models: [], totals: {} }; }
      if (!r.models) { r.models = []; }
      RUNNER_CACHE[dayLabel] = r;
      return r;
    }

    function runnerModels(st) { return runnerOf(days[st.day]).models || []; }

    /* 选中集合的收敛规则：保留「当前勾选 ∩ 当天汇总表的机型」，按当前表格排序顺序排列。
     * 用户没动过选择（runnerSelUser=false）→ 默认勾选当前排序的第一行；
     * 用户手动改过（runnerSelUser=true）→ 尊重用户选择，允许空选（空选时隐藏运行 / 排队时序）；
     * 唯一例外：用户选了非空集合、但换到这些机型都不存在的日期 → 回落为当天排序第一行。 */
    function runnerEnsureSel(st) {
      var rows = runnerTableRows(st);
      if (!rows.length) { runnerModelSel = []; return; }
      var names = rows.map(function (x) { return x.m.name; });
      if (!runnerSelUser) {
        runnerModelSel = [names[0]];
        return;
      }
      var keep = names.filter(function (n) { return runnerModelSel.indexOf(n) >= 0; });
      if (!keep.length && (runnerModelSel || []).length) {
        runnerSelUser = false;                     /* 选中的机型当天不存在 → 回默认第一行 */
        keep = [names[0]];
      }
      runnerModelSel = keep;
    }

    /* 各资源类型当天的在册卡数（Σ 各资源池 clusters[].models[].cards）：既是汇总表
     * 「总卡数」列，也是时序图算「占在册卡数」比例时的分母基准。 */
    function runnerRegCards(st) {
      var reg = {};
      clustersOf(days[st.day]).forEach(function (c) {
        (c.models || []).forEach(function (m) {
          reg[m.name] = (reg[m.name] || 0) + (m.cards || 0);
        });
      });
      return reg;
    }

    var runnerModelSel = [];              /* 选中的资源类型集合（多选）；默认勾选排序第一行，用户可全部取消（空选） */
    var runnerSelUser = false;            /* 用户是否手动改过选择；false = 跟随默认（排序第一行），true = 尊重用户（含空选） */
    var runnerDrill = null;               /* 下钻的时段 { b0, b1, label }；null = 未下钻（明细分区收起） */
    var runnerDrillProject = '';          /* 明细表社区筛选；'' = 全部 */
    var runnerDrillQuery = '';            /* 明细表关键词搜索（项目/仓库/平台/流水线/任务名/标签/资源类型/IP） */
    var runnerDrillRc = '';               /* 明细表排队根因筛选；'' = 全部，取值 sched / narrow / lack / notin / multi / na */
    var runnerDrillSt = '';               /* 明细表状态筛选；'' = 全部，取值 running / queued */
    var rcRows = [];                      /* 最近一次明细表渲染的行（根因按钮据此取上下文） */
    var runnerSortKey = 'name';           /* 汇总表排序字段；默认按资源类型名升序 */
    var runnerSortDir = 'asc';
    var drillSortKey = null;              /* 明细表排序字段；null = 默认按 项目→仓库→任务名→状态→排队开始 */
    var drillSortDir = 'desc';
    var RUNNER_SDATA = null;              /* 最近一次时序数据（柱子点击下钻时复用桶下标） */
    var runnerCharts = { series: null };

    function queueVisible() {
      var p = document.querySelector('.tabpanel[data-panel="queue"]');
      return !!(p && !p.hidden);
    }

    /* 时长文案：与全局约定一致（4m 20s / 1h 02m 05s，不带小数） */
    function durText(sec) {
      var s = Math.round(sec || 0);
      if (s <= 0) { return '—'; }
      var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
      if (h > 0) { return h + 'h ' + pad(m) + 'm ' + pad(r) + 's'; }
      if (m > 0) { return m + 'm ' + pad(r) + 's'; }
      return r + 's';
    }

    /* 实例区间是「相对当天 00:00 CST 的秒数」，可跨天为负 / 超过 86400；
       这里还原成绝对时间，供时刻执行记录的实例行展示。 */
    function absTime(day, sec) {
      var t = new Date(new Date(day + 'T00:00:00+08:00').getTime() + (sec || 0) * 1000);
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return t.getFullYear() + '/' + p(t.getMonth() + 1) + '/' + p(t.getDate()) + ' ' +
        p(t.getHours()) + ':' + p(t.getMinutes()) + ':' + p(t.getSeconds());
    }

    /* 联邦配置版本展示文案（明细表与「标签资源现况」弹窗共用，需在 renderRunnerDrill 外层）：
       基线版本（effectiveAt 为空）写明「基线」；带生效时间的显示浏览器本地时间，与 absTime 口径一致。 */
    function rcVerLabel(v) {
      if (!v || !v.id) { return ''; }
      /* 内部版本条目带毫秒时间戳 t；外部直接传 payload 版本（只有 effectiveAt）时按 effectiveAt 现算 */
      var ms = isFinite(v.t) ? v.t : (v.effectiveAt ? Date.parse(v.effectiveAt) : NaN);
      if (!v.effectiveAt || !isFinite(ms)) { return '基线版本（' + v.id + '）'; }
      var t = new Date(ms);
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return v.id + '（生效 ' + t.getFullYear() + '/' + p(t.getMonth() + 1) + '/' + p(t.getDate()) + ' ' +
        p(t.getHours()) + ':' + p(t.getMinutes()) + ':' + p(t.getSeconds()) + '）';
    }

    /* 时段任务明细的生效区间：未点柱子时默认取顶部「全局筛选 · 时段」所选区间，
     * 点了柱子则下钻到该时段（b0/b1 为 5 分钟桶下标）。 */
    function runnerDrillRange(st) {
      if (runnerDrill) { return runnerDrill; }
      var b0 = Math.max(0, Math.min(23, st.start)) * 12;
      var b1 = Math.max(1, Math.min(24, st.end)) * 12;
      if (b1 <= b0) { b1 = Math.min(BUCKETS5, b0 + 12); }
      return { b0: b0, b1: b1 };
    }

    /* 表头排序：字符串按中文排序，数值按大小；同值按名称兜底，保证顺序稳定 */
    function sortRows(rows, key, dir, valOf, nameOf) {
      var sign = dir === 'desc' ? -1 : 1;
      rows.sort(function (a, b) {
        var va = valOf(a, key), vb = valOf(b, key);
        if (typeof va === 'string' || typeof vb === 'string') {
          return String(va).localeCompare(String(vb), 'zh') * sign;
        }
        return (((va || 0) - (vb || 0)) * sign) ||
          String(nameOf(a)).localeCompare(String(nameOf(b)), 'zh');
      });
    }

    function syncSortHeaders(tableId, key, dir) {
      var ths = document.querySelectorAll('#' + tableId + ' th[data-sort]'), i;
      for (i = 0; i < ths.length; i++) {
        var on = ths[i].getAttribute('data-sort') === key;
        ths[i].classList.toggle('sort-asc', on && dir === 'asc');
        ths[i].classList.toggle('sort-desc', on && dir === 'desc');
      }
    }

    function bindSort(tableId, onPick) {
      var table = document.getElementById(tableId);
      if (!table) { return; }
      table.addEventListener('click', function (ev) {
        var node = ev.target;
        while (node && node !== table && !(node.getAttribute && node.getAttribute('data-sort'))) {
          node = node.parentNode;
        }
        if (!node || node === table) { return; }
        onPick(node.getAttribute('data-sort'));
      });
    }

    /* 资源类型汇总表：一行一个资源类型，点击行可切换时序图作用域；默认按资源类型名升序，
     * 其余列可点表头排序。所有列都跟随顶部「日期＋时段」，口径见 runnerTableRows。 */
    /* 等待时长分位：与出包层 pct() 同口径（升序后取 len*q 位置） */
    function pctVals(vals, q) {
      if (!vals.length) { return 0; }
      var vs = vals.slice().sort(function (a, b) { return a - b; });
      return vs[Math.min(vs.length - 1, Math.floor(vs.length * q))];
    }

    /* 某机型在 [b0,b1) 这组 5 分钟桶内的 Job 数：一个实例 = 一个 Job，不再按任务名（任务 id）聚合，
       同一任务并发多个 pod 就算多个 Job。
       inst 每项 [运行起, 运行止, 排队起, 排队止, 排队时长秒, 卡数, 任务id]，单位秒。
       run = 执行 Job 数：运行或排队区间命中窗口的实例数，保证包含「排队 Job 数」；
       wait = 排队 Job 数：排队区间命中窗口的实例数。 */
    function runnerWindowTasks(m, b0, b1) {
      var t0 = b0 * 300, t1 = b1 * 300;
      var inst = m.inst || [];
      var run = 0, wait = 0, waits = [];
      for (var i = 0; i < inst.length; i++) {
        var x = inst[i];
        var isRun = x[0] < t1 && x[1] > t0;
        var isWait = x[4] > 0 && x[3] > x[2] && x[2] < t1 && x[3] > t0;
        if (isRun || isWait) { run++; }
        if (isWait) { wait++; waits.push(x[4]); }
      }
      return { run: run, wait: wait, waits: waits };
    }

    /* 汇总表的数据行（含在册卡数区间 / 总卡时），按当前排序状态排好；表格渲染与默认选中共用。
       全部列都跟随顶部「日期＋时段」：
         总卡数 = 该时段内 5 分钟容量快照的最小~最大在册卡数（掉卡会让它变成区间）；
         总卡时 = 该时段在册卡数的积分；占用卡时 = 实例区间与时段交集的卡时；
         执行/排队 Job 数 = 该时段内命中窗口的实例数（一个实例 = 一个 Job，不按任务名聚合）；
         平均/P90/最大等待 = 实例排队时长分布；全天窗口的占用卡时直接用归档天级值。 */
    function runnerTableRows(st) {
      var day = days[st.day];
      var models = runnerModels(st);
      var reg = runnerRegCards(st);
      var b0 = Math.max(0, Math.min(23, st.start)) * 12;
      var b1 = Math.max(1, Math.min(24, st.end)) * 12;
      if (b1 <= b0) { b1 = Math.min(BUCKETS5, b0 + 12); }
      var fullDay = (b0 === 0 && b1 === BUCKETS5);
      var hours = (b1 - b0) / 12;
      var s5 = cap5minOf(day);
      var rows = models.map(function (m) {
        var cards5 = cap5minCardsOf(day, m.name);
        var regMin = 0, regMax = 0, cap = 0, b;
        if (cards5) {
          var lo = Infinity, hi = -Infinity;
          for (b = b0; b < b1; b++) {
            var fi = cap5minFrameOf(s5, b);
            var v = fi >= 0 ? (cards5[fi] || 0) : 0;
            cap += v;
            /* 偶发 0 值多为采集毛刺（前后仍是满卡），不参与区间下限，避免把区间显示成 0~N */
            if (v > 0) {
              if (v < lo) { lo = v; }
              if (v > hi) { hi = v; }
            }
          }
          regMin = isFinite(lo) ? lo : 0;
          regMax = isFinite(hi) ? hi : 0;
          cap = cap * 5 / 60;
        } else {
          regMin = regMax = reg[m.name] || 0;
          cap = regMax * hours;
        }
        var w = runnerWindowTasks(m, b0, b1);
        var running = w.run, waiting = w.wait;
        var waits = w.waits;
        var avg = waits.length
          ? Math.round(waits.reduce(function (s, v) { return s + v; }, 0) / waits.length) : 0;
        var p90 = pctVals(waits, 0.9);
        var pmax = waits.length ? Math.max.apply(null, waits) : 0;
        var occ = m.cards;
        if (!fullDay) {
          occ = 0;
          var inst = m.inst || [], t0 = b0 * 300, t1 = b1 * 300;
          for (var k = 0; k < inst.length; k++) {
            var x = inst[k];
            var a = Math.max(x[0], t0), z = Math.min(x[1], t1);
            if (z > a) { occ += x[5] * (z - a) / 3600; }
          }
        }
        return { m: m, name: m.name, running: running, waiting: waiting,
                 avg: avg, p90: p90, pmax: pmax,
                 regMin: regMin, regMax: regMax, reg: regMax, cap: cap, occ: occ };
      });
      sortRows(rows, runnerSortKey, runnerSortDir, function (x, k) { return x[k]; },
               function (x) { return x.name; });
      return rows;
    }

    function renderRunnerTable(st) {
      var body = document.getElementById('runner-table-body');
      if (!body) { return; }
      var rows = runnerTableRows(st);
      var picked = runnerModelSel || [];
      body.innerHTML = rows.map(function (x) {
        var m = x.m;
        var on = picked.indexOf(m.name) >= 0;
        var regTxt = '—';
        if (x.regMax > 0) {
          regTxt = (x.regMin !== x.regMax) ? fmt(x.regMin) + '–' + fmt(x.regMax) : fmt(x.regMax);
        }
        return '<tr' + (on ? ' class="is-sel"' : '') +
          ' data-model="' + esc(m.name) + '">' +
          '<td class="sel-col"><input type="checkbox" class="sel-box" data-sel-model="' + esc(m.name) + '"' +
            (on ? ' checked' : '') + ' aria-label="勾选资源类型 ' + esc(modelName(m.name)) + '"' +
            ' title="勾选 / 取消勾选 ' + esc(modelName(m.name)) + '"></td>' +
          '<td' + (modelNote(m.name) ? ' class="mdl-note"' : '') + modelNoteAttr(m.name) + '>' +
            esc(modelName(m.name)) + modelFamilyTag(m.name) + '</td>' +
          '<td class="num">' + fmt(x.running) + '</td>' +
          '<td class="num">' + fmt(x.waiting) + '</td>' +
          '<td class="num">' + durText(x.avg) + '</td>' +
          '<td class="num">' + durText(x.p90) + '</td>' +
          '<td class="num">' + durText(x.pmax) + '</td>' +
          '<td class="num">' + regTxt + '</td>' +
          '<td class="num">' + (x.cap > 0 ? fmt(Math.round(x.cap)) : '—') + '</td>' +
          '<td class="num">' + (x.occ > 0 ? fmt(Math.round(x.occ)) : '—') + '</td>' +
          '</tr>';
      }).join('') || '<tr><td colspan="10">所选日无 Runner 记录</td></tr>';
      /* 表头：全选框的勾选 / 半选 / 禁用态 + 「已选 N 类」计数 */
      var allBox = document.getElementById('runner-sel-all');
      if (allBox) {
        allBox.disabled = !rows.length;
        allBox.checked = rows.length > 0 && picked.length >= rows.length;
        allBox.indeterminate = picked.length > 0 && picked.length < rows.length;
      }
      var cntEl = document.getElementById('runner-sel-count');
      if (cntEl) {
        cntEl.textContent = picked.length ? ('已选 ' + picked.length + ' 类') : '未选';
        cntEl.title = picked.length
          ? '当前已勾选 ' + picked.length + ' 类：' + picked.map(function (n) { return modelName(n); }).join(' / ') +
            '；全部取消即空选，运行 / 排队时序会隐藏'
          : '当前未选任何资源类型（空选）：运行 / 排队时序已隐藏，重新勾选即可恢复';
      }
      syncSortHeaders('runner-table', runnerSortKey, runnerSortDir);
    }

    /* 社区下拉：只列出当前时段内实际有任务的社区，并保留仍有效的已选值 */
    function syncDrillProjects(rows) {
      var sel = document.getElementById('runner-drill-project');
      if (!sel) { return; }
      var seen = {}, list = [];
      rows.forEach(function (x) {
        var p = x.t.project || '未归属';
        if (!seen[p]) { seen[p] = 1; list.push(p); }
      });
      list.sort(function (a, b) { return a.localeCompare(b, 'zh'); });
      if (runnerDrillProject && list.indexOf(runnerDrillProject) < 0) {
        runnerDrillProject = '';
      }
      var html = '<option value="">全部社区</option>' + list.map(function (p) {
        return '<option value="' + esc(p) + '">' + esc(p) + '</option>';
      }).join('');
      if (sel.innerHTML !== html) { sel.innerHTML = html; }
      sel.value = runnerDrillProject;
    }

    /* 实例状态文案：排队 / 执行；已结束的实例不进「时刻执行记录」 */
    var INST_ST_TEXT = { queued: '排队', running: '执行', ended: '已结束' };

    /* 私仓黑名单：token 访问不到的仓库（tools/check_gh_repos.js 生成），不给链接 */
    var GH_BLOCKED = {};
    (window.GH_BLOCKED_REPOS || []).forEach(function (r) {
      GH_BLOCKED[String(r).toLowerCase()] = 1;
    });

    function instStatus(x, t) {
      if (x[4] > 0 && x[2] <= t && t < x[3]) { return 'queued'; }
      if (x[0] <= t && t < x[1]) { return 'running'; }
      return 'ended';
    }

    /* 实例跳流水线的地址：平台不同，路径不同。
       Buildkite → 直接用实例带上的 job_url（没有 run_id）
       GitHub → https://github.com/{repo}/actions/runs/{run_id}
       GitCode → {repository_url 去 .git}/actions/runs/{run_id}/job/{job_external_id}
       私仓黑名单（GH_BLOCKED）里的仓库不给链接；缺 run_id 时返回空串（任务名纯文本）。 */
    function instLinkUrl(x, repo, plat) {
      var jobUrl = x[12];
      if (jobUrl) { return jobUrl; }
      var run = x[9];
      if (!run) { return ''; }
      var platKey = String(plat || '').toLowerCase();
      var repoKey = String(repo || '').toLowerCase();
      if (platKey === 'gitcode') {
        var base = String(x[11] || '').replace(/\.git$/i, '');
        if (!base && repo) { base = 'https://gitcode.com/' + repo; }
        var job = x[10];
        if (!base || !job) { return ''; }
        return base + '/actions/runs/' + run + '/job/' + job;
      }
      if (platKey === 'github' || (!platKey && repo)) {
        if (!repo || GH_BLOCKED[repoKey]) { return ''; }
        return 'https://github.com/' + repo + '/actions/runs/' + run;
      }
      return '';
    }

    /* 时刻执行记录：把汇总表当前勾选（runnerModelSel，多选）的全部资源类型的实例合并，按该时刻仍在运行 / 排队的实例平铺成表，
       一个实例一行（不再按任务名聚合、不再点击展开）。实例只归属它最终落到的机型，多选合并时不会重复。
       行上的项目 / 仓库 / 平台 / 任务名来自实例所属任务（x[6] → tasks[].id）；
       流水线名 / 标签取实例自身字段（x[14] / x[13]），旧日期数据缺 x[14] 时回落到任务上的流水线名。
       实例结构：[运行起, 运行止, 排队起, 排队止, 等待秒, 卡数, 任务id, 实例名, 未释放,
       run_id, job_external_id, repository_url, job_url, 标签, 流水线名, 集群, 最终执行节点IP]
       （旧日期数据包缺「集群」「最终执行节点IP」）；
       时间是相对当天 00:00 CST 的秒数，可跨天为负 / 超过 86400。
       排队时长 = x[4]；执行时长 = x[1] - x[0]（运行中且未释放时加「+」）；
       占用/申请卡数 = x[5]（执行中的实例记占用卡数，排队中的实例记申请卡数）；
       「排队根因」列只对排队中的实例判定：先看任务类型标记（buildkite / buildkitd → 暂未接入联邦；
       vllm / ascend 前缀标签 → 多机非统一调度，这两种不按联邦配置判根因，但也可点开「标签资源现况」弹窗，
       弹窗按 loose 口径只列这一行实例所属机型的全部机器、只有绿/红两态），再走联邦配置判定
       （调度异常 / 标签偏窄 / 资源不足，结论按钮点开「标签资源现况」弹窗，复用 #mh-modal），
       其余情况显示 '-' 不可点。 */
    function renderRunnerDrill(st) {
      var body = document.getElementById('runner-drill-body');
      if (!body) { return; }
      var d = runnerDrillRange(st);
      var day = days[st.day];
      var tSec = d.b0 * 300;
      var rday = runnerOf(day);
      var taskById = {};
      (rday.tasks || []).forEach(function (t) { taskById[t.id] = t; });
      /* 多选：把当前勾选的全部资源类型的实例合并展示（一个实例只归属它最终落到的机型，不会重复） */
      var selNames = runnerModelSel || [];
      var modelRows = (rday.models || []).filter(function (m) {
        return selNames.indexOf(m.name) >= 0;
      });
      /* 平台徽标：gitcode / github / codearts，判不出时显示「—」 */
      function platTag(p) {
        if (!p) { return '—'; }
        return '<span class="rd-plat rd-plat--' + esc(p) + '">' + esc(p) + '</span>';
      }
      /* ---- 排队根因（完全由联邦调度器配置决定）----
         可调度资源只看 config/fedsched/federation-*.yaml（生成产物 js/fedsched.js = window.RESOURCE_FEDSCHED）：
           标签（= scaleSet 名）→ 该 scaleSet 的 rules（成员资源池 × 指定机型）→ 在 capacity_5min.nodes 里
           按「资源池名 + 资源类型（机型）」找到对应的机器，得到该标签「标签可达」的机器集合；
           不再使用实例历史落点（inst[15]）判断可达性。
         候选机器 = 机型属于标签指定机型（scaleSet.models）的机器；标签没指定的机型（如只选 910B1/910B3 时的 910B4）
           既不展示也不参与判定；
         标签可达 = (资源池, 机型) 命中 rules（成员池 × 指定机型）→ 该标签能调度到；
         标签不可达 = 同机型出现在标签没覆盖到的资源池（别的池子也有这种卡，但标签选不到）。
         判定只看排队中的实例（inst[4] > 0 且 inst[2] <= t < inst[3]），且一个实例只能落在同一台机器上
         （不能把申请的卡分散到多台机器），所以「空闲充足」按单机剩余 ≥ 申请卡数判断：
           存在「标签可达且单机充足」→ 调度异常；
           否则「标签不可达但单机充足」（同机型在别的池子有卡用不上）→ 标签偏窄；否则 → 资源不足。
         先于联邦判定的两种任务类型标记（不按联邦配置判根因，但可点开「标签资源现况」弹窗，
         弹窗走 loose 口径：不列「标签可达」、只列当前资源类型的全部机器、行态只有绿/红）：
           buildkite / buildkitd 任务（标签 bk:<queue>/<resource_class>，或实例名 buildkite-* / buildkitd-*）→ 暂未接入联邦；
           标签以 vllm / ascend 开头的实例 → 多机非统一调度（ascend-<作业id>-…-sglang-* 也在这里截住，
             不再走下面的归一化规则：多机任务按「单机剩余卡数 ≥ 申请卡数」判充足的口径不成立）。
         动态标签归一化：runner 池级随机标签（linux-*-<卡数>[-<集群>]-<随机串>）
           不可能逐个写进 yaml，先按 meta.labelRules（tools/build_fedsched.py 的 LABEL_RULES 生成）映射到同类
           标准 scaleSet，再走上面同一套判定；原标签精确命中该版本 scaleSets 时不做映射。
         执行中、标签既不在联邦 scaleSet 里也匹配不上归一化规则、该时刻无容量快照 → 不判定，显示 '-'。 */
      var FS = window.RESOURCE_FEDSCHED || null;
      /* 配置版本：FS.versions 按生效时间升序（基线版本 effectiveAt 为空、排最前，适用于全部历史时刻）。
         页面按实例「开始排队时刻」（day + x[2] 拼成的绝对时间）选当时生效的版本：
         生效时间 <= 排队开始时间 的最后一个版本，早于所有带时间版本时落到基线。
         老产物没有 versions 时退回顶层 FS.scaleSets 单一版本（全部实例同一份配置）。 */
      var rcVersions = [];
      ((FS && FS.versions) || []).forEach(function (v) {
        if (!v || !v.scaleSets) { return; }
        var t = v.effectiveAt ? Date.parse(v.effectiveAt) : NaN;
        rcVersions.push({
          id: v.id || '', effectiveAt: v.effectiveAt || null,
          t: isNaN(t) ? -Infinity : t, sets: v.scaleSets
        });
      });
      if (!rcVersions.length) {
        rcVersions.push({ id: '', effectiveAt: null, t: -Infinity, sets: (FS && FS.scaleSets) || {} });
      }
      rcVersions.sort(function (a, b) { return a.t - b.t; });
      var fsCurVer = rcVersions[rcVersions.length - 1];
      /* 动态标签归一化规则（由 build_fedsched.py 校验过目标 scaleSet 存在；顺序匹配，先命中先用） */
      var rcNormRules = [];
      ((FS && FS.meta && FS.meta.labelRules) || []).forEach(function (r) {
        if (!r || !r.re || !r.to) { return; }
        try { rcNormRules.push({ id: r.id || '', re: new RegExp(r.re), to: r.to, note: r.note || '' }); } catch (e) {}
      });
      function rcNormLabel(label) {
        for (var i = 0; i < rcNormRules.length; i++) {
          var m = rcNormRules[i].re.exec(label);
          if (!m) { continue; }
          return {
            id: rcNormRules[i].id,
            to: rcNormRules[i].to.replace('{u}', m[1] || ''),
            note: rcNormRules[i].note
          };
        }
        return null;
      }
      var atLabel = BUCKET_LABELS5[d.b0];
      var capS = cap5minOf(day);
      var capFi = cap5minFrameOf(capS, d.b0);
      var rcNodes = [];
      if (capS && capFi >= 0 && capS.nodes && capS.nodes.length) {
        var capN = capS.times.length;
        capS.nodes.forEach(function (nd) {
          var c = decodeRle(nd[3], capN)[capFi] || 0;
          var u = decodeRle(nd[4], capN)[capFi] || 0;
          if (!(c > 0) && !(u > 0)) { return; }
          rcNodes.push({ cl: nd[0], ip: nd[1], model: nd[2], total: c, used: u, free: c - u });
        });
      }
      rcNodes.sort(function (a, b) {
        return String(a.cl).localeCompare(String(b.cl)) || ipCmp(a.ip, b.ip);
      });
      /* 「标签资源现况」弹窗的上下文按行携带自己的机型（loose 口径只列这一行机型对应的全部机器），
         容量快照是当天该时刻的同一份，按机型缓存复用 */
      var rcBaseByModel = {};
      function rcBaseOf(model) {
        if (!rcBaseByModel.hasOwnProperty(model)) {
          rcBaseByModel[model] = { day: day, at: atLabel, model: model || '', nodes: rcNodes };
        }
        return rcBaseByModel[model];
      }
      /* 按实例开始排队时刻选当时生效的配置版本（排队跨过版本生效时刻的，仍用开始排队那一刻的版本） */
      var rcDayBaseMs = new Date(day + 'T00:00:00+08:00').getTime();
      function rcVersionOf(x) {
        var q = x[2];
        if (typeof q !== 'number' || !isFinite(q) || isNaN(rcDayBaseMs)) { return fsCurVer; }
        var t = rcDayBaseMs + q * 1000;
        var pick = null;
        for (var i = 0; i < rcVersions.length; i++) {
          if (rcVersions[i].t <= t) { pick = rcVersions[i]; } else { break; }
        }
        return pick || rcVersions[0];
      }
      /* 版本展示文案用外层 rcVerLabel(v)（openRcModal 也要用，故定义在 renderRunnerDrill 之外） */
      /* 按标签解析联邦配置（动态标签先归一化到标准 scaleSet，解析的是归一化后的那个 scaleSet）：
           models = 标签指定机型（scaleSet.models；缺失时取 rules 里的机型并集），其它机型不参与、不展示；
           nodes  = 机型命中 models 的机器（弹窗逐台列出）：
                     reach=true  → (资源池, 机型) 命中 rules（成员池 × 指定机型），标签可达、能调度到；
                     reach=false → 同机型出现在标签未覆盖的资源池，标签不可达（别的池子有卡但标签选不到），
                                   用于「标签偏窄」判定与弹窗的「标签可达」列。 */
      var rcLabelCache = {};
      function rcLabelCtx(label, ver) {
        if (!label) { return null; }
        var v = ver || fsCurVer;
        var ck = (v.id || '') + '\t' + label;
        if (rcLabelCache.hasOwnProperty(ck)) { return rcLabelCache[ck]; }
        var sets = v.sets || {};
        var ctx = null;
        var ss = sets[label];
        var norm = null;
        if (!ss) {
          /* 动态标签：原标签不在配置里 → 先归一化到标准 scaleSet，再按那个 scaleSet 解析 */
          norm = rcNormLabel(label);
          if (norm) { ss = sets[norm.to] || null; }
          /* 规则命中但目标不在配置里（生成期已逐档校验，正常不会发生）→ 当没命中，不判定 */
          if (!ss) { norm = null; }
        }
        if (ss && rcNodes.length) {
          var ruleOf = {};
          var ruleModels = {};
          var rulePools = [];
          (ss.rules || []).forEach(function (r) {
            if (r.pool && rulePools.indexOf(r.pool) < 0) { rulePools.push(r.pool); }
            (r.models || []).forEach(function (m) {
              ruleOf[r.pool + '\t' + m] = r.member || '';
              ruleModels[m] = 1;
            });
          });
          var models = (ss.models && ss.models.length) ? ss.models : Object.keys(ruleModels);
          var nodes = [];
          rcNodes.forEach(function (nd) {
            if (models.indexOf(nd.model) < 0) { return; }
            nodes.push({
              cl: nd.cl, ip: nd.ip, model: nd.model, total: nd.total, free: nd.free,
              reach: ruleOf.hasOwnProperty(nd.cl + '\t' + nd.model)
            });
          });
          nodes.sort(function (a, b) {
            return String(a.cl).localeCompare(String(b.cl)) || ipCmp(a.ip, b.ip);
          });
          ctx = {
            set: ss, fed: ss.fed,
            models: models, ns: ss.ns || '', units: ss.units || 0,
            pools: rulePools,
            nodes: nodes,
            norm: norm,
            mapped: norm ? norm.to : label,
            ver: v
          };
        }
        rcLabelCache[ck] = ctx;
        return ctx;
      }
      /* 不按联邦配置判根因、只标任务类型的两种标记（优先级高于联邦配置判定）：
           buildkite / buildkitd 任务 → 暂未接入联邦（还没接入联邦统一调度：标签形如 bk:<queue>/<resource_class>，
             实例名形如 buildkite-<job uuid>-<短码> / buildkitd-…，不按单机标签做根因判定）；
           vllm / ascend 开头的标签 → 多机非统一调度（一个任务跨多机、由任务自身编排而非联邦按标签选机，
             单机「空闲是否充足」的口径不适用）。
         这两种标记同样可点开「标签资源现况」弹窗，但没有联邦配置上下文（ctx 为空），
         弹窗走 loose 口径：可调度资源池 / 资源类型显示「未知」、只列当前资源类型的全部机器、不展示「标签可达」列、行态只有绿 / 红。
         标签取 x[13]，实例名取 x[7]（旧日期包没有标签字段时也能按名字认出 buildkite / buildkitd）。 */
      function rcTagMark(x) {
        var lb = String(x[13] || '').trim();
        var nm = String(x[7] || '').trim();
        var ll = lb.toLowerCase(), nl = nm.toLowerCase();
        if (ll.indexOf('bk:') === 0 || ll.indexOf('buildkite') === 0 || ll.indexOf('buildkitd') === 0 ||
            nl.indexOf('buildkite') === 0 || nl.indexOf('buildkitd') === 0) {
          return { key: 'notin', text: '暂未接入联邦', rank: 3,
            tip: 'buildkite / buildkitd 任务：暂未接入联邦统一调度，不按联邦配置判定排队根因' };
        }
        if (ll.indexOf('vllm') === 0 || ll.indexOf('ascend') === 0) {
          return { key: 'multi', text: '多机非统一调度', rank: 4,
            tip: 'vllm / ascend 前缀标签：多机非统一调度，不按单机标签判定排队根因' };
        }
        return null;
      }
      function rcVerdict(s, x, ver) {
        if (s !== 'queued') { return null; }
        var mark = rcTagMark(x);
        if (mark) { return mark; }
        var lc = rcLabelCtx(x[13] || '', ver);
        if (!lc) { return null; }
        var per = x[5] || 0;
        var ok = false, warn = false;
        lc.nodes.forEach(function (nd) {
          if (nd.free < per) { return; }
          if (nd.reach) { ok = true; } else { warn = true; }
        });
        if (ok) { return { key: 'sched', text: '调度异常', rank: 0 }; }
        if (warn) { return { key: 'narrow', text: '标签偏窄', rank: 1 }; }
        return { key: 'lack', text: '资源不足', rank: 2 };
      }
      var rows = [];
      /* 多选：按「资源类型 → 该类型的实例」平铺；每个实例只属于它最终落到的那个机型（类型互斥，无需去重） */
      var entries = [];
      modelRows.forEach(function (mr) {
        (mr.inst || []).forEach(function (x) { entries.push({ m: mr, x: x }); });
      });
      entries.forEach(function (e) {
        var x = e.x, mr = e.m;
        var s = instStatus(x, tSec);
        if (s === 'ended') { return; }
        var t = taskById[x[6]] || {};
        var repo = t.repo || '';
        var plat = t.platform || '';
        var rcVer = rcVersionOf(x);
        var rc = rcVerdict(s, x, rcVer);
        /* 只有三种根因结论才解析「标签资源现况」上下文（暂未接入联邦 / 多机非统一调度 没有联邦配置上下文，
           弹窗按 loose 口径渲染，只依赖 rcBase 里的容量快照） */
        var rcJudge = !!(rc && (rc.key === 'sched' || rc.key === 'narrow' || rc.key === 'lack'));
        rows.push({
          x: x, st: s, t: t,
          model: mr.name,
          ip: (x.length > 16 && x[16]) ? String(x[16]) : '',
          proj: t.project || '未归属',
          repo: repo,
          plat: plat,
          wf: (x.length > 14 && x[14]) ? x[14] : (t.workflow || ''),
          name: t.name || '',
          label: x[13] || '',
          wait: x[4] > 0 ? x[4] : 0,
          exec: Math.max(0, x[1] - x[0]),
          cards: x[5] || 0,
          q: x[2],
          start: x[0],
          end: x[8] ? null : x[1],
          rc: rc ? rc.text : '-',
          rcRank: rc ? rc.rank : 9,
          rcCtx: rc ? {
            key: rc.key, text: rc.text, label: x[13] || '', per: x[5] || 0,
            tip: rc.tip || '',
            ctx: rcJudge ? rcLabelCtx(x[13] || '', rcVer) : null,
            ver: rcVer
          } : null,
          rcBase: rcBaseOf(mr.name)
        });
      });
      syncDrillProjects(rows);
      var q = runnerDrillQuery.trim().toLowerCase();
      var shown = rows.filter(function (x) {
        if (runnerDrillProject && x.proj !== runnerDrillProject) { return false; }
        if (runnerDrillSt && x.st !== runnerDrillSt) { return false; }
        if (runnerDrillRc) {
          var rk = x.rcCtx ? x.rcCtx.key : 'na';
          if (rk !== runnerDrillRc) { return false; }
        }
        if (q) {
          var hay = (x.proj + '\n' + x.repo + '\n' + x.plat + '\n' + x.wf + '\n' +
            x.name + '\n' + x.label + '\n' + (x.rcCtx ? x.rcCtx.text : '') + '\n' +
            modelName(x.model) + '\n' + x.model + '\n' + x.ip).toLowerCase();
          if (hay.indexOf(q) < 0) { return false; }
        }
        return true;
      });
      function stRank(s) { return s === 'running' ? 0 : 1; }
      /* IP 排序键：四段补零后比较（192.168.0.9 排在 192.168.0.10 前面）；空 IP / 解析不了排最后。
         合法 IP 加 '0' 前缀、非法加 '1' 前缀：排序走 localeCompare('zh')，
         用 '\uffff' 当哨兵在这个 collation 下反而会排到最前面（实测），用数字前缀才能稳定置后。 */
      function ipSortKey(ip) {
        var p = String(ip || '').split('.');
        if (p.length !== 4) { return '1' + String(ip || ''); }
        var out = '';
        for (var i = 0; i < 4; i++) {
          var n = parseInt(p[i], 10);
          if (isNaN(n)) { return '1' + String(ip || ''); }
          out += ('000' + n).slice(-3) + '.';
        }
        return '0' + out;
      }
      /* 排序值：文本列按中文排序，时间列用秒数，未释放实例的执行结束记为 Infinity */
      function sortVal(x, k) {
        if (k === 'proj') { return x.proj; }
        if (k === 'repo') { return x.repo; }
        if (k === 'plat') { return x.plat; }
        if (k === 'wf') { return x.wf; }
        if (k === 'name') { return x.name; }
        if (k === 'model') { return modelName(x.model); }
        /* 与展示一致：执行中 / 排队中都有具体 IP → 按真实 IP 排；旧包缺字段显示「—」→ 置后 */
        if (k === 'ip') {
          if (x.x.length < 17 || !x.ip) { return '1—'; }
          return ipSortKey(x.ip);
        }
        if (k === 'label') { return x.label; }
        if (k === 'rc') { return x.rcRank; }
        if (k === 'q') { return x.q; }
        if (k === 's') { return x.start; }
        if (k === 'e') { return x.end == null ? Infinity : x.end; }
        if (k === 'st') { return stRank(x.st); }
        if (k === 'wait') { return x.wait; }
        if (k === 'exec') { return x.exec; }
        if (k === 'cards') { return x.cards; }
        return 0;
      }
      if (drillSortKey) {
        sortRows(shown, drillSortKey, drillSortDir, sortVal, function (x) {
          return x.name + '|' + x.label + '|' + x.x[7];
        });
      } else {
        /* 默认顺序：资源类型（机型）→ 项目 → 仓库 → 任务名 → 状态（执行在前）→ 排队开始 → 开始执行 → 实例名 */
        shown.sort(function (a, b) {
          return modelName(a.model).localeCompare(modelName(b.model), 'zh') ||
            a.proj.localeCompare(b.proj, 'zh') ||
            a.repo.localeCompare(b.repo, 'zh') ||
            a.name.localeCompare(b.name, 'zh') ||
            stRank(a.st) - stRank(b.st) ||
            a.q - b.q || a.start - b.start ||
            String(a.x[7] || '').localeCompare(String(b.x[7] || ''));
        });
      }
      /* 根因按钮按「当前展示行下标」取上下文，渲染前把展示行存一份 */
      rcRows = shown;
      var view = document.getElementById('runner-drill-view');
      var keepTop = view ? view.scrollTop : 0;
      function nameCell(x) {
        var txt = esc(x.name || '—');
        var url = instLinkUrl(x.x, x.repo, x.plat);
        if (!url) { return txt; }
        return '<a class="rd-link" href="' + esc(url) + '" target="_blank" ' +
          'rel="noopener noreferrer" title="打开流水线任务">' + txt + '</a>';
      }
      /* 最终执行节点 IP：执行中与排队中都展示实例的最终执行节点 IP（排队中的实例也已带上最终执行节点 IP）；
         旧日期包没有该字段（x.length < 17）→ 「—」 */
      function ipCell(x, s) {
        if (x.x.length < 17 || !x.ip) {
          return '<span class="rd-ip-na" title="该日期数据包没有「最终执行节点 IP」字段">—</span>';
        }
        return '<span title="最终执行节点 IP（' + (s === 'queued' ? '排队中，尚未开始执行' : '执行中') + '）">' + esc(x.ip) + '</span>';
      }
      /* 标签单元格：动态标签（归一化命中）在 title 里补一行「归一化 → 标准标签」，鼠标悬停可见 */
      function labelTitle(x) {
        var lc = x.rcCtx && x.rcCtx.ctx;
        if (lc && lc.norm) { return x.label + ' → ' + lc.mapped + '（规则 ' + lc.norm.id + '）'; }
        return x.label;
      }
      /* 排队根因单元格：判定得出时是可点开「标签资源现况」的结论按钮；
         暂未接入联邦 / 多机非统一调度 没有联邦配置上下文，但同样可点开弹窗（loose 口径，只列当前资源类型）；
         其余（执行中 / 标签不命中）显示灰色 '-' */
      function rcCell(x, idx) {
        if (!x.rcCtx) { return '<span class="rd-rc-na">-</span>'; }
        var c = x.rcCtx;
        var loose = (c.key === 'notin' || c.key === 'multi');
        if (!c.ctx && !loose) {
          return '<span class="rc-pill rc-pill--' + c.key + '" title="' +
            esc(c.tip || c.text) + '">' + esc(c.text) + '</span>';
        }
        var tip = (c.tip ? c.tip + '；' : '') +
          (loose ? '点击查看当前资源类型的资源现况' : '点击查看该标签此刻的资源现况');
        return '<button type="button" class="rc-pill rc-pill--' + c.key + '" data-rc="' + idx +
          '" title="' + esc(tip) + '">' + esc(c.text) + '</button>';
      }
      body.innerHTML = shown.map(function (x, idx) {
        var i = x.x, s = x.st;
        var qTxt = x.wait > 0 ? absTime(day, i[2]) : '—';
        var endTxt = x.end == null ? '—' : absTime(day, i[1]);
        var waitTxt = x.wait > 0 ? durText(x.wait) : '0s';
        var execTxt = durText(x.exec) + (s === 'running' && i[8] ? '+' : '');
        return '<tr>' +
          '<td>' + esc(x.proj) + '</td>' +
          '<td><span class="repo">' + esc(x.repo || '—') + '</span></td>' +
          '<td>' + platTag(x.plat) + '</td>' +
          '<td title="' + esc(x.wf) + '">' + esc(x.wf || '—') + '</td>' +
          '<td>' + nameCell(x) + '</td>' +
          '<td class="rd-label" title="' + esc(labelTitle(x)) + '">' + esc(x.label || '-') + '</td>' +
          '<td class="rd-model"' + modelNoteAttr(x.model) + '>' + esc(modelName(x.model)) + '</td>' +
          '<td class="rd-ip">' + ipCell(x, s) + '</td>' +
          '<td><span class="rd-st ' + s + '">' + INST_ST_TEXT[s] + '</span></td>' +
          '<td class="rd-rc">' + rcCell(x, idx) + '</td>' +
          '<td>' + qTxt + '</td>' +
          '<td>' + absTime(day, i[0]) + '</td>' +
          '<td>' + endTxt + '</td>' +
          '<td class="num">' + waitTxt + '</td>' +
          '<td class="num">' + execTxt + '</td>' +
          '<td class="num">' + fmt(x.cards) + '</td>' +
          '</tr>';
      }).join('') || ('<tr><td colspan="16">' +
        (rows.length ? '没有符合筛选条件的实例' : '该时刻没有运行 / 排队实例') + '</td></tr>');
      if (view) { view.scrollTop = keepTop; }
      var nRun = 0, nWait = 0;
      shown.forEach(function (x) { if (x.st === 'running') { nRun++; } else { nWait++; } });
      var count = (shown.length === rows.length
        ? rows.length + ' 个实例'
        : shown.length + ' / ' + rows.length + ' 个实例') +
        '（执行 ' + nRun + ' · 排队 ' + nWait + '）';
      setText('runner-drill-crumb', '时刻 ' + BUCKET_LABELS5[d.b0] + ' · ' + count);
      syncSortHeaders('runner-drill-table', drillSortKey, drillSortDir);
    }

    /* 「标签资源现况」弹窗：点排队根因结论打开，复用 #mh-modal / #mh-modal-body。两种口径：
       strict（调度异常 / 标签偏窄 / 资源不足，有联邦配置上下文 ctx）：
         候选机器完全来自联邦配置（config/fedsched）：标签 → scaleSet 的 rules（成员资源池 × 指定机型）→
         在 capacity_5min.nodes 里按「资源池名 + 资源类型（机型）」找到对应机器。
         动态标签（随机后缀 / 作业 id / modelcfg）先按 meta.labelRules 归一化到标准 scaleSet，弹窗副行会写明
         「规则 id → 标准标签」，表格解析的是归一化后的那个 scaleSet。
         只列标签指定机型（scaleSet.models）的机器；标签没指定的机型（如只选了 910B1/910B3 时的 B4）不展示、不参与判定。
         「标签可达」：命中 rules（成员池 × 指定机型）= 可达，标签能调度到；同机型落在标签未覆盖的资源池 = 不可达（别的池子有卡但标签选不到）。
         固定 7 列（资源池 / 卡型 / IP / 卡数 / 剩余卡数 / 标签可达 / 空闲充足与否），
         一行一台机器（一个 IP）：一个实例只能落在同一台机器上，不能把申请的卡分散到多台机器，
         所以「空闲充足」按单机剩余卡数判断，不能先按资源池汇总再比。
         行态：可达且充足 → 绿（能申请），不可达但充足 → 琥珀（有卡用不上），不足 → 红（装不下整实例）。排序：绿 → 琥珀 → 红。
       loose（暂未接入联邦 / 多机非统一调度，没有联邦配置上下文 ctx 为空）：
         首行用红色加粗整句说明（暂未接入联邦：buildkite任务暂未接入联邦，调度方式未知，近期接入后更新；
         多机非统一调度：多机调度属于业务方脚本调度，可调度资源池和资源类型未知，仅展示当前资源类型的剩余情况）；
         下一行只展示当前资源类型的剩余情况；不展示「判定配置版本」；
         不展示「标签可达」列（6 列）；数据只列容量快照里当前资源类型（多选时取这一行实例所属机型 row.model，缺省回落 base.model）的全部机器；
         行态只有绿（单机剩余充足）/ 红（单机剩余不足）两色，排序绿 → 红。 */
    function openRcModal(row) {
      var modal = document.getElementById('mh-modal');
      var body = document.getElementById('mh-modal-body');
      if (!row || !row.rcCtx || !row.rcBase || !modal || !body) { return; }
      var c = row.rcCtx, base = row.rcBase, lc = c.ctx;
      var loose = !lc && (c.key === 'notin' || c.key === 'multi');
      if (!lc && !loose) { return; }
      /* 当前资源类型：多选时弹窗跟着「这一行实例」的机型走（loose 口径只列该机型的全部机器） */
      var curModel = row.model || base.model || '';
      /* 这一行实例的最终执行节点 IP（旧包没有该字段 → 空串，不标注「实际执行」） */
      var execIp = (row.x && row.x.length > 16 && row.x[16]) ? String(row.x[16]) : '';
      var nodes = [], modelTxt, poolTxt;
      if (loose) {
        /* loose：没有联邦配置上下文，只按当前资源类型（base.model）列出容量快照里的全部机器，只有绿 / 红两态 */
        (base.nodes || []).forEach(function (n) {
          if (n.model !== curModel) { return; }
          var enough = n.free >= c.per;
          nodes.push({
            cl: n.cl, ip: n.ip, model: n.model, reach: false,
            total: n.total, free: n.free, enough: enough,
            state: enough ? 0 : 1, stateKey: enough ? 'ok' : 'short'
          });
        });
        modelTxt = '未知';
        poolTxt = '未知';
      } else {
        nodes = (lc.nodes || []).map(function (n) {
          var enough = n.free >= c.per;
          var state = enough ? (n.reach ? 'ok' : 'warn') : 'short';
          return {
            cl: n.cl, ip: n.ip, model: n.model, reach: !!n.reach,
            total: n.total, free: n.free, enough: enough,
            state: state === 'ok' ? 0 : (state === 'warn' ? 1 : 2), stateKey: state
          };
        });
        modelTxt = (lc.models || []).join(' / ') || '—';
        poolTxt = (lc.pools || []).map(clusterPoolName).join(' / ') || '—';
      }
      nodes.sort(function (a, b) {
        return a.state - b.state ||
          String(a.cl).localeCompare(String(b.cl)) ||
          ipCmp(a.ip, b.ip);
      });
      var anyExec = false;
      var rcRowsHtml = nodes.map(function (p) {
        /* 这台机器就是该实例实际执行的那台：IP 改品牌色 + 紧跟实心品牌色标签「实际执行」 */
        var hit = !!execIp && String(p.ip || '') === execIp;
        if (hit) { anyExec = true; }
        return '<tr class="is-' + p.stateKey + '">' +
          '<td><span class="rc-cl">' + esc(clusterPoolName(p.cl)) + '</span></td>' +
          '<td>' + esc(p.model || '—') + '</td>' +
          '<td><span class="rc-ip' + (hit ? ' rc-ip--exec' : '') + '"' +
            (hit ? ' title="该实例实际执行的机器"' : '') + '>' + esc(p.ip || '—') + '</span>' +
            (hit ? '<span class="rc-exec" title="该实例实际执行的机器">实际执行</span>' : '') + '</td>' +
          '<td class="num">' + fmt(p.total) + '</td>' +
          '<td class="num">' + fmt(p.free) + '</td>' +
          (loose ? '' : '<td>' + (p.reach
            ? '<span class="rc-pill rc-pill--ok">可达</span>'
            : '<span class="rc-pill rc-pill--muted">不可达</span>') + '</td>') +
          '<td>' + (p.enough
            ? '<span class="rc-pill rc-pill--ok">充足</span>'
            : '<span class="rc-pill rc-pill--short">不足</span>') + '</td>' +
          '</tr>';
      }).join('');
      var colCount = loose ? 6 : 7;
      var verdictCls = (c.key === 'sched' || c.key === 'narrow' || c.key === 'lack' ||
        c.key === 'notin' || c.key === 'multi') ? c.key : 'lack';
      /* 动态标签：明确告诉你弹窗表格解析的是归一化后的哪个标准 scaleSet（以及命中的规则 id） */
      var normTxt = lc && lc.norm
        ? '<div class="mh-m-sub">动态标签归一化：规则 <b>' + esc(lc.norm.id) + '</b> → 标准标签 <b>' +
          esc(lc.mapped) + '</b>' +
          (lc.norm.note ? '<span class="rc-norm-note">' + esc(lc.norm.note) + '</span>' : '') +
          '</div>'
        : '';
      /* 配置资源池那一行：strict 展示联邦配置的成员池 / 指定机型；loose 只展示当前资源类型的剩余情况 */
      var subLine;
      if (loose) {
        var nTot = 0, nFree = 0, nEnough = 0;
        nodes.forEach(function (p) {
          nTot += p.total || 0; nFree += p.free || 0;
          if (p.enough) { nEnough++; }
        });
        /* 暂未接入联邦（buildkite / buildkitd）与多机非统一调度（业务方脚本调度）都没有可依据的调度配置，整句红色加粗说明 */
        var looseNote = c.key === 'notin'
          ? 'buildkite任务暂未接入联邦，调度方式未知，近期接入后更新'
          : '多机调度属于业务方脚本调度，可调度资源池和资源类型未知，仅展示当前资源类型的剩余情况';
        subLine =
          '<div class="mh-m-sub mh-m-warn"><b class="rc-unknown">' + esc(looseNote) + '</b></div>' +
          '<div class="mh-m-sub">当前资源类型剩余情况：<b' +
            (modelNote(curModel) ? ' class="mdl-note" title="' + esc(modelNote(curModel)) + '"' : '') + '>' +
            esc(modelName(curModel) || '—') + '</b>' +
            ' · 共 <b>' + fmt(nodes.length) + '</b> 台 · 总卡 <b>' + fmt(nTot) + '</b> 张' +
            ' · 剩余 <b>' + fmt(nFree) + '</b> 张 · 单机充足 <b>' + fmt(nEnough) + '</b> 台</div>';
      } else {
        /* 配置资源池与机型分两行展示，池名多时避免挤成一行；
           这三种根因（调度异常 / 标签偏窄 / 资源不足）能查到联邦配置，先红色加粗说明数据来源 */
        subLine = '<div class="mh-m-sub mh-m-warn"><b class="rc-unknown">以下配置资源池和机型数据均来自联邦调度配置文件</b></div>' +
          '<div class="mh-m-sub">配置资源池 <b>' + esc(poolTxt) + '</b></div>' +
          '<div class="mh-m-sub">机型 <b>' + esc(modelTxt) + '</b></div>';
      }
      var labTxt = c.label || '-';
      var emptyTxt = loose
        ? '该时刻容量快照里没有资源类型「' + esc(modelName(curModel) || '—') + '」的机器'
        : '该时刻标签「' + esc(labTxt) + '」的机型（' + esc(modelTxt) + '）在容量快照里没有机器';
      var legendHtml = loose
        ? '<span><i style="background:#34A853"></i>该机空闲充足（装得下整实例）</span>' +
          '<span><i style="background:#FF4D4F"></i>该机空闲不足（装不下整实例）</span>'
        : '<span><i style="background:#34A853"></i>可达且单机充足（能申请）</span>' +
          '<span><i style="background:#FAAD14"></i>不可达但单机充足（别的池子有卡，标签没覆盖）</span>' +
          '<span><i style="background:#FF4D4F"></i>该机空闲不足（装不下整实例）</span>';
      /* 表格里出现了「实际执行」标注时，图例补一项「实际执行节点」解释它 */
      if (anyExec) {
        legendHtml += '<span><i style="background:#0969DA"></i>实际执行节点（该实例实际执行的机器）</span>';
      }
      body.innerHTML =
        '<div class="mh-m-head">' +
          '<div class="mh-m-title">' + esc(labTxt) + '（' + esc(base.day) + ' ' + esc(base.at) + '）' +
            '<span class="rc-pill rc-pill--' + verdictCls + '">' + esc(c.text) + '</span>' +
            '<span class="mh-m-req">申请 <b>' + fmt(c.per) + ' 卡</b> / 单机</span></div>' +
          normTxt +
          subLine +
        '</div>' +
        '<div class="mh-m-scroll rc-scroll">' +
          '<table class="rc-table"><thead><tr>' +
            '<th>资源池</th>' +
            '<th>卡型</th><th>IP</th>' +
            '<th class="num" title="该 IP 这台机器的在册卡数">卡数</th>' +
            '<th class="num" title="该 IP 这台机器的剩余卡数 = 卡数 − 占用卡数">剩余卡数</th>' +
            (loose ? '' :
            '<th title="可达 = 命中本标签 rules（成员池 × 指定机型）；不可达 = 同机型在标签未覆盖的资源池，有卡但标签选不到">标签可达</th>') +
            '<th>空闲充足与否</th>' +
          '</tr></thead><tbody>' +
            (rcRowsHtml || '<tr><td colspan="' + colCount + '">' + emptyTxt + '</td></tr>') +
          '</tbody></table>' +
        '</div>' +
        /* 图例固定在弹窗底部，不随表格滚动 */
        '<div class="rc-legend">' + legendHtml + '</div>';
      /* 复用 #mh-modal：清掉「社区占用明细」的上下文，关闭 / 遮罩 / Escape 走现有 closeMhModal */
      mhModalCtx = null;
      modal.hidden = false;
      lockPageScroll();
    }

    /* IP 排序：按四段数值比较（192.168.0.9 排在 192.168.0.10 前面），解析不了退回字符串比较 */
    function ipCmp(a, b) {
      var pa = String(a).split('.'), pb = String(b).split('.');
      for (var i = 0; i < 4; i++) {
        var x = parseInt(pa[i], 10), y = parseInt(pb[i], 10);
        if (isNaN(x) || isNaN(y)) { break; }
        if (x !== y) { return x - y; }
      }
      return String(a).localeCompare(String(b));
    }

    /* 顶部「资源类型汇总」常驻；底部「时刻执行记录」默认收起，点时序图柱子才展开。 */
    function runnerApplyView(st) {
      var on = !!runnerDrill;
      var sec = document.getElementById('runner-drill-section');
      if (sec) { sec.hidden = !on; }
      renderRunnerTable(st);
      if (on) { renderRunnerDrill(st); }
    }

    function ensureRunnerCharts() {
      var e1 = document.getElementById('chart-runner-series');
      if (e1 && !runnerCharts.series) {
        runnerCharts.series = echarts.init(e1, null, { renderer: 'svg' });
        instances.push(runnerCharts.series);
        /* 点击柱子 → 展开底部「时刻执行记录」并下钻到该时刻；再点同一根柱子 → 收起明细 */
        runnerCharts.series.on('click', function (p) {
          var d = RUNNER_SDATA;
          if (!d || p.dataIndex == null || !d.b0) { return; }
          var b0 = d.b0[p.dataIndex], b1 = d.b1[p.dataIndex];
          if (runnerDrill && runnerDrill.b0 === b0 && runnerDrill.b1 === b1) {
            runnerDrill = null;
          } else {
            runnerDrill = { b0: b0, b1: b1 };
            /* 换时段重新下钻时，筛选条件回到默认（全部社区、无关键词、全部根因、全部状态） */
            runnerDrillProject = '';
            runnerDrillQuery = '';
            runnerDrillRc = '';
            runnerDrillSt = '';
            var sInp = document.getElementById('runner-drill-search');
            if (sInp) { sInp.value = ''; }
            var sRc = document.getElementById('runner-drill-rc');
            if (sRc) { sRc.value = ''; }
            var sSt = document.getElementById('runner-drill-st');
            if (sSt) { sSt.value = ''; }
          }
          renderRunner(windowState());
          var sec = document.getElementById('runner-drill-section');
          if (runnerDrill && sec && sec.scrollIntoView) {
            sec.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      }
    }

    /* 运行 / 排队时序：所选资源类型逐 5 分钟「占在册卡数」的堆叠柱。
     * 下段＝已占用卡数占比（青绿），上段＝排队申请卡数占比（琥珀黄），两段之和允许超过 100%；
     * 100% 处画一条参考线。tooltip 给总卡数、已分配（Job 数/卡数）、未分配、排队申请（Job 数/卡数）及占比。
     * 柱子点击见 ensureRunnerCharts 里绑定的下钻（同一根再点一次收起明细）。 */
    function runnerSeriesOption(st) {
      var d = runnerSeriesData(st);
      RUNNER_SDATA = d;
      return {
        animation: false,
        textStyle: { fontFamily: FONT, color: C.ink },
        grid: { left: 8, right: 16, top: 30, bottom: 24, containLabel: true },
        legend: {
          data: ['已占用卡数', '排队申请卡数'], right: 0, top: 0,
          itemWidth: 12, itemHeight: 8,
          textStyle: { color: C.label, fontSize: 11 }
        },
        tooltip: {
          trigger: 'axis',
          appendToBody: baseTooltip.appendToBody,
          backgroundColor: baseTooltip.backgroundColor,
          borderColor: baseTooltip.borderColor,
          borderWidth: baseTooltip.borderWidth,
          padding: baseTooltip.padding,
          extraCssText: baseTooltip.extraCssText,
          textStyle: baseTooltip.textStyle,
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(11,18,32,0.06)' } },
          formatter: function (ps) {
            var idx = ps[0].dataIndex;
            /* cards5 是按 5 分钟桶存的全天容量快照（288 项），粗粒度柱的 dataIndex 不是桶下标，
               要按该柱覆盖的起始桶 b0 去取，否则总卡数会取到不相干时刻的快照 */
            var bIdx = d.b0 ? d.b0[idx] : idx;
            var used = d.c[idx], queued = d.q[idx];
            /* 总卡数取该时刻的容量快照（掉卡时小于全天在册数）；没有快照时回落到全天在册数 */
            var total = (d.cards5 && d.cards5[bIdx] > 0)
              ? Math.round(d.cards5[bIdx]) : Math.round(d.denom);
            var free = Math.max(0, total - used);
            var dot = function (color) {
              return '<i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:' +
                color + ';margin-right:6px;vertical-align:middle"></i>';
            };
            var pctOf = function (v) {
              return d.denom > 0 ? (Math.round(v / d.denom * 1000) / 10) + '%' : '0%';
            };
            var s = '<b>' + (d.labels[idx] || ps[0].axisValue) + '</b>';
            s += '<br>总卡数：' + fmt(total) + ' 张';
            s += '<br>' + dot(C.series3) + '已分配资源：' + fmt(d.nr[idx]) + ' 个 Job · ' +
                 fmt(used) + ' 张卡（' + pctOf(used) + '）';
            s += '<br>' + dot('#94A3B8') + '未分配资源：' + fmt(free) + ' 张卡（' + pctOf(free) + '）';
            s += '<br>' + dot(C.warning) + '排队申请资源：' + fmt(d.nw[idx]) + ' 个 Job · ' +
                 fmt(queued) + ' 张卡（' + pctOf(queued) + '）';
            return s;
          }
        },
        xAxis: {
          type: 'category', boundaryGap: true, data: d.labels,
          axisLine: { lineStyle: { color: C.grid } },
          axisTick: { show: false },
          axisLabel: { color: C.label, fontSize: 10, interval: d.interval }
        },
        yAxis: {
          type: 'value', name: '占在册卡数',
          nameTextStyle: { color: C.label, fontSize: 10 },
          axisLine: { show: false }, axisTick: { show: false },
          axisLabel: { color: C.label, fontSize: 10, formatter: '{value}%' },
          splitLine: { lineStyle: { color: C.grid, type: 'dashed' } }
        },
        series: [
          {
            name: '已占用卡数', type: 'bar', stack: 'total',
            barMaxWidth: d.cfg.barMax, barCategoryGap: '12%',
            itemStyle: { color: C.series3 },
            data: d.pc,
            markLine: {
              silent: true, symbol: 'none',
              lineStyle: { color: C.label, type: 'dashed', width: 1 },
              label: {
                position: 'insideEndTop', formatter: '在册 100%',
                color: C.label, fontSize: 10,
                backgroundColor: 'rgba(255,255,255,0.92)', padding: [2, 4], borderRadius: 2
              },
              data: [{ yAxis: 100 }]
            }
          },
          {
            name: '排队申请卡数', type: 'bar', stack: 'total',
            barMaxWidth: d.cfg.barMax, barCategoryGap: '12%',
            itemStyle: { color: C.warning },
            data: d.pq
          }
        ]
      };
    }

    /* 手动粒度只在同一「日期 + 时段」内有效：签名变化即回落到自动规则 */
    function syncRunnerGran(st) {
      var sig = st.day + '|' + st.start + '|' + st.end;
      if (sig !== runnerGranSig) {
        runnerGranSig = sig;
        runnerGranSel = null;
      }
      var cur = runnerGranFor(st.span);
      var box = document.getElementById('runner-gran');
      if (!box) { return; }
      var btns = box.querySelectorAll('button'), i;
      for (i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute('data-gran') === cur;
        btns[i].classList.toggle('is-active', on);
        btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }

    function renderRunner(st) {
      var day = days[st.day];
      syncRunnerGran(st);
      runnerEnsureSel(st);
      var sc = GRAN_CFG[runnerGranFor(st.span)] || GRAN_CFG['30'];
      var span = (st.span >= HOURS)
        ? '全天'
        : (hourText(st.start) + '–' + hourText(st.end));
      setText('range-runner', day + ' ' + span + ' · ' + sc.gran);
      /* 时序图作用域文案：列出勾选的全部资源类型（小字号单行展示，不再用「首类 等 N 类」）；
         空选时整块隐藏「运行 / 排队时序」并收起时刻下钻，汇总表照常显示（只是全部未勾选） */
      var scopeSel = runnerModelSel || [];
      var scopeEl = document.getElementById('runner-scope-label');
      var seriesSec = document.getElementById('runner-series-section');
      if (!scopeSel.length) {
        if (seriesSec) { seriesSec.hidden = true; }
        runnerDrill = null;
        setText('runner-scope-label', '—');
        if (scopeEl) {
          scopeEl.classList.remove('mdl-note');
          scopeEl.removeAttribute('title');
        }
        runnerApplyView(st);
        return;
      }
      if (seriesSec) { seriesSec.hidden = false; }
      setText('runner-scope-label', scopeSel.map(function (n) { return modelName(n); }).join(' / '));
      if (scopeEl) {
        if (scopeSel.length === 1) {
          applyModelNote(scopeEl, scopeSel[0] || '');
          scopeEl.title = '已选资源类型：' + modelName(scopeSel[0]) +
            (modelNote(scopeSel[0]) ? ('（' + modelNote(scopeSel[0]) + '）') : '');
        } else {
          scopeEl.classList.remove('mdl-note');
          scopeEl.title = '已选 ' + scopeSel.length + ' 类：' +
            scopeSel.map(function (n) { return modelName(n); }).join(' / ');
        }
      }
      ensureRunnerCharts();
      if (runnerCharts.series) {
        runnerCharts.series.setOption(runnerSeriesOption(st), true);
        /* 空选隐藏后重新勾选时容器刚恢复显示，需要重新量一次宽高，避免柱子仍按 0 宽渲染 */
        if (runnerCharts.series.resize) { runnerCharts.series.resize(); }
      }
      runnerApplyView(st);
    }

    /* 表格点击：选择框列 / 整行 → 勾选或取消勾选该资源类型（多选，支持全选 / 取消全选）；
       允许空选：空选后不再回落，运行 / 排队时序整块隐藏，直到重新勾选。 */
    (function wireRunner() {
      function toggleModel(name) {
        var cur = (runnerModelSel || []).slice();
        var i = cur.indexOf(name);
        if (i >= 0) { cur.splice(i, 1); } else { cur.push(name); }
        runnerModelSel = cur;
        runnerSelUser = true;
        renderRunner(windowState());
      }
      function bindModelRows(id) {
        var body = document.getElementById(id);
        if (!body) { return; }
        body.addEventListener('click', function (ev) {
          var node = ev.target;
          while (node && node !== body && !(node.getAttribute && node.getAttribute('data-model'))) {
            node = node.parentNode;
          }
          if (!node || node === body) { return; }
          toggleModel(node.getAttribute('data-model'));
        });
      }
      bindModelRows('runner-table-body');
      /* 表头全选框：勾上 = 当天全部资源类型；取消 = 清空（空选，隐藏运行 / 排队时序） */
      var allBox = document.getElementById('runner-sel-all');
      if (allBox) {
        allBox.addEventListener('change', function () {
          var st = windowState();
          var names = runnerTableRows(st).map(function (x) { return x.m.name; });
          if (allBox.checked) {
            runnerModelSel = names;
          } else {
            runnerModelSel = [];
          }
          runnerSelUser = true;                    /* 全选 / 取消全选都是用户的显式选择（含空选） */
          renderRunner(st);
        });
      }
    })();

    /* 粒度切换：5 / 15 / 30 分钟。切换后桶下标失效，顺手收起下钻明细 */
    (function wireRunnerGran() {
      var box = document.getElementById('runner-gran');
      if (!box) { return; }
      box.addEventListener('click', function (ev) {
        var node = ev.target;
        while (node && node !== box && !(node.getAttribute && node.getAttribute('data-gran'))) {
          node = node.parentNode;
        }
        if (!node || node === box) { return; }
        var g = node.getAttribute('data-gran');
        var st = windowState();
        if (g === runnerGranFor(st.span)) { return; }
        runnerGranSel = g;
        runnerDrill = null;
        renderRunner(st);
      });
    })();

    /* 时段任务明细筛选：社区 / 排队根因 / 状态下拉 + 仓库/任务名搜索 */
    (function wireDrillFilters() {
      var sel = document.getElementById('runner-drill-project');
      var inp = document.getElementById('runner-drill-search');
      var rcSel = document.getElementById('runner-drill-rc');
      var stSel = document.getElementById('runner-drill-st');
      if (sel) {
        sel.addEventListener('change', function () {
          runnerDrillProject = sel.value;
          renderRunnerDrill(windowState());
        });
      }
      if (inp) {
        inp.addEventListener('input', function () {
          runnerDrillQuery = inp.value;
          renderRunnerDrill(windowState());
        });
      }
      if (rcSel) {
        rcSel.addEventListener('change', function () {
          runnerDrillRc = rcSel.value;
          renderRunnerDrill(windowState());
        });
      }
      if (stSel) {
        stSel.addEventListener('change', function () {
          runnerDrillSt = stSel.value;
          renderRunnerDrill(windowState());
        });
      }
    })();

    /* 时刻执行记录：一个实例一行平铺，不再点击展开子表（跳转链接挪到了任务名列） */

    /* 排队根因结论按钮 → 打开「标签资源现况」弹窗（取当前展示行的上下文） */
    (function wireRcModal() {
      var body = document.getElementById('runner-drill-body');
      if (!body || !body.addEventListener) { return; }
      body.addEventListener('click', function (ev) {
        var node = ev.target;
        while (node && node !== body && !(node.getAttribute && node.getAttribute('data-rc'))) {
          node = node.parentNode;
        }
        if (!node || node === body) { return; }
        var row = rcRows[parseInt(node.getAttribute('data-rc'), 10)];
        if (row) { openRcModal(row); }
      });
    })();

    /* 表头排序：汇总表默认按资源类型名升序，明细表默认按运行+排队实例数降序 */
    bindSort('runner-table', function (k) {
      if (k === runnerSortKey) {
        runnerSortDir = runnerSortDir === 'asc' ? 'desc' : 'asc';
      } else {
        runnerSortKey = k;
        runnerSortDir = 'desc';
      }
      renderRunnerTable(windowState());
    });
    /* 明细表：文本列（项目/仓库/平台/流水线名/任务名/资源类型/最终执行节点 IP/标签）首次点击按升序，时间与数值列按降序；
       排队根因按严重度升序（调度异常 → 标签偏窄 → 资源不足 → 暂未接入联邦 → 多机非统一调度 → 不判定），首点即把要看的排前面 */
    var DRILL_TEXT_SORTS = { proj: 1, repo: 1, plat: 1, wf: 1, name: 1, model: 1, ip: 1, label: 1, rc: 1 };
    bindSort('runner-drill-table', function (k) {
      if (k === drillSortKey) {
        drillSortDir = drillSortDir === 'asc' ? 'desc' : 'asc';
      } else {
        drillSortKey = k;
        drillSortDir = DRILL_TEXT_SORTS[k] ? 'asc' : 'desc';
      }
      renderRunnerDrill(windowState());
    });

    /* Tab 切换：资源运营 / Runner 排队 */
    function setTab(name) {
      var tabs = document.querySelectorAll('#global-tabs .tab'), i;
      for (i = 0; i < tabs.length; i++) {
        var on = tabs[i].getAttribute('data-tab') === name;
        tabs[i].classList.toggle('is-active', on);
        tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
      var panels = document.querySelectorAll('.tabpanel');
      for (i = 0; i < panels.length; i++) {
        panels[i].hidden = panels[i].getAttribute('data-panel') !== name;
      }
      /* 资源运营页固定全天口径，隐藏时段选择器；Runner 排队页仍保留时段筛选 */
      var hourField = document.querySelector('.slot-field--hours');
      if (hourField) { hourField.hidden = (name === 'resource'); }
      /* 速查表只在资源运营页展示 */
      var refTables = document.getElementById('ref-tables');
      if (refTables) { refTables.hidden = (name === 'queue'); }
      if (name === 'queue') {
        paintHours();
        /* Runner 时刻明细单独成文件（单天体积占六成以上），第一次进这一页才去取，取回再画 */
        loadRunnerDay(days[curDayIdx()], function () {
          renderRunner(windowState());
          if (runnerCharts.series) { runnerCharts.series.resize(); }
        });
      } else {
        /* 回到资源页：口径从时段切回全天，整页重算后再让所有图重算尺寸 */
        applyAll(windowState());
        instances.forEach(function (chart) {
          if (!chart.isDisposed()) { chart.resize(); }
        });
      }
    }

    (function wireTabs() {
      var bar = document.getElementById('global-tabs');
      if (!bar) { return; }
      bar.addEventListener('click', function (ev) {
        var node = ev.target;
        while (node && node !== bar && !(node.getAttribute && node.getAttribute('data-tab'))) {
          node = node.parentNode;
        }
        if (!node || node === bar) { return; }
        setTab(node.getAttribute('data-tab'));
      });
    })();

    /* 默认落在资源运营页：时段选择器直接隐藏，数据按全天口径 */
    (function initHourField() {
      var field = document.querySelector('.slot-field--hours');
      if (field) { field.hidden = activeTab() === 'resource'; }
    })();

    /* ---------- 各类型资源峰值时段（整点小时，按天） ----------
     * 口径与 tools/export_npu_peak.py 一致：
     *   整体峰值 = 该机型全部社区合计占用 ÷ 该机型在册总卡数 ≥ 70%
     *   单一产品峰值 = 任一社区占用 ÷ 该机型在册总卡数 ≥ 50%
     * 逐整点判定，相邻达标小时合并成区间；时长按命中小时数计。 */
    var PEAK_OVERALL = 0.7;
    var PEAK_SINGLE = 0.5;
    var peakOpen = {};
    var peakDayInit = '';

    function peakSegs(arr, th) {
      var out = [], i = 0;
      while (i < 24) {
        if (!(arr[i] >= th)) { i++; continue; }
        var j = i, mn = arr[i];
        while (j < 24 && arr[j] >= th) {
          if (arr[j] < mn) { mn = arr[j]; }
          j++;
        }
        out.push({ a: i, b: j, min: mn });
        i = j;
      }
      return out;
    }

    function peakH(h) {
      return (h < 10 ? '0' : '') + h + ':00';
    }

    /* 归档里 clusters[].models[] 带「机型×小时」占用与「机型×社区×小时」占用，
       跨集群同型号相加；分母取该型号在册卡数之和（含未分配卡）。 */
    function peakRowsOf(dayLabel) {
      var a = dayOf(dayLabel);
      if (!a) { return []; }
      var by = {};
      (a.clusters || []).forEach(function (c) {
        (c.models || []).forEach(function (m) {
          if (!m.name) { return; }
          var r = by[m.name] || (by[m.name] = { cards: 0, by: [], orgs: {} });
          r.cards += m.cards || 0;
          var mb = m.by_hour || [];
          for (var h = 0; h < 24; h++) { r.by[h] = (r.by[h] || 0) + (mb[h] || 0); }
          (m.orgs || []).forEach(function (o) {
            var nm = o.name || UNASSIGNED_NAME;
            var arr = r.orgs[nm] || (r.orgs[nm] = []);
            var ob = o.by_hour || [];
            for (var k = 0; k < 24; k++) { arr[k] = (arr[k] || 0) + (ob[k] || 0); }
          });
        });
      });
      var rows = [];
      Object.keys(by).forEach(function (name) {
        var r = by[name];
        if (!(r.cards > 0)) { return; }
        var ratio = [];
        for (var h = 0; h < 24; h++) { ratio[h] = (r.by[h] || 0) / r.cards; }
        var ovSegs = peakSegs(ratio, PEAK_OVERALL);
        var ovHours = 0;
        ovSegs.forEach(function (s) { ovHours += s.b - s.a; });

        var orgs = [], union = [];
        for (var u = 0; u < 24; u++) { union[u] = 0; }
        Object.keys(r.orgs).forEach(function (on) {
          var arr = r.orgs[on], rs = [];
          for (var k = 0; k < 24; k++) { rs[k] = (arr[k] || 0) / r.cards; }
          var segs = peakSegs(rs, PEAK_SINGLE);
          var hrs = 0;
          segs.forEach(function (s) {
            hrs += s.b - s.a;
            for (var t = s.a; t < s.b; t++) { union[t] = 1; }
          });
          if (hrs > 0) { orgs.push({ name: on, hours: hrs, segs: segs }); }
        });
        orgs.sort(function (x, y) { return y.hours - x.hours || x.name.localeCompare(y.name); });
        var singleHours = union.reduce(function (s, v) { return s + v; }, 0);

        rows.push({ name: name, overall: ovSegs, overallHours: ovHours,
                    singleHours: singleHours, orgs: orgs });
      });
      rows.sort(function (x, y) {
        return (y.overallHours - x.overallHours) || (y.singleHours - x.singleHours) ||
          x.name.localeCompare(y.name);
      });
      return rows;
    }

    function peakChips(segs) {
      return '<div class="peak-chips">' + segs.map(function (s) {
        return '<span class="peak-chip"><b>' + peakH(s.a) + '–' + peakH(s.b) + '</b>' +
          '<span>' + Math.round(s.min * 100) + '%</span></span>';
      }).join('') + '</div>';
    }

    function renderPeakHours(st) {
      var body = document.getElementById('peak-body');
      if (!body) { return; }
      var rows = peakRowsOf(days[st.day]);
      setText('range-peak-hours', days[st.day] + ' 全天');
      if (peakDayInit !== st.day) {
        peakDayInit = st.day;
        peakOpen = {};
        if (rows.length) { peakOpen[rows[0].name] = 1; }
      }
      if (!rows.length) {
        body.innerHTML = '<tr><td colspan="4" class="peak-empty">当前日期没有归档数据</td></tr>';
        return;
      }
      var barW = function (h) { return Math.max(0, Math.min(100, Math.round(h / 24 * 100))); };
      body.innerHTML = rows.map(function (r) {
        var open = !!peakOpen[r.name];
        var ovTxt = r.overallHours > 0 ? r.overallHours.toFixed(1) + ' h' : '—';
        var sgTxt = r.singleHours > 0 ? r.singleHours.toFixed(1) + ' h' : '—';
        var head = '<tr class="peak-row' + (open ? ' is-open' : '') + '" data-model="' + esc(r.name) + '">' +
          '<td class="peak-mdl' + (modelNote(r.name) ? ' mdl-note' : '') + '"' + modelNoteAttr(r.name) + '>' +
            esc(modelName(r.name)) + modelFamilyTag(r.name) + '</td>' +
          '<td class="num"><span class="peak-val' + (r.overallHours ? '' : ' is-zero') + '">' + ovTxt + '</span>' +
            '<div class="peak-bar"><i style="width:' + barW(r.overallHours) + '%"></i></div></td>' +
          '<td class="num"><span class="peak-val' + (r.singleHours ? '' : ' is-zero') + '">' + sgTxt + '</span>' +
            '<div class="peak-bar peak-bar--single"><i style="width:' + barW(r.singleHours) + '%"></i></div></td>' +
          '<td><span class="peak-chev">▸</span></td></tr>';
        var ovBody = r.overall.length ? peakChips(r.overall)
          : '<div class="peak-chips"><span class="peak-chip"><span>当天没有小时达到 70%</span></span></div>';
        var orgBody = r.orgs.length ? r.orgs.map(function (o) {
          return '<div class="peak-grp"><div class="peak-grp__h">' +
            '<span class="peak-grp__n">' + esc(o.name) + '</span>' +
            '<span class="peak-grp__s">' + o.hours.toFixed(1) + ' h</span></div>' +
            peakChips(o.segs) + '</div>';
        }).join('') : '<div class="peak-chips"><span class="peak-chip"><span>当天没有社区达到 50%</span></span></div>';
        var detail = '<tr class="peak-detail"><td colspan="4"><div class="peak-detail__inner">' +
          '<div><div class="peak-detail__h">整体峰值时段 · 占用 ≥ 70%</div>' + ovBody + '</div>' +
          '<div><div class="peak-detail__h">单一产品峰值时段 · 单一社区 ≥ 50%</div>' + orgBody + '</div>' +
          '</div></td></tr>';
        return head + detail;
      }).join('');
    }

    /* 峰值表：点击行展开 / 收起明细（事件委托，避免每次重绘重复绑定） */
    (function wirePeakToggle() {
      var tbl = document.getElementById('peak-table');
      if (!tbl || !tbl.addEventListener) { return; }
      tbl.addEventListener('click', function (ev) {
        var node = ev.target;
        while (node && node !== tbl && !(node.getAttribute && node.getAttribute('data-model'))) {
          node = node.parentNode;
        }
        if (!node || node === tbl) { return; }
        var name = node.getAttribute('data-model');
        peakOpen[name] = peakOpen[name] ? 0 : 1;
        renderPeakHours(windowState());
      });
    })();

    /* ---------- 峰值时段导出 Excel ----------
     * 样式与口径都对齐 tools/export_peak_hours.py：
     *   · 数据源是日包 pools[]（不是页面表格的 clusters[]）
     *   · 910C-800I / 910C-800T 合回 Ascend 910 C（卡数、逐小时卡时、同名产品相加）
     *   · 整体峰值 ≥ 70%、单一产品峰值 ≥ 50%、单产品最长连续 ≥ 50% / ≥ 70%
     *   · 括号内写段内峰值（max，页面表格写的是区间最低值）
     *   · 只保留存在「单一产品 ≥ 50%」段的机型
     * 生成器在 js/xlsx-mini.js（window.XlsxPeak），单元格样式与 openpyxl 产物一致。 */
    var PEAKEXP = { overall: 70, single: 50, run: 70 };
    var PEAKEXP_MERGE = { '910C-800I': 'Ascend 910 C', '910C-800T': 'Ascend 910 C' };

    /* 字符串按码点比较，模拟 Python 的字符串排序（localeCompare 受运行环境影响） */
    function peakExpCmpStr(a, b) {
      return a < b ? -1 : (a > b ? 1 : 0);
    }

    /* Python round() 是「四舍六入五取偶」，与 Math.round 在 .5 处结果不同 */
    function peakExpRound(v) {
      var f = Math.floor(v);
      var d = v - f;
      if (d > 0.5) { return f + 1; }
      if (d < 0.5) { return f; }
      return (f % 2 === 0) ? f : f + 1;
    }

    function peakExpSpan(a, b) {
      return (a < 10 ? '0' : '') + a + ':00~' + (b < 10 ? '0' : '') + b + ':00';
    }

    function peakExpPct(v) {
      return peakExpRound(v) + '%';
    }

    function peakExpHours(n) {
      return n ? (n + 'h') : '';
    }

    /* 与 Python merge_pools 一致：按合并后的机型名聚合，保持首次出现顺序 */
    function peakExpMergePools(pools) {
      var merged = {};
      var order = [];
      (pools || []).forEach(function (pool) {
        if (!pool) { return; }
        var raw = String(pool.name == null ? '' : pool.name).replace(/^\s+|\s+$/g, '');
        var name = Object.prototype.hasOwnProperty.call(PEAKEXP_MERGE, raw) ? PEAKEXP_MERGE[raw] : raw;
        if (!name) { return; }
        var tgt = merged[name];
        if (!tgt) {
          tgt = { name: name, cards: 0, by_hour: [], projects: {}, projOrder: [] };
          for (var z = 0; z < 24; z++) { tgt.by_hour[z] = 0; }
          merged[name] = tgt;
          order.push(name);
        }
        var c = parseInt(pool.cards, 10);
        if (!isNaN(c)) { tgt.cards += c; }
        var series = pool.by_hour || [];
        for (var h = 0; h < Math.min(24, series.length); h++) {
          var v = parseFloat(series[h] || 0);
          if (!isNaN(v)) { tgt.by_hour[h] += v; }
        }
        (pool.projects || []).forEach(function (prj) {
          if (!prj) { return; }
          var pname = String(prj.name == null ? '' : prj.name).replace(/^\s+|\s+$/g, '') || UNASSIGNED_NAME;
          var dst = tgt.projects[pname];
          if (!dst) {
            dst = { name: pname, by_hour: [] };
            for (var q = 0; q < 24; q++) { dst.by_hour[q] = 0; }
            tgt.projects[pname] = dst;
            tgt.projOrder.push(pname);
          }
          var ph = prj.by_hour || [];
          for (var k = 0; k < Math.min(24, ph.length); k++) {
            var pv = parseFloat(ph[k] || 0);
            if (!isNaN(pv)) { dst.by_hour[k] += pv; }
          }
        });
      });
      return order.map(function (n) {
        var t = merged[n];
        t.projects = t.projOrder.map(function (p) { return t.projects[p]; });
        return t;
      });
    }

    /* [true/false]*24 → [[start, end)]，相邻达标小时合并，左闭右开 */
    function peakExpSegments(flags) {
      var out = [], i = 0;
      while (i < 24) {
        if (!flags[i]) { i++; continue; }
        var j = i;
        while (j + 1 < 24 && flags[j + 1]) { j++; }
        out.push([i, j + 1]);
        i = j + 1;
      }
      return out;
    }

    /* 某小时占用 ÷ 该机型在册总卡数，口径同 Python pct_of（异常值回落 0） */
    function peakExpPctOf(series, h, cards) {
      try {
        var v = Number((series && series[h]) || 0);
        if (!isNaN(v) && isFinite(v)) { return v * 100 / cards; }
      } catch (e) { /* 与 Python except 一致：回落 0 */ }
      return 0;
    }

    /* 最长段：并列取起点更早的段，对应 Python max(key=(len, -start)) */
    function peakExpBestSeg(segs) {
      var best = segs[0];
      for (var i = 1; i < segs.length; i++) {
        var s = segs[i];
        var len = s[1] - s[0], blen = best[1] - best[0];
        if (len > blen || (len === blen && s[0] < best[0])) { best = s; }
      }
      return best;
    }

    function peakExpRowsOf(dayLabel, doc) {
      var rows = [];
      if (!doc) { return rows; }
      peakExpMergePools(doc.pools || []).forEach(function (pool) {
        var cards = Number(pool.cards || 0);
        if (!(cards > 0)) { return; }
        var total = pool.by_hour || [];
        var projects = pool.projects || [];

        var flagsOverall = [];
        for (var h0 = 0; h0 < 24; h0++) {
          flagsOverall.push(peakExpPctOf(total, h0, cards) >= PEAKEXP.overall);
        }
        var segOverall = peakExpSegments(flagsOverall).map(function (ab) {
          var peak = -Infinity;
          for (var t = ab[0]; t < ab[1]; t++) {
            var p = peakExpPctOf(total, t, cards);
            if (p > peak) { peak = p; }
          }
          return [peak, ab[0], ab[1]];
        });

        var segSingle = [];
        var acc50 = [];
        var run50 = [];
        var run70 = [];
        projects.forEach(function (prj) {
          var name = String(prj.name == null ? '' : prj.name).replace(/^\s+|\s+$/g, '') || UNASSIGNED_NAME;
          var series = prj.by_hour || [];
          var flags50 = [], flags70 = [];
          for (var h = 0; h < 24; h++) {
            var pct = peakExpPctOf(series, h, cards);
            flags50.push(pct >= PEAKEXP.single);
            flags70.push(pct >= PEAKEXP.run);
          }
          var segs50 = peakExpSegments(flags50);
          if (!segs50.length) { return; }
          segs50.forEach(function (ab) {
            var peak = -Infinity;
            for (var t = ab[0]; t < ab[1]; t++) {
              var p = peakExpPctOf(series, t, cards);
              if (p > peak) { peak = p; }
            }
            segSingle.push([peak, ab[0], ab[1], name]);
          });
          var acc = 0;
          for (var a0 = 0; a0 < 24; a0++) { if (flags50[a0]) { acc++; } }
          acc50.push([acc, name]);
          var best = peakExpBestSeg(segs50);
          run50.push([best[1] - best[0], best[0], best[1], name]);
          var segs70 = peakExpSegments(flags70);
          if (segs70.length) {
            var best7 = peakExpBestSeg(segs70);
            run70.push([best7[1] - best7[0], best7[0], best7[1], name]);
          }
        });

        /* 只保留存在「单一产品 ≥ 50%」段的机型 */
        if (!segSingle.length) { return; }

        segOverall.sort(function (x, y) {
          return (x[0] - y[0]) || (x[1] - y[1]);
        });
        segSingle.sort(function (x, y) {
          return (x[0] - y[0]) || (x[1] - y[1]) || peakExpCmpStr(x[3], y[3]);
        });
        acc50.sort(function (x, y) {
          return (y[0] - x[0]) || peakExpCmpStr(x[1], y[1]);
        });
        run50.sort(function (x, y) {
          return (y[0] - x[0]) || (x[1] - y[1]);
        });
        run70.sort(function (x, y) {
          return (y[0] - x[0]) || (x[1] - y[1]);
        });

        rows.push({
          date: doc.date || dayLabel,
          model: pool.name,
          overall: segOverall.map(function (x) {
            return peakExpSpan(x[1], x[2]) + '(' + peakExpPct(x[0]) + ')';
          }).join('\n') || '—',
          single: segSingle.map(function (x) {
            return peakExpSpan(x[1], x[2]) + ' ' + x[3] + '(' + peakExpPct(x[0]) + ')';
          }).join('\n') || '—',
          acc50: acc50.map(function (x) {
            return x[1] + ' ' + peakExpHours(x[0]);
          }).join('\n') || '—',
          run50: run50.map(function (x) {
            return x[3] + ' ' + peakExpHours(x[0]) + '\n  ' + peakExpSpan(x[1], x[2]);
          }).join('\n') || '—',
          run70: run70.map(function (x) {
            return x[3] + ' ' + peakExpHours(x[0]) + '\n  ' + peakExpSpan(x[1], x[2]);
          }).join('\n') || '—'
        });
      });
      return rows;
    }

    /* 导出弹窗：选开始/结束日期（start/end），再点「导出」 */
    (function wirePeakExport() {
      var btn = document.getElementById('peak-export-open');
      var modal = document.getElementById('peak-export-modal');
      var startEl = document.getElementById('peak-export-start');
      var endEl = document.getElementById('peak-export-end');
      var rangeEl = document.getElementById('peak-export-range');
      var goBtn = document.getElementById('peak-export-go');
      var statusEl = document.getElementById('peak-export-status');
      if (!btn || !modal || !startEl || !endEl || !goBtn) { return; }

      var busy = false;

      function setStatus(text) {
        if (statusEl) { statusEl.textContent = text || ''; }
      }

      function setRangeText(text, isErr) {
        if (!rangeEl) { return; }
        rangeEl.textContent = text;
        if (isErr) { rangeEl.classList.add('is-error'); } else { rangeEl.classList.remove('is-error'); }
      }

      /* 校验起止日期，返回 { list: 区间内的可用归档日, error } */
      function resolveRange() {
        if (!days.length) { return { list: [], error: '没有可用的归档日期' }; }
        var s = startEl.value || '';
        var e = endEl.value || '';
        if (!s || !e) { return { list: [], error: '请选择开始日期和结束日期' }; }
        if (s > e) { return { list: [], error: '开始日期不能晚于结束日期' }; }
        var list = [];
        for (var i = 0; i < days.length; i++) {
          if (days[i] >= s && days[i] <= e) { list.push(days[i]); }
        }
        if (!list.length) {
          return {
            list: [],
            error: '所选区间内没有归档数据（可用范围 ' + days[0] + ' ~ ' + days[days.length - 1] + '）'
          };
        }
        return { list: list, error: '' };
      }

      function updateRange() {
        var info = resolveRange();
        if (info.error) {
          setRangeText(info.error, true);
        } else {
          var first = info.list[0];
          var last = info.list[info.list.length - 1];
          var txt = first + ' ~ ' + last + ' · 共 ' + info.list.length + ' 天';
          if (first !== startEl.value || last !== endEl.value) {
            txt = '所选 ' + startEl.value + ' ~ ' + endEl.value + '，其中可用归档 ' + first + ' ~ ' +
              last + ' · 共 ' + info.list.length + ' 天';
          }
          setRangeText(txt, false);
        }
        goBtn.disabled = busy || !!info.error;
        return info;
      }

      function openModal() {
        var idx = days.length ? curDayIdx() : -1;
        var d = idx >= 0 ? days[idx] : '';
        var lo = days.length ? days[0] : '';
        var hi = days.length ? days[days.length - 1] : '';
        startEl.min = lo;
        startEl.max = hi;
        endEl.min = lo;
        endEl.max = hi;
        startEl.value = d;
        endEl.value = d;
        setStatus('');
        updateRange();
        modal.hidden = false;
        lockPageScroll();
      }

      function closeModal() {
        if (busy) { return; }
        modal.hidden = true;
        unlockPageScroll();
      }

      function setBusy(b) {
        busy = b;
        goBtn.disabled = b || !!resolveRange().error;
        startEl.disabled = b;
        endEl.disabled = b;
        goBtn.textContent = b ? '导出中…' : '导出';
      }

      function saveBlob(bytes, filename) {
        var blob = new Blob([bytes], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          if (a.parentNode) { a.parentNode.removeChild(a); }
          URL.revokeObjectURL(url);
        }, 1500);
      }

      function doExport() {
        if (busy) { return; }
        var info = updateRange();
        if (info.error) { return; }
        var list = info.list;
        if (!window.XlsxPeak || typeof window.XlsxPeak.build !== 'function') {
          setStatus('导出组件未加载，请刷新页面后重试');
          return;
        }
        setBusy(true);
        setStatus('准备读取 ' + list.length + ' 天数据…');

        var failed = [];
        var i = 0;
        function next() {
          if (i >= list.length) { finish(); return; }
          var label = list[i];
          setStatus('正在读取数据 ' + (i + 1) + '/' + list.length + ' · ' + label);
          loadDay(label, function (err) {
            if (err || !dayOf(label)) { failed.push(label); }
            i++;
            next();
          });
        }

        function finish() {
          setBusy(false);
          try {
            var loaded = [];
            list.forEach(function (label) {
              var doc = dayOf(label);
              if (doc) { loaded.push([label, doc]); }
            });
            if (!loaded.length) {
              setStatus('所选日期区间数据读取失败，请稍后重试');
              return;
            }
            var rows = [];
            loaded.forEach(function (pair) {
              rows = rows.concat(peakExpRowsOf(pair[0], pair[1]));
            });
            rows.sort(function (x, y) {
              return peakExpCmpStr(x.date, y.date) || peakExpCmpStr(x.model, y.model);
            });
            if (!rows.length) {
              setStatus('所选日期区间没有可导出的机型（需存在单一产品 ≥ ' + PEAKEXP.single + '% 的时段）');
              return;
            }
            var start = loaded[0][0], end = loaded[loaded.length - 1][0];
            var bytes = window.XlsxPeak.build(rows, {
              overall: PEAKEXP.overall, single: PEAKEXP.single, run: PEAKEXP.run
            });
            var name = 'NPU峰值时段_整体' + PEAKEXP.overall + '_单一产品' + PEAKEXP.single + '_' +
              start.replace(/-/g, '') + '-' + end.replace(/-/g, '') + '.xlsx';
            saveBlob(bytes, name);
            var msg = '已导出 ' + rows.length + ' 行 · ' + start +
              (end !== start ? ' ~ ' + end : '');
            if (failed.length) { msg += '；' + failed.length + ' 天读取失败：' + failed.join('、'); }
            setStatus(msg);
          } catch (e) {
            setStatus('导出失败：' + (e && e.message ? e.message : String(e)));
          }
        }

        next();
      }

      function onRangeInput() {
        if (busy) { return; }
        setStatus('');
        updateRange();
      }

      btn.addEventListener('click', openModal);
      modal.addEventListener('click', function (ev) {
        var t = ev.target;
        if (t && t.getAttribute && t.getAttribute('data-peak-export-close')) { closeModal(); }
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && !modal.hidden) { closeModal(); }
      });
      startEl.addEventListener('change', onRangeInput);
      endEl.addEventListener('change', onRangeInput);
      startEl.addEventListener('input', onRangeInput);
      endEl.addEventListener('input', onRangeInput);
      goBtn.addEventListener('click', doExport);
    })();

    /* 顶部筛选的唯一分发点：四张汇总图 + 页面文案，一次全部重算 */
    function applyAll(st) {
      mounted.forEach(function (m) {
        m.chart.setOption(m.build(st), true);
      });
      updateCopy(st);
      renderModelHourTable(st);
      renderDetail(st);
      renderPeakHours(st);
      /* Runner tab 可见时才重绘（隐藏容器尺寸为 0，重绘会画成空图） */
      if (queueVisible()) { renderRunner(st); }
    }

    /* 部分浏览器选日期会同时触发 change 与 input，用状态指纹去重，避免重复重绘 */
    var lastKey = '';
    var lastDay = curDayIdx();

    function onChange() {
      var day = pickDay();          /* 顺手把越界的控件值收回最新一天 */
      var reset = day !== lastDay;  /* 切换日期：默认选中该天「全部可选时段」 */
      lastDay = day;
      var label = days[day];
      /* 切到还没取过的天：先把日包取回来再重算，
         否则会先用「空数据」画一版，等数据到了再跳一次。
         正在看 Runner 页时，runner 明细也一起补。 */
      var paint = function () {
        syncHours(reset);
        var st = windowState();
        var key = st.day + '|' + st.start + '|' + st.end;
        if (key === lastKey) { return; }
        lastKey = key;
        applyAll(st);
      };
      loadDay(label, function () {
        if (queueVisible()) { loadRunnerDay(label, paint); } else { paint(); }
      });
    }

    if (dateEl && dateEl.addEventListener) {
      dateEl.addEventListener('change', onChange);
      dateEl.addEventListener('input', onChange);
    }

    /* 资源类型下拉：选项由归档机型动态生成，默认选中第一个具体机型（跳过「全部」）；切换即整页重算 */
    (function wireCapPick() {
      var sel = document.getElementById('cap5min-model');
      if (!sel) { return; }
      CAP_MODELS.forEach(function (n) {
        var o = document.createElement('option');
        o.value = n;
        o.textContent = modelName(n) + (modelFamily(n) ? '（' + modelFamily(n) + '）' : '');
        if (modelNote(n)) { o.title = modelNote(n); }
        sel.appendChild(o);
      });
      cap5minPick = CAP_MODELS[0] || '全部';
      sel.value = cap5minPick;
      sel.addEventListener('change', function () {
        cap5minPick = sel.value;
        applyAll(windowState());
      });
    })();

    /* 资源池筛选：选项取所有归档日的并集；选中后整页重算，表格只展示该池的机型。
       并集取 index.js 的 IDX.poolNames（各天 clusters[].name，按天升序首次出现），
       不再为了下拉选项把 15 天的机型明细全取回来。 */
    (function wireMhPool() {
      var sel = document.getElementById('mh-pool');
      if (!sel) { return; }
      var seen = {};
      var names = (IDX && IDX.poolNames && IDX.poolNames.length) ? IDX.poolNames : (function () {
        var acc = [];
        days.forEach(function (d) {
          clustersOf(d).forEach(function (c) { acc.push(c.name); });
        });
        return acc;
      })();
      names.forEach(function (n) {
        if (seen[n]) { return; }
        seen[n] = 1;
        var o = document.createElement('option');
        o.value = n;
        o.textContent = clusterPoolName(n);
        sel.appendChild(o);
      });
      if (mhPool && !seen[mhPool]) { mhPool = ''; }
      sel.value = mhPool;
      sel.addEventListener('change', function () {
        mhPool = sel.value;
        applyAll(windowState());
      });
    })();

    applyAll(windowState());
  })();

  /* ---------- 速查表：项目 ↔ 仓库 / 资源池资源清单 ----------
   * 项目映射按所选日期取归档里的 repo_map：只收录当天有 pod 记录的仓库，
   * 社区归属沿用 config/community_repos.json，未命中的仓回落 organization。
   * 资源池清单取最新归档日的集群机型与在册卡数（与顶部日期筛选无关，属于静态参考）。 */
  (function initRefTables() {
    var REF = (typeof window !== 'undefined' && window.RESOURCE_REF) || {};
    var official = REF.communityRepos || {};

    var prjWrap = document.getElementById('ref-prj-wrap');
    var prjCountEl = document.getElementById('ref-prj-count');
    var repoCountEl = document.getElementById('ref-repo-count');
    var selEl = document.getElementById('ref-prj-select');
    var dateEl = document.getElementById('slot-date');
    var prjRows = [];

    /* 日期控件的值在另一个闭包里维护，这里只能自己读；越界时落到最新一天，
       与主图 pickDay 的口径保持一致。不要求该天数据已加载 —— 仓库映射走 IDX.repoMap。 */
    function currentDay() {
      var v = dateEl && dateEl.value ? dateEl.value : '';
      if (v && DAY_INDEX[v] !== undefined) { return v; }
      return days.length ? days[days.length - 1] : '';
    }

    /* 项目映射按「天」取：归档里的 repo_map 与「项目卡时与占比」同源，
       只收录当天有 NPU 卡时的仓库（各社区按卡时取前 6），
       社区归属沿用 community_repos.json，撞不到映射的仓回落 organization。
       这里优先取 index.js 里带过来的 IDX.repoMap（不依赖当天日包是否已加载），
       老链路（没有 index.js）再退回当天日包的 repo_map，最后退回静态映射兜底。 */
    function dayMap(dayLabel) {
      var a = dayOf(dayLabel);
      var rm = (IDX && IDX.repoMap && IDX.repoMap[dayLabel]) || (a && a.repo_map) || null;
      if (rm && Object.keys(rm).length) {
        var out = {};
        Object.keys(rm).forEach(function (k) { out[k] = (rm[k] || []).slice(); });
        return out;
      }
      var map = {};
      Object.keys(official).forEach(function (k) { map[k] = official[k].slice(); });
      projectsOf(dayLabel).forEach(function (p) {
        if (p.name === UNASSIGNED_NAME) { return; }
        var arr = map[p.name] || (map[p.name] = []);
        p.repos.forEach(function (r) {
          if (arr.indexOf(r.name) < 0) { arr.push(r.name); }
        });
      });
      return map;
    }

    function buildRows() {
      var map = dayMap(currentDay());
      prjRows = Object.keys(map).sort(function (a, b) {
        return a.localeCompare(b);
      }).map(function (name) {
        return {
          name: name,
          repos: map[name].slice().sort(function (a, b) {
            return a.toLowerCase().localeCompare(b.toLowerCase());
          })
        };
      });
      var seen = {};
      prjRows.forEach(function (r) {
        r.repos.forEach(function (x) { seen[x] = 1; });
      });
      if (prjCountEl) { prjCountEl.textContent = prjRows.length; }
      if (repoCountEl) { repoCountEl.textContent = Object.keys(seen).length; }
    }

    function fillSelect() {
      if (!selEl) { return; }
      var keep = selEl.value;
      selEl.innerHTML = '<option value="">全部项目</option>';
      prjRows.forEach(function (r) {
        var o = document.createElement('option');
        o.value = r.name;
        o.textContent = r.name;
        selEl.appendChild(o);
      });
      var ok = prjRows.some(function (r) { return r.name === keep; });
      selEl.value = ok ? keep : '';
    }

    function renderPrj() {
      if (!prjWrap) { return; }
      var pick = selEl ? selEl.value : '';
      var rows = pick ? prjRows.filter(function (r) { return r.name === pick; }) : prjRows;
      if (!rows.length) {
        prjWrap.innerHTML = '<div class="ref-empty">当天没有仓库执行记录</div>';
        return;
      }
      var html = '<table class="ref-table"><colgroup><col style="width:24%">' +
        '<col style="width:12%"><col style="width:64%"></colgroup>' +
        '<thead><tr><th>项目</th><th class="num">仓库数</th><th>仓库列表</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        html += '<tr><td class="prj">' + esc(r.name) + '</td>' +
          '<td class="num">' + r.repos.length + '</td><td>' +
          r.repos.map(function (x) {
            return '<span class="ref-repo">' + esc(x) + '</span>';
          }).join('') + '</td></tr>';
      });
      html += '</tbody></table>';
      prjWrap.innerHTML = html;
    }

    function refreshPrj() {
      buildRows();
      fillSelect();
      renderPrj();
    }

    if (selEl) { selEl.addEventListener('change', renderPrj); }
    /* 日期切换时速查表跟着换天：只展示所选日期有 pod 记录的仓库 */
    if (dateEl) {
      dateEl.addEventListener('change', refreshPrj);
      dateEl.addEventListener('input', refreshPrj);
    }
    refreshPrj();

    var poolWrap = document.getElementById('ref-pool-wrap');
    var poolNote = document.getElementById('ref-pool-note');
    /* 资源池清单取最新归档日的在册卡数：直接用 index.js 预算好的 IDX.lastPools
       （不用为了这张静态参考表把最新一天整包取回来） */
    var lastDay = (IDX && IDX.lastDay) || (days.length ? days[days.length - 1] : '');
    var pools = (IDX && IDX.lastPools && IDX.lastPools.length)
      ? IDX.lastPools.map(function (p) {
          return {
            name: p.name,
            models: (p.models || []).slice(),
            total: p.total || 0
          };
        })
      : (lastDay ? clustersOf(lastDay) : []).map(function (c) {
          var models = c.models.slice().sort(function (a, b) { return b.cards - a.cards; });
          return {
            name: c.name,
            models: models,
            total: models.reduce(function (s, m) { return s + m.cards; }, 0)
          };
        }).sort(function (a, b) { return b.total - a.total; });

    if (poolWrap) {
      if (!pools.length) {
        poolWrap.innerHTML = '<div class="ref-empty">当前没有可展示的资源池</div>';
        return;
      }
      var modelCnt = 0;
      var cardTotal = 0;
      var ph = '<table class="ref-table"><colgroup><col style="width:26%">' +
        '<col style="width:50%"><col style="width:24%"></colgroup>' +
        '<thead><tr><th>资源池</th><th>机型</th><th class="num">在册卡数</th></tr></thead><tbody>';
      pools.forEach(function (p) {
        modelCnt += p.models.length;
        cardTotal += p.total;
        p.models.forEach(function (m, i) {
          ph += '<tr>';
          if (i === 0) {
            ph += '<th class="ref-pool" rowspan="' + p.models.length + '">' +
              esc(clusterPoolName(p.name)) + '<span class="ref-pool__sum">' + fmt(p.total) + ' 卡</span></th>';
          }
          ph += '<td class="ref-model' + (modelNote(m.name) ? ' mdl-note' : '') + '"' + modelNoteAttr(m.name) + '>' +
            esc(modelName(m.name)) + '</td>' +
            '<td class="num">' + fmt(m.cards) + '</td></tr>';
        });
      });
      ph += '</tbody></table>';
      poolWrap.innerHTML = ph;
      if (poolNote) {
        poolNote.textContent = '按最新归档日 ' + lastDay + ' 的在册卡数统计：共 ' +
          pools.length + ' 个资源池 · ' + modelCnt + ' 项机型 · ' + fmt(cardTotal) + ' 卡。';
      }
    }
  })();

  /* ---------- 响应式 ---------- */
  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      instances.forEach(function (chart) {
        if (!chart.isDisposed()) {
          chart.resize();
        }
      });
    }, 160);
  });
})();

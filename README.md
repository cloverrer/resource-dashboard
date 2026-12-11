# 资源运营看板 · 数据采集与按天归档

> 从 pod-history-api 按整半点槽取 env 历史 → 每槽采完立刻折进「天级」一份归档 → 出页面数据包 `out/archive/YYYY/YYYY-MM/<date>.js`。

---

## 这是什么

资源运营看板的数据侧。脚本负责「取数 → 归档 → 合并」，页面只负责渲染。
所有落盘位置统一由 `lib/paths.py` 提供，脚本里不再写死相对路径。

一天只有一份数据，不再有「散窗口文件」：

| 层 | 位置 | 内容 | 是否入库 |
|---|---|---|---|
| 原始层 | `out/raw/<date>/` | `<cluster>.json`（当天该集群接口原始 env 记录，全字段，按 `env_id` 合并）+ `_capacity.json`（按 `snapshot_time` 累加的全部容量帧）+ `_day.json`（天级聚合，`schema=resource-day/1`） | 否 |
| 展示层 | `out/archive/YYYY/YYYY-MM/<date>.js` | `window.RESOURCE_DAYS['<date>']` | 是 |

采集中间态只在 `out/raw/_stage/<date>_<HHMM>-<HHMM>/` 里存在（`<cluster>.json` + `_capacity.json` + `_window.json`）。
`_window.json` **最后写**，作为「该槽已采完」的标记，`lib/daily.fold_stage()` 只折带标记的槽；折完即删（`--keep-stage` 可留）。

---

## 目录结构

```
resource-dashboard/
├── collect_day.py          # 定时/回填入口：按整半点槽取数 → staging 槽 → 立刻折进天级
├── emit_archive_js.py      # 读天级归档 → 出页面数据包 out/archive/YYYY/YYYY-MM/<date>.js
├── agg_projects.py         # 跨窗口按 env_id 合并，核对社区排名口径
├── retry_cluster.py        # 单集群补采某个槽，原地修补天级归档
├── lib/
│   ├── paths.py            # 路径单一真源（RAW_DIR / ARCHIVE_DIR / PARTS_DIR ...）
│   ├── daily.py            # 天级折库内核：槽并集覆盖、每小时占用累加、卡数取最新帧
│   └── rawio.py            # 原始归档读写层，.json 与 .json.gz 都认
├── tools/                  # 探针、检查与归档打包脚本
│   ├── build_manifest.py   # 把 out/archive 下所有按日数据包合并成 out/archive/days.js
│   ├── probe_*.py          # 接口/字段探查
│   ├── inspect_day_js.py   # 检查页面数据包内容
│   └── plain_raw.py        # 一次性：gz → 明文 json
└── out/
    ├── html/               # 页面（index.html + js/，数据由 js/days.js 注入，页面内自包含）
    ├── raw/                # 原始层（不入库；<cluster>.json / _capacity.json / _day.json）
    ├── archive/            # 展示层（入库；按日 YYYY/YYYY-MM/<date>.js + 合并包 days.js）
    ├── parts/              # 旧聚合分片，--use-parts 复用（不入库）
    ├── work/               # 临时验证产物（不入库）
    └── logs/               # 采集日志（不入库）
```

---

## 快速开始

环境：**Python 3.10+**，纯标准库，无需 pip install；`tools/*.js` 检查脚本需要 Node。

```powershell
# 统一入口：采集/补采一条命令串完（env → 容量快照 → 机型台账 → 重出页面），每个阶段 5 线程
python run_pipeline.py --slot                                            # 定时增量：按游标采到当前整点
python run_pipeline.py --backfill --start 2026-12-05T00:00 --end 2026-12-11T11:00
python run_pipeline.py --date 2026-12-11                                 # 单日（按 6 小时窗口切分）

# 需要只跑某一阶段时，仍可单独调用：
# 只采 env（不重出页面，交给后续统一收口）
python collect_day.py --slot --threads 5 --gap 5 --no-publish
# 批量补采：从正式日前一天 00:00 连续采到现在（预热日 + 正式日，纯 created/released）
python collect_day.py --backfill --until 2026-11-30T00:00 --threads 5
# 只补容量快照
python tools\backfill_capacity.py --start 2026-12-05T00:00 --end 2026-12-11T11:00 --threads 5

# 出页面数据包：预热日加 --warmup（归档保留，日期控件不列出）
python emit_archive_js.py --date 2026-11-30 --out .\out\archive\2026\2026-11\2026-11-30.js --warmup
python emit_archive_js.py --date 2026-12-01 --out .\out\archive\2026\2026-12\2026-12-01.js
python emit_archive_js.py --date 2026-12-02 --out .\out\archive\2026\2026-12\2026-12-02.js

# 把 out/archive 下所有按日数据包合并成 days.js（同时同步一份到 out/html/js/days.js）
python tools\build_manifest.py
```

**并发语义**：`run_pipeline.py` 的 `--threads 5` 对四个阶段统一生效 ——
env 采集（同一槽内 5 个集群接口并发，时间段仍严格串行）、容量快照（6 小时分片 5 路并发）、
机型台账（5 个 CDP 抓取进程并发）、出包（5 个 emit 子进程并发）。
env 采集一个槽采完、落盘、折库之后才推进下一个槽，所以磁盘上不会出现缺口的槽。

重跑不重复请求：`collect_cluster()` 命中 `out/raw/_stage/<槽>/<cluster>.json` 就直接复用；确需重采加 `--refresh`。
天级已折过的槽不会再被重放（staging 折完即删），要整体重来就清 `out/raw` 与 `out/archive`。

只补某个 502/504 的集群（槽与集群必须还在天级归档的 `meta.failed` 里）：

```powershell
python retry_cluster.py --date 2026-11-30 --slot 14:00-14:30 --cluster cn12-001
```

---

## 天级归档（排查缺卡 / 缺时段）

一天只有 `out/raw/<date>/_day.json` 一份（`schema = resource-day/1`），不用再开几十个文件：

| 键 | 内容 |
| --- | --- |
| `window.slots[]` | 当天采到的整半点槽 `{start_cst, end_cst, hours}`，按时间正序；缺哪个槽一眼可见 |
| `window.start_cst / end_cst / hours` | 首槽起点 / 末槽终点 / 覆盖小时数（按槽并集算） |
| `heatmap.hour_coverage_seconds[24]` | 每小时被槽覆盖的秒数（槽首尾相接，天然不重叠） |
| `heatmap.clusters[]` | 每池 `total_cards / used_cards_now / occupied_by_hour[24] / coverage_seconds[24] / occupied_avg_by_hour[24] / pods / pods_with_cards / status` |
| `heatmap.totals_by_hour / totals_avg_by_hour` | 全站每小时占用卡时 / 平均在线卡数 |
| `heatmap.occupied_card_hours / capacity_card_hours / utilization` | 当天口径的三个总量 |
| `capacity.clusters{}` | 每池**最新一帧**快照 `{total_cards, used_cards_now, snapshot_time}` |
| `meta.failed[]` | 采失败的 `{slot, cluster}`，用 `retry_cluster.py` 补 |
| `meta.slots_merged / sources / generated_at` | 记账 |

掉卡（`total_cards` 变小）要看**全部**快照帧，在 `out/raw/<date>/_capacity.json`：`fetch_capacity()` 的原始响应按 `snapshot_time` 累加成数组，`emit_archive_js.py` 从这份原始层算「时间段内的掉卡情况」。

字段名有个坑：**顶层**是 `hour_coverage_seconds`，**集群行内**是 `coverage_seconds`（`charts.js` 两条读法不同，`lib/daily.py` 的 `recompute()` 按此写入）。

---

## 采集口径

- **接口**：`GET https://pod-history-api.test.osinfra.cn/api/v1/envs/history`，参数 `start_time` / `end_time`（UTC，`%Y-%m-%dT%H:%M:%SZ`）、`match_mode=<created|released|overlap>`、`cluster=<name>`；`verify=False`。
- **取数口径（delta）**：每槽每集群只发 `created`（本槽新建）+ `released`（本槽结束）两个秒级请求，再并上「跨槽存活集」得到与 overlap 等价的全集：
  `overlap(槽) = 存活集 ∪ created(槽) ∪ released(槽)`，`新存活集 = (存活集 ∪ created) − released`。
  存活集落 `out/raw/_alive.json`（带 `as_of` 标记）；常驻 `--slot` 链路不发任何 overlap 请求。
- **预热日**：delta 冷启动（`_alive.json` 缺失/断档）时以空集起步，槽前就存在且仍存活的 env 会缺。
  补救＝往前多采一天再收正式日：`--backfill --until <正式日前一天 00:00>`，让正式日窗口的存活集已累积到跨天任务；
  跨天任务按各天窗口裁剪，前后两天都会写进各自的 raw 与归档。预热日的页面数据包用 `--warmup` 打标，日期控件不列出。
- **按 cluster 分接口取**，13 个集群：`gy-004 cn12-001 sz-lab gy-005 verl-hb3 aiframework-hb3 hk-001 gy-001 gy003 wlcb-001 sh-002 sh-001 gy006`。同一槽内这些接口共用线程池并发（`--threads` 定池大小），槽与槽之间串行。
- **整点槽**：`SLOT_MINUTES = 60`，`align_slot()` 把当前时刻按 CST 向下取整到 `:00`；`out/raw/_cursor.json` 记 `last_end_cst`，只有槽采完且不是「全集群失败」才推进游标，保证首尾相接不断档。
- **502 重试**：命中网关 502 限流时，当前线程原地 `sleep 30s` 后原样重试当前请求（最多 3 次），不改口径、不拆窗。
- **容量分母**：`GET /api/v1/clusters/capacity` 的 `total_cards`，整份响应落 `_capacity.json`；分母按「整点小时数 × 卡数」算，即 `total_cards × Σ(槽覆盖秒数)/3600`。
- **时间**：接口存 UTC；北京时间 16:00–16:30 即 `08:00Z–08:30Z`。
- **env 合并**：`env_id` 为主键；`created_at` 取最早非空；`expires_at` 后窗有值即回填；始终无 `expires_at` 的视为持续运行，统计到 `min(当前时刻, 全局窗口末尾)`。
- **社区名**：取 `extend_env_comments.organization` 原值，取不到依次兜底 `job_repository / repository_url / repository` 首段，仍取不到的归「未归属」；只输出数据里真实出现过的社区，不补硬编码名单。

---

## 原始字段

顶层 15 个：`env_id` `name` `cluster` `status` `created_at` `expires_at` `ttl_seconds` `duration` `wait_duration` `groups` `extend_env_comments` `resource_summary` `node_ip` `npu_list` `source`。

`resource_summary.devices[]` 每个设备 7 个：`cpu` `memory` `npu` `pool` `res_type` `device_model` `group`。

两个实测坑：

- `pool` 基本为空（11,330 个设备里只有 117 个有值），**「资源池」维度只能用 `cluster`**。
- `collect_day.py` 只落 `envs` 数组，接口响应外壳（total / 分页）未归档。

完整样例直接看 `out/raw/<date>/cn12-001.json`（按天合并后，同一个 `env_id` 只留一条）。

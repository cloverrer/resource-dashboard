# AtomGit 排队任务查询 API 速查

> 目标：**只查 AtomGit 的排队任务**（GitHub 仅作附录保留，非本轮目标）。
> 状态：接口已存档；采集脚本尚未实现（暂不拉取）。
> 实测（2026-12-04）：`api.atomgit.com` 的 **v8 接口对公开仓库支持匿名访问**，已实测跑通。
> （过程中曾出现 429 —— 那是共享匿名账号 `p_repoRobot` 的**临时**额度用尽，稍后自行恢复，不需要 token。）

---

## 0. 结论：AtomGit 查不到「排队任务」

**实测已确认：AtomGit 没有「排队 / 等待调度」这一运行状态。**

- 入口仍然是仓库级 `GET /api/v8/repos/{owner}/{repo}/actions/runs`（配 `status` 过滤），
  但官方枚举 `COMPLETED / RUNNING / FAILED / CANCELED / IGNORED / PAUSED / SUSPEND` 里**没有 `QUEUED`**。
- 把 **84 个社区仓库全扫一遍**：`status=PAUSED` 和 `status=SUSPEND` 的 `total_count` **全部为 0**。
- 这不是「过滤失效」造成的假 0：同一接口 `RUNNING=1`、`COMPLETED=775`、`FAILED=906` 都返回了真实值（正对照通过）；
  而不存在的值（`QUEUED`/`WAITING`/`PENDING`/`FOO`）一律静默返回 `total_count=0`（负对照）。
- 实际出现过的状态只有 **`COMPLETED` / `FAILED` / `RUNNING` / `CANCELED`**；`pause_time` 全样本为 **0**；
  800 条样本里**没有一条** `start_time == 0`（即不存在"已触发、未开跑"的记录）。

**推论**：在 AtomGit 上，等待 runner 的任务**要么不产生运行记录（因此查不到），要么直接表现为 `RUNNING`**。
这与「一直分配不到的拿不到」是同一个平台侧缺口 —— **排队任务这条路，AtomGit 走不通**。
（组织级 `job-history` 也不行：只有 `state` / `duration`，没有入队时间、没有排队时长。）

> **2026-12-07 复测补充**：run 级确实**没有 `queued`**（带/不带 status 的全文扫描都 0 命中）；
> 但 **job 级存在 `QUEUED` 状态**（`Ascend/pytorch` 实测 62 条），可据此直接识别排队作业、算等待时长 —— 详见 **1.4 / 1.5**。

---

## 附录 A. GitHub Actions（非本轮目标，仅备查）

- Base: `https://api.github.com`
- 版本头: `X-GitHub-Api-Version: 2026-03-10`（当前最新；**不带头会默认走 2022-11-28**）
- 认证: `Authorization: Bearer <PAT>`（细粒度 token 需 `Actions: read`）

| 用途 | 方法与端点 |
|---|---|
| 运行列表（**查排队**） | `GET /repos/{owner}/{repo}/actions/runs` |
| 单工作流运行列表 | `GET /repos/{owner}/{repo}/actions/workflows/{workflow_id}/runs` |
| 运行下的作业 | `GET /repos/{owner}/{repo}/actions/runs/{run_id}/jobs`（`?filter=all` 含历史 attempt） |
| 单作业 | `GET /repos/{owner}/{repo}/actions/jobs/{job_id}` |
| 组织仓库清单 | `GET /orgs/{org}/repos` |
| 组织级运行列表 | **不存在**（组织作用域只有 cache / runners / secrets / permissions / policies） |

**list runs 关键查询参数**：`status`、`created`、`branch`、`event`、`head_sha`、`actor`、`per_page`(≤100)、`page`。

- `status` 可选值：`queued`、`waiting`、`pending`、`requested`、`in_progress`、`completed` 等 —— 查排队用 **`?status=queued`**。
- `created` 支持日期区间语法：`created=2026-12-01..2026-12-04`（唯一能往回看的参数）。

**排队时长**
- run 级：`created_at`（入队）→ `run_started_at`（runner 接手）
- job 级：`created_at`（入队）→ `started_at`（被接手）

**示例**

```bash
curl -L \
  -H "Accept: application/vnd.github+json" \
  -H "Authorization: Bearer $GH_TOKEN" \
  -H "X-GitHub-Api-Version: 2026-03-10" \
  "https://api.github.com/repos/Ascend/op-plugin/actions/runs?status=queued&per_page=100"
```

**限制**
- 无组织/社区级聚合，只能按仓库 fan out。
- 单次带过滤查询最多返回 **1000 条**；命中记录超 **2500** 时 `total_count` 显示 `2500+`，需加日期区间缩窗。
- 历史受保留期限制：2026-10-01 起 run/check/status 元数据遵循 Actions 保留策略（**默认 90 天**，公共库上限 90 天），超期自动删除且**无导出**。
- `status` 是**当前状态** → **查不到「过去某时刻的排队」**，只能按 `created` 区间枚举后重建：`created_at → run_started_at`。
- 优化：带 `If-None-Match`（ETag）轮询，`304 Not Modified` **不计速率配额**。

---

## 1. AtomGit（原 GitCode）Actions

- Base: **`https://api.atomgit.com`**（`api.gitcode.com` 为旧域，`.well-known/openapi.json` 301 永久跳转到 AtomGit）
- 文档：接口索引 `https://atomgit-api-doc.atomgit.com/llms.txt`；Actions 分组 `.../17.actions/`
- **版本域：actions 全部在 `/api/v8`**；相同路径用 `/api/v5` 请求一律 **404**（v5 只服务仓库/PR/issue/files/模型）。
- 认证：`access_token` query 参数，或 `Authorization: Bearer` / `PRIVATE-TOKEN` 头。**公开仓库的 v8 读接口可匿名**（已实测）。
- 限流：文档约 **400/分、4000/时**；实测撞过 **429**（`Limited account: p_repoRobot`，共享匿名账号 10 万次/时额度，**临时性**，会自行恢复）。

### 1.1 仓库级

| 用途 | 方法与端点 |
|---|---|
| 流水线列表 | `GET /api/v8/repos/{owner}/{repo}/actions/workflows` |
| 运行记录列表（**唯一入口**） | `GET /api/v8/repos/{owner}/{repo}/actions/runs` |
| 运行详情（stages[].jobs[]） | `GET /api/v8/repos/{owner}/{repo}/actions/runs/{run_id}` |
| 作业与步骤 | `GET /api/v8/repos/{owner}/{repo}/actions/runs/{run_id}/jobs` |
| 单作业详情 | `GET /api/v8/repos/{owner}/{repo}/actions/runs/{run_id}/jobs/{job_id}` |
| 作业日志 zip | `GET /api/v8/repos/{owner}/{repo}/actions/runs/{run_id}/jobs/{job_id}/download_log` |
| 停止 / 重试 / 重跑 | `POST .../runs/{run_id}/stop`、`/retry`、`/rerun` |
| 手动触发 | `POST .../actions/workflows/{workflow_id}/dispatches` |
| Artifacts | `GET .../actions/artifacts`、`.../runs/{run_id}/artifacts`、`.../artifacts/{artifact_id}[/{archive_format}]` |

**workflows 返回**：`total_count`、`workflows[]`（`workflow_id`、`file_path`、`name`、`state`）。

**runs 查询参数**：`event`(MR / Push / Manual / Note)、`status`、`branch`、`executor`、`pull_request_id`、`workflow_id`、`workflow_name`、`per_page`(≤100，默认 20)、`page`、**`startTime` / `endTime`（时间戳，原生历史区间）**。

**status 枚举**：`COMPLETED`、`RUNNING`、`FAILED`、`CANCELED`、`IGNORED`、`PAUSED`、`SUSPEND`，**另有 `INIT`**（带 status 过滤时不容易撞到，见 1.4）。
> ✅ **已实测**：`PAUSED` / `SUSPEND` 在 84 个仓库中命中数均为 **0**；实际出现 `COMPLETED`/`FAILED`/`RUNNING`/`CANCELED`，偶尔出现 `INIT`。
> 传入不存在的值（`QUEUED`/`WAITING`/`PENDING`/`FOO`）**不报错、静默返回空**，所以判断状态是否存在必须配正对照。
> `pause_time` 全样本为 0。

**runs 返回字段**：`workflow_run_id`、`workflow_id`、`workflow_name`、`file_path`、`title`、`status`、`event`、`run_number`、`head_branch`、`head_sha`、`pull_request_id`、`actor{id,object_id,login,name}`、`start_time`（**毫秒时间戳**）、`end_time`、`pause_time`（毫秒）。

### 1.2 组织级（跨仓库，但无排队信息）

| 用途 | 方法与端点 |
|---|---|
| 组织 Runner Group 列表 | `GET /api/v8/orgs/{org}/actions/runner-groups` |
| Runner Group 详情 | `GET /api/v8/orgs/{org}/actions/runner-groups/{runner_group_id}` |
| Group 下主机 Runner | `GET /api/v8/orgs/{org}/actions/runner-groups/{runner_group_id}/runners` |
| Group 下 K8S Runner | `GET /api/v8/orgs/{org}/actions/runner-groups/{runner_group_id}/runner-sets` |
| **Runner 资源的 Job 执行历史** | `GET /api/v8/orgs/{org}/actions/runner-resources/job-history` |
| 有权访问 Group 的仓库列表 | `GET /api/v8/orgs/{org}/actions/runner-groups/{runner_group_id}/shared-namespaces` |

**job-history（组织级，跨仓库）**
- 参数：`org`(path)、`access_token`(query，**必填**)、`page`、`per_page`、**`start_time_begin` / `start_time_end`（`yyyy-MM-dd HH:mm:ss`）**
- **不允许匿名**，必须带 token。
- 返回：`page_num` / `page_size` / `total` / `page_count` / `content[]`
- `content[]` 字段：`state`、`duration`、`org_namespace_id`、`repo_namespace_id`、`job_run_id`、`job_id`、`job_external_id`、`job_name`、`pipeline_external_id`、`pipeline_origin_id`、`pipeline_run_id`、`pipeline_name`、`runs_on`、`start_time`、`complete_time`
- ⚠️ **没有「入队时间」，也没有等待/排队时长字段**（只有 `duration` = 执行时长）；能"按 org 一把拿到跨仓库 job 历史"，但**算不出排队等待**。

### 1.3 示例

```bash
# 仓库级运行记录（公开仓库可匿名；建议带 UA 头）
curl -L "https://api.atomgit.com/api/v8/repos/cann/ascend-transformer-boost/actions/runs?per_page=100"
# 带状态过滤（PAUSED / SUSPEND 实测恒为 0）
curl -L "https://api.atomgit.com/api/v8/repos/cann/ascend-transformer-boost/actions/runs?status=PAUSED&per_page=100"
# 组织级 job 执行历史（必带 token，支持时间区间）
curl -L "https://api.atomgit.com/api/v8/orgs/cann/actions/runner-resources/job-history?access_token=$GC_TOKEN&page=1&per_page=100&start_time_begin=2026-12-01%2000:00:00&start_time_end=2026-12-04%2023:59:59"
```

**备选（企业侧）**：华为云 CodeArts Pipeline 也提供「查询 GitCode 流水线运行记录」
`POST /v6/{domain_id}/api/pac/pipelines/actions`，但需 domain_id + AK/SK 的云侧鉴权，非 GitCode 直连 token。

### 1.4 不带 status 的原始返回里有没有 queued？（2026-12-07 复测）

思路：既然 `status=PAUSED/SUSPEND` 那套是「靠服务端过滤去推断」，这次改成
**不带任何 status** 拉一份原始 runs，再对整段 JSON 文本做正则全文扫描。

- 样本：5 个仓库（`cann/ascend-transformer-boost`、`Ascend/op-plugin`、`Ascend/pytorch`、`Ascend/mind-cluster`、`openUBMC/webui`），各拉 `runs?per_page=100`（**不带 status**）。
- 对原始 JSON 全文跑正则 `queued|queue|waiting|pending|enqueued`（含 actor、时间戳等所有嵌套字段）。
- **结果：0 命中** —— 返回体里根本不存在 `queued` 字样。
- 运行记录数组的键名是 **`workflow_runs`**（不是 `runs`/`content`），`total_count` 仍是全量。
- 本页 500 条 run 的 status 分布：`FAILED 203 / COMPLETED 199 / CANCELED 53 / RUNNING 44 / INIT 1`。
- run 对象字段固定 15 个：`workflow_run_id workflow_id workflow_name file_path title status event run_number head_branch head_sha pull_request_id actor start_time end_time pause_time`。**没有任何 queue\* 字段**；每条 run 的 `start_time` 都有值。

**唯一接近「排队」的东西在作业级**：

- 作业级 status 比 run 级多一个 **`INIT`**。一个 RUNNING 的 run 下钻 jobs，81 个作业里 79 个是 `INIT`，
  这些 `INIT` 作业的 **`apply_time` / `start_time` / `end_time` 三者全为 null** → 即「已创建、尚未来跑」（依赖未满足的后续作业）。
- 作业对象含两个关键时间：**`apply_time`**（向 runner 申请资源的时刻）与 **`start_time`**（真正开跑时刻），
  `start_time − apply_time` ≈ **等待调度时长**（实测样本 22–31s）。这是 AtomGit 上唯一能近似度量「排队」的口径。
  ⚠️ `apply_time` 并非每个作业都有（部分 RUNNING 作业该字段为 null），只能对有值的作业算。
- run 级 `INIT` 很少且瞬时（复测中一次抓到 1 条，约一分钟后重拉已变 RUNNING），**没有稳定可查的 run 级排队态**。

**结论（修正）**：GitCode/AtomGit **run 级**没有任何 `queued` 字样，也没有 run 级排队态；
但 **job 级存在 `QUEUED` 状态**（见 1.5），可据此直接识别排队作业 —— 比 `INIT`+`apply_time` 的近似口径可靠。

复测口径：按 `owner/repo` 逐个拉 `<repo>/actions/runs` 后下钻 `/jobs`，扫 `status` 分布；一次性探针脚本已在入库前清理，不再保留。

### 1.5 job 级有没有 queued？（2026-12-07 实扫 → **有**）

**首次快照**（`Ascend/MindSpeed-Bridge`，最新 40 run 的**全部 job**，token 鉴权）：
`COMPLETED 234 / FAILED 37 / INIT 7 / CANCELED 1 / IGNORED 1` —— **没撞到 `QUEUED`**，
body 全文扫 `queue` 也是 0 命中。当时据此写下"job 级没有 queued"，**但这是样本假象**——该仓库那一刻没有正在排队的作业。

**换社区复测**（`Ascend/pytorch`，近 24h、50 run）——作业状态分布：
`COMPLETED 794 / RUNNING 113 / QUEUED 62 / CANCELED 25 / FAILED 5`。

> ✅ **结论纠正：job 级确实存在 `QUEUED` 状态**（`QUEUED 62` 条）。run 级没有、官方文档 `jobs.status` 未列，
> 但 API 实际会返回。`QUEUED` 作业的 `apply_time` 有值、`start_time` 为空 → 就是"已申请资源、还没开跑"，
> **当前已等待时长 = `now − apply_time`**（样本 3m39s ~ 3m48s）。

**判定口径（重要）**：

- 取排队作业应**直接判 `job.status == "QUEUED"`**，再算 `now − apply_time`。
- ⚠️ 不要用「`apply_time` 有值 + `start_time` 为空」**不看 status** 去筛，会误伤：
  `openUBMC/webui` 命中 3 条、MindSpeed-Bridge 命中 14 条，但绝大多数是 `FAILED`/`CANCELED`
  （从没开跑的终态，时间戳停在好几天前），**并非排队**。

**多社区现状（2026-12-07 近 24h 抽样）**：

| 社区 / 仓库 | job 状态分布 | 有 QUEUED？ |
|---|---|---|
| AscendForPyTorch / `Ascend/pytorch` | `COMPLETED 794 / RUNNING 113 / QUEUED 62 / CANCELED 25 / FAILED 5` | ✅ 62 |
| MindSpeed / `Ascend/MindSpeed-Bridge` | `COMPLETED 33 / FAILED 7`（apply_time 落窗样本） | ❌ 0 |
| openUBMC / `openUBMC/webui` | `COMPLETED 94 / CANCELED 6 / FAILED 5 / RUNNING 2` | ❌ 0 |

**一句话**：GitCode/AtomGit **job 级有 `QUEUED`**——按 `status=="QUEUED"` 取当前排队作业、
`now − apply_time` 即已等待时长；已开跑 job 的 `start_time − apply_time` 即历史排队时长。是否有 QUEUED 取决于该仓库此刻的排队情况。

---

## 2. 社区 ↔ owner 对照

来源：`config/community_repos.json`（13 社区 / 84 仓库，仓库为 `owner/repo` 全名）。

| owner | 社区 |
|---|---|
| `Ascend` | Ascend-CANN / AscendForPyTorch / MindCluster / MindIE / MindSpeed / MindStudio / BeiMing-I(部分) |
| `cann` | Ascend-CANN |
| `openeuler` | BeiMing-I(部分) |
| `kunpengcompute` | HPCKit |
| `boostkit` | boostkit |
| `openUBMC` | openUBMC |
| `sgl-project` | SgLang |
| `vllm-project` | vllm-ascend |
| `triton-lang` | Triton_Ascend |

**owner = 仓库全名斜杠前那一段（org/user），repo = 斜杠后那段（不带 .git）。**
一个社区会**跨多个 owner**（如 BeiMing-I = Ascend + openeuler，Ascend-CANN = Ascend + cann），
因此**不存在「传一个 owner 拿全社区」**；AtomGit 的 `orgs/{org}/...job-history` 也只能覆盖**单个 owner(org)**，不能跨 owner。

---

## 3. 两侧排队口径对照

| 维度 | GitHub Actions | AtomGit Actions |
|---|---|---|
| 排队态 | `status=queued`（显式、可查） | **不存在正式排队态**；仅作业级 `INIT` + `apply_time→start_time` 近似（见 1.4） |
| 运行列表 | 仓库级 | 仓库级 |
| 组织级跨仓库 | 无 | 有：`orgs/{org}/.../job-history`（但无等待时长） |
| 历史区间 | `created=日期区间`（单次 ≤1000 条） | 仓库级 `startTime/endTime`；组织级 `start_time_begin/end` |
| 入队时间字段 | `created_at`（可算等待） | **无** |
| 数据保留 | 默认 90 天（超期删除、无导出） | 不详（待确认） |
| 认证 | Bearer PAT | access_token / Bearer / PRIVATE-TOKEN；**公开仓 v8 可匿名** |

**一句话**：要查「排队任务」，GitHub 有原生 `status=queued`，AtomGit **没有**。

---

## 4. 实测记录（2026-12-04）

| 探测 | 结果 |
|---|---|
| `api.atomgit.com/api/v8/repos/cann/ascend-transformer-boost/actions/workflows`（匿名） | `200`，`total_count=9` |
| 同上 `/actions/runs?per_page=100`（匿名） | `200`，`total_count=1843`，本页 100 条 |
| `status=RUNNING` / `COMPLETED` / `FAILED`（正对照） | `200`，`1` / `775` / `906` —— **过滤有效** |
| `status=PAUSED`（**84 个仓库全扫**） | 全部 `200`，`total_count=0` |
| `status=SUSPEND`（**84 个仓库全扫**） | 全部 `200`，`total_count=0` |
| `status=QUEUED` / `WAITING` / `PENDING` / `FOO`（负对照） | `200`，`total_count=0`（未识别值静默返回空，不报错） |
| 最新 100 条运行的状态分布 | `COMPLETED / FAILED / RUNNING / CANCELED`，无其它状态 |
| `pause_time != 0` 的记录数 | `0` |
| `start_time == 0` 的记录数（4 仓 × 2 页 = 800 条） | `0`（不存在"已触发未开跑"） |
| 匿名请求撞 429（`Limited account: p_repoRobot`） | 临时额度用尽，稍后自行恢复，非鉴权问题 |
| `api.atomgit.com/.well-known/openapi.json` | `301` 跳转 AtomGit |
| GitHub `repos/Ascend/op-plugin/actions/runs`（带 pr-rca 的 PAT） | `200`，返回记录含 `created_at` |
| **2026-12-07** 5 仓 `runs?per_page=100`（**不带 status**），全文正则 `queue…` | `200`，**0 命中**；数组键名=`workflow_runs` |
| **2026-12-07** 500 条 run 的 status 分布 | `FAILED 203 / COMPLETED 199 / CANCELED 53 / RUNNING 44 / INIT 1` |
| **2026-12-07** RUNNING run 下钻 jobs | 81 作业中 79 个 `INIT`（时间字段全 null）；`apply_time→start_time` 差值 22–31s |
| **2026-12-07** MindSpeed-Bridge 最新 40 run 全 job 状态 | `COMPLETED 234 / FAILED 37 / INIT 7 / CANCELED 1 / IGNORED 1`，**无 queued**，body 无 queue |
| **2026-12-07** MindSpeed-Bridge 24h `start_time−apply_time` 排队时长 | 40 job：平均 `1m17s`、中位 `12s`、最长 `25m59s`、最短 `11s`；此刻真排队 0 条 |
| **2026-12-07** `Ascend/pytorch` 近 24h、50 run | 出现 **`QUEUED` 62** 条 → **job 级有排队态**；状态分布 `COMPLETED 794/RUNNING 113/QUEUED 62/CANCELED 25/FAILED 5` |
| **2026-12-07** `openUBMC/webui` 近 24h、12 run | 无 QUEUED：`COMPLETED 94/CANCELED 6/FAILED 5/RUNNING 2` |
| **2026-12-07** 带 token 请求响应头 | 无 `X-RateLimit-*`；`X-OAuth-Scopes` 全 `read_*`（含 `read_action`/`read_repository`） |

### 待确认
1. 组织级 `job-history` 的 `state` 取值集合，以及能否体现「等待调度」（需 token）。
2. AtomGit 仓库级 `startTime` / `endTime` 与 `status` 组合过滤是否可用。
3. AtomGit 历史保留期。

---

## 参考

- AtomGit 接入导航：https://atomgit.com/llms.txt
- AtomGit API 索引：https://atomgit-api-doc.atomgit.com/llms.txt
- AtomGit Actions 概览：https://atomgit-api-doc.atomgit.com/17.actions/overview.html
- AtomGit 仓库运行记录：https://atomgit-api-doc.atomgit.com/17.actions/255.get_all_pipeline_run_records_of_the_repository.html
- AtomGit 组织 Job 执行历史：https://atomgit-api-doc.atomgit.com/17.actions/274.query_job_execution_history_of_runner_resource.html
- 旧域 GitCode 接口文档：https://docs.gitcode.com/docs/apis/
- GitHub 运行列表：https://docs.github.com/zh/rest/actions/workflow-runs
- GitHub Actions 端点总览：https://docs.github.com/en/rest/actions
- GitHub 工作流作业：https://docs.github.com/en/rest/actions/workflow-jobs
- GitHub API 版本：https://docs.github.com/en/rest/about-the-rest-api/api-versions
- GitHub 查询结果上限变更：https://github.blog/changelog/2026-09-25-changes-to-query-results-in-the-github-actions-api-and-ui/
- CodeArts 流水线运行记录：https://support.huaweicloud.com/api-pipeline/ListActionsPipelineRuns.html

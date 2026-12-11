# 采集任务体检 —— 判断常驻循环是否在跑、跑到哪一步
# 用法：双击本文件，或在项目目录执行 powershell -NoProfile -ExecutionPolicy Bypass -File .\check_collect.ps1
$ErrorActionPreference = 'SilentlyContinue'
$root = $PSScriptRoot
Set-Location $root
$now = Get-Date

Write-Host ""
Write-Host ("==== 采集任务体检  " + $now.ToString('yyyy/MM/dd HH:mm:ss') + " ====") -ForegroundColor Cyan

# 1) 进程：循环本体 + 当前采集子进程
$loop = @(Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -match 'run_collect_loop' })
$coll = @(Get-CimInstance Win32_Process -Filter "Name='python.exe'" | Where-Object { $_.CommandLine -match 'collect_day' })
if ($loop.Count) { Write-Host ("[循环] 运行中   PID=" + (($loop | ForEach-Object { $_.ProcessId }) -join ',')) }
else             { Write-Host "[循环] 未运行   （自启=登录时启动；手动可双击 start_collect_loop.cmd）" }
if ($coll.Count) { Write-Host ("[采集] 采集中   PID=" + (($coll | ForEach-Object { $_.ProcessId }) -join ',')) }
else             { Write-Host "[采集] 空闲      （正常：等下一个整半点）" }

# 2) 采集暂存槽：采集中会在这里逐个写集群 json，采完落 _window.json 后折库并清空
$stage = Get-ChildItem 'out\raw\_stage' -Directory | Sort-Object Name -Descending | Select-Object -First 1
if ($stage) {
  $files = @(Get-ChildItem $stage.FullName -File)
  $last = ($files | Sort-Object LastWriteTime -Descending | Select-Object -First 1).LastWriteTime
  $fin = Test-Path (Join-Path $stage.FullName '_window.json')
  $state = if ($fin) { '已采完待折库' } else { '采集中' }
  Write-Host ("[暂存] " + $stage.Name + "  文件=" + $files.Count + "  最后写入=" + $last.ToString('HH:mm:ss') + "  " + $state)
} else { Write-Host "[暂存] 无（当前没有正在进行的槽）" }

# 3) 游标：只有某个槽成功折进天级后才推进，是「上一轮成功」的硬证据
if (Test-Path 'out\raw\_cursor.json') {
  $cur = Get-Content 'out\raw\_cursor.json' -Raw | ConvertFrom-Json
  Write-Host ("[游标] last_end_cst = " + $cur.last_end_cst + "   （比上次前进 = 又有槽成功入库）")
} else { Write-Host "[游标] 尚无   （还没有任何一个槽成功入库）" }

# 4) 天级归档：每折进一个槽就更新一次
$today = $now.ToString('yyyy-MM-dd')
$arcPath = "out\archive\" + $now.ToString('yyyy') + "\" + $now.ToString('yyyy-MM') + "\$today.json"
if (Test-Path $arcPath) {
  $f = Get-Item $arcPath
  $slots = '?'
  try { $slots = @((Get-Content $arcPath -Raw | ConvertFrom-Json).window.slots).Count } catch {}
  Write-Host ("[归档] " + $f.LastWriteTime.ToString('MM-dd HH:mm:ss') + "  槽数=" + $slots + "  " + [math]::Round($f.Length / 1KB, 1) + " KB")
} else { Write-Host ("[归档] 今天 (" + $today + ") 还没有天级归档") }

# 5) 页面数据包：每轮 emit 都会重写（out\archive\YYYY\YYYY-MM\<date>.js）
$pkg = Join-Path $root ("out\archive\" + $now.ToString('yyyy') + "\" + $now.ToString('yyyy-MM') + "\$today.js")
if (Test-Path -LiteralPath $pkg) {
  $f = Get-Item -LiteralPath $pkg
  $m = [regex]::Match((Get-Content -LiteralPath $pkg -Raw), '"slots_merged":\s*(\d+)')
  $sm = if ($m.Success) { $m.Groups[1].Value } else { '?' }
  Write-Host ("[数据包] " + $f.LastWriteTime.ToString('MM-dd HH:mm:ss') + "  含槽=" + $sm + "  " + [math]::Round($f.Length / 1KB, 1) + " KB")
} else { Write-Host "[数据包] 今日包缺失（今天还没成功采过）" }

Write-Host ""
Write-Host "判读：输出未落盘，上面这些时间戳就是执行的痕迹。" -ForegroundColor DarkGray
Write-Host "      整点后 5~10 分钟仍无 [归档/数据包] 更新、且 [暂存] 文件数不再增长 = 卡住或失败。" -ForegroundColor DarkGray

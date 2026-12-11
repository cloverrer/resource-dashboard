# Resident collector loop: each hour (waking at HH:05) it (1) collects the
# previous full-hour slot via collect_day.py --slot and (2) refreshes the page
# data package via emit_archive_js.py into out\archive\YYYY\YYYY-MM\. All
# child-process output is discarded; a failed run never stops the loop. Stop by
# closing the window or Ctrl+C.

Set-Location -LiteralPath $PSScriptRoot

$Python = 'C:\Users\Administrator\AppData\Local\Programs\Python\Python313\python.exe'
if (-not (Test-Path -LiteralPath $Python)) { $Python = 'python' }

# 并发 3（collect_day.py 的共享线程池大小）；不留请求间隔
$Threads = 3       # 共享线程池大小（集群接口共用）
$GapSeconds = 0    # 每个成功请求之间的等待秒数

# Page data package output root = out\archive (layered as YYYY\YYYY-MM\<date>.js)
$ArchiveRoot = Join-Path $PSScriptRoot 'out\archive'
if (-not (Test-Path -LiteralPath $ArchiveRoot)) { $ArchiveRoot = $null }

function Invoke-Round {
  try { & $Python 'collect_day.py' '--slot' '--threads' $Threads '--gap' $GapSeconds *> $null } catch { }
  if ($ArchiveRoot) {
    try {
      $today = (Get-Date).ToString('yyyy-MM-dd')
      $destDir = Join-Path $ArchiveRoot ($today.Substring(0,4) + '\' + $today.Substring(0,7))
      $out = Join-Path $destDir ($today + '.js')
      & $Python 'emit_archive_js.py' '--date' $today '--out' $out *> $null
      # 重出页面归档合并包 ../archive/days.js，新增天数无需手改 index.html
      & $Python 'tools\build_manifest.py' *> $null
    } catch { }
  }
}

while ($true) {
  Invoke-Round
  Write-Host ('[' + (Get-Date).ToString('HH:mm:ss') + '] round done, sleeping to next slot')

  # 槽粒度是 1 小时：睡到「下一个整点 +5 分钟」，给后端留出聚合时间
  $now = Get-Date
  $next = $now.Date.AddHours($now.Hour + 1).AddMinutes(5)
  $secs = [int]($next - (Get-Date)).TotalSeconds
  if ($secs -lt 1) { $secs = 1 }
  Start-Sleep -Seconds $secs
}

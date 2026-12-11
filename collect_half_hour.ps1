# 半小时无人值守采集 + 自动提交推送
# 由定时任务在每个半点的 :05 / :35 调起：
#   1) 采「最近半小时」env 历史（SLOT_MINUTES=30 + --last-minutes 30，只采最近一个半小时槽）
#   2) 折进天级归档并重出页面数据包（collect_day.py 内置 publish_dates，无需再单独 emit）
#   3) git add -A → commit -m "up to YYYY-MM-DD HH:MM" → push
# 不做任何分析；单轮失败只写日志，不抛异常、不中断后续轮次。
# 手动跑：powershell -NoProfile -ExecutionPolicy Bypass -File .\collect_half_hour.ps1

$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $PSScriptRoot

# 无人值守：禁止 git 因缺凭据而弹窗等待（凭据由 Git Credential Manager 托管）
$env:GIT_TERMINAL_PROMPT = '0'

# 半小时槽：北京时间 :00 / :30 对齐
$env:SLOT_MINUTES = '30'

$Python = 'C:\Users\Administrator\AppData\Local\Programs\Python\Python313\python.exe'
if (-not (Test-Path -LiteralPath $Python)) { $Python = 'python' }

$logDir = Join-Path $PSScriptRoot 'out\logs'
if (-not (Test-Path -LiteralPath $logDir)) { New-Item -ItemType Directory -Force -Path $logDir | Out-Null }
$logPath = Join-Path $logDir ('collect_half_hour_' + (Get-Date).ToString('yyyyMMdd') + '.log')

function Write-Log {
  param([string]$Message)
  $line = '[' + (Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + '] ' + $Message
  Add-Content -LiteralPath $logPath -Value $line -Encoding UTF8
  Write-Host $line
}

Write-Log '=== 本轮开始 ==='

# ---------- 1. 采集最近半小时 ----------
$t0 = Get-Date
& $Python 'collect_day.py' '--slot' '--last-minutes' '30' '--threads' 3 '--gap' 0 *>> $logPath
$collectCode = $LASTEXITCODE
$cost = [int]((Get-Date) - $t0).TotalSeconds
Write-Log ('采集结束：退出码=' + $collectCode + ' 用时=' + $cost + 's')

# ---------- 2. 提交并推送 ----------
$stamp = (Get-Date).ToString('yyyy-MM-dd HH:mm')
$dirty = @(git status --porcelain 2>$null)
if ($dirty.Count -eq 0) {
  Write-Log '无文件变更，跳过 commit/push'
} else {
  git add -A *>> $logPath
  git commit -m ('up to ' + $stamp) *>> $logPath
  if ($LASTEXITCODE -ne 0) {
    Write-Log ('commit 失败：退出码=' + $LASTEXITCODE)
  } else {
    Write-Log ('commit ok：up to ' + $stamp + '，变更文件 ' + $dirty.Count + ' 个')
    $remote = @(git remote 2>$null)
    if ($remote.Count -eq 0) {
      Write-Log '未配置 git remote，跳过 push（数据已本地提交）'
    } else {
      git push *>> $logPath
      if ($LASTEXITCODE -ne 0) {
        # 远端有新提交（非快进）时先同步再重推一次
        Write-Log 'push 未成功，尝试 git pull --rebase 后重推'
        git pull --rebase --autostash *>> $logPath
        git push *>> $logPath
      }
      if ($LASTEXITCODE -eq 0) { Write-Log 'push ok' } else { Write-Log ('push 失败：退出码=' + $LASTEXITCODE + '（多为凭据失效，检查 Git Credential Manager）') }
    }
  }
}

Write-Log '=== 本轮结束 ==='
exit 0

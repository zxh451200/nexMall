# 一键启动：确保构建 → 后台起服 → 自动打开浏览器。
# 支持 -NoBrowser（自动化测试用）。
param([switch]$NoBrowser)

. (Join-Path $PSScriptRoot 'common.ps1')

$port = Read-ServerPort
Write-Host '=== NexMall 一键启动 ==='

Assert-ServerBinaryReady -RestartFirst

Write-Host '正在后台启动服务……'
& $ExePath start
if ($LASTEXITCODE -ne 0) {
    Write-Host "启动失败，详见 logs\nexadmin.out"
    exit 1
}

# 未初始化 → 打开向导；已初始化 → 打开首页
$url = "http://127.0.0.1:$port/"
try {
    $status = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/v1/system/status" -TimeoutSec 5
    if (-not $status.data.initialized) { $url = "http://127.0.0.1:$port/setup" }
} catch { }
Write-Host "运行状态:  bin\nexmall-server.exe status"
Write-Host "停止服务:  bin\nexmall-server.exe stop"
Write-Host "后台日志:  logs\nexadmin.out"
if ($NoBrowser) {
    Write-Host "（-NoBrowser）浏览器地址：$url"
} else {
    Write-Host "正在打开浏览器：$url"
    Start-Process $url
}

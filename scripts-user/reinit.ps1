# 恢复出厂：先列出将被清空的库与目录（dry-run 清单）→ y/n 确认 → 执行 → 自动重启并回到初始化向导。
# 真正的清库逻辑走框架自带 nexadmin-server reinit（清空配置库全部表 + 删上传目录 + 删初始化标记，
# 有 mysqldump 时先自动备份；保留 config.yaml、internal/、migrations/business/、日志）。
param([switch]$NoBrowser)

. (Join-Path $PSScriptRoot 'common.ps1')

Write-Host '=== NexMall 恢复出厂设置 ==='
if (-not (Test-Path $ConfigPath)) {
    Write-Host 'config\config.yaml 不存在：系统从未初始化过，无需恢复出厂。'
    exit 0
}

Assert-ServerBinaryReady -RestartFirst

Write-Host ''
Write-Host '下面是将要删除/清理的内容（来自框架清单，尚未执行）：'
Write-Host ''
& $ExePath reinit --dry-run
if ($LASTEXITCODE -ne 0) {
    Write-Host '生成清单失败（见上方错误），未做任何改动。'
    exit 1
}

Write-Host ''
$answer = Read-Host '确认恢复出厂？上面列出的数据库所有表将被清空（y/N）'
if ($answer -notin @('y', 'Y')) {
    Write-Host '已取消，未做任何改动。'
    exit 0
}

Write-Host ''
if ((Read-AppEnv) -eq 'production') {
    # 生产模式框架还要求手输库名二次确认，保持交互式
    & $ExePath reinit
} else {
    # 已在上面确认过，管道喂 y 通过框架自身的 [y/N] 询问
    Write-Output 'y' | & $ExePath reinit
}
if ($LASTEXITCODE -ne 0) {
    Write-Host '恢复出厂未完成（见上方输出）。处理后可重新运行本脚本。'
    exit 1
}

# 框架执行完会自动后台启动服务，此时处于未初始化状态 → 打开向导
$port = Read-ServerPort
Start-Sleep -Seconds 2
$wizard = "http://127.0.0.1:$port/setup"
Write-Host "初始化向导:  $wizard"
Write-Host '向导里的数据库参数请按原值填写（类型/主机/端口/账号/库名同 config\config.yaml，密码同旧值）。'
if (-not $NoBrowser) {
    Start-Process $wizard
}

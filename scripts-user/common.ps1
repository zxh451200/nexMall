# 共享工具：路径、config.yaml 解析、构建（启动与恢复初始化两个脚本都点源本文件）。
# 放在 scripts-user/（用户区），框架升级不覆盖。
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

$RepoRoot   = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

$ExePath    = Join-Path $RepoRoot 'bin\nexmall-server.exe'
$ConfigPath = Join-Path $RepoRoot 'config\config.yaml'
$DistPath   = Join-Path $RepoRoot 'web\dist\index.html'

# config.yaml 缺省时用框架默认端口
function Read-ServerPort {
    if (-not (Test-Path $ConfigPath)) { return 18080 }
    $text = Get-Content $ConfigPath -Raw -Encoding UTF8
    if ($text -match '(?ms)^server:.*?^\s*port:\s*(\d+)') { return [int]$Matches[1] }
    return 18080
}

function Read-AppEnv {
    if (-not (Test-Path $ConfigPath)) { return 'dev' }
    $text = Get-Content $ConfigPath -Raw -Encoding UTF8
    if ($text -match "(?ms)^app:.*?^\s*env:\s*['`"]?([\w-]+)") { return $Matches[1] }
    return 'dev'
}

# 确保前端产物与服务端二进制存在且与源码一致。-RestartFirst：先停掉后台服务（Windows 覆盖运行中的 exe 会被文件锁拦住）。
function Assert-ServerBinaryReady {
    param([switch]$RestartFirst)
    if (-not (Get-Command go -ErrorAction SilentlyContinue)) {
        throw '未找到 go 命令，请先安装 Go（https://go.dev/dl/）并加入 PATH。'
    }
    if ($RestartFirst -and (Test-Path $ExePath)) {
        & $ExePath stop   # 未运行时输出“未运行”，属正常
    }

    if (-not (Test-Path $DistPath)) {
        if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
            throw 'web\dist 不存在且未找到 npm 命令，请先安装 Node.js，或手动执行：cd web; npm install; npm run build'
        }
        Write-Host '前端产物 web\dist 不存在，开始构建（首次可能需要几分钟）……'
        Push-Location (Join-Path $RepoRoot 'web')
        try {
            if (-not (Test-Path 'node_modules')) {
                npm install; if ($LASTEXITCODE -ne 0) { throw 'npm install 失败' }
            }
            npm run build; if ($LASTEXITCODE -ne 0) { throw 'npm run build 失败' }
        } finally { Pop-Location }
    }

    # 前端源码比产物新 → 重建 dist（否则嵌入二进制的页面是旧的）
    $webSrcNewest = Get-ChildItem -Recurse -File -Path (Join-Path $RepoRoot 'web\src'), (Join-Path $RepoRoot 'web\public') -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($webSrcNewest -and (Test-Path $DistPath) -and $webSrcNewest.LastWriteTime -gt (Get-Item $DistPath).LastWriteTime) {
        Write-Host '前端源码有更新，重新构建 web\dist……'
        Push-Location (Join-Path $RepoRoot 'web')
        try {
            npm run build; if ($LASTEXITCODE -ne 0) { throw 'npm run build 失败' }
        } finally { Pop-Location }
    }

    # Go 源码或前端产物比 exe 新（或 exe 不存在）→ 重新编译；embedweb 把 web\dist 嵌进二进制
    $needBuild = -not (Test-Path $ExePath)
    if (-not $needBuild) {
        $exeTime = (Get-Item $ExePath).LastWriteTime
        $goNewest = Get-ChildItem -Recurse -File -Include *.go -Path `
            (Join-Path $RepoRoot 'cmd'), (Join-Path $RepoRoot 'core'), (Join-Path $RepoRoot 'pkg'), `
            (Join-Path $RepoRoot 'modules'), (Join-Path $RepoRoot 'plugins'), (Join-Path $RepoRoot 'internal') |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if ($goNewest -and $goNewest.LastWriteTime -gt $exeTime) { $needBuild = $true }
        if ((Get-Item $DistPath).LastWriteTime -gt $exeTime) { $needBuild = $true }
    }
    if ($needBuild) {
        Write-Host '正在编译服务端（-tags embedweb，嵌入前端产物）……'
        go build -tags embedweb -o $ExePath ./cmd/server
        if ($LASTEXITCODE -ne 0) { throw 'go build 失败' }
    }
}

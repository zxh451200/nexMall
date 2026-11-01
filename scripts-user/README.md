# 本地脚本（scripts-user/）

用户区脚本，`nexadmin upgrade` 不会覆盖。根目录的两个双击入口都调到这里：

## 启动.bat（一键启动）

1. `web\dist` 缺失或前端源码更新 → 自动 `npm install`（首次）+ `npm run build`；
2. Go 源码或前端产物比 `bin\nexmall-server.exe` 新 → 自动 `go build -tags embedweb`（前端嵌入单一 exe）；
3. `bin\nexmall-server.exe start` 后台守护启动（pid 文件 + 日志 `logs\nexadmin.out`）；
4. 探测初始化状态：未初始化打开 `http://127.0.0.1:<port>/setup`，已初始化打开首页。

前置：PATH 里有 `go`；`web\dist` 不存在时还要有 `npm`。端口读 `config\config.yaml` 的 `server.port`（当前 18080）。

手动管理：

```
bin\nexmall-server.exe status    # 运行状态
bin\nexmall-server.exe stop      # 停止（脚本拉起的才能脚本停）
bin\nexmall-server.exe restart   # 重启
```

注意：如果你在终端里用 `go run ./cmd/server` 手动起过服务（没有 pid 文件），脚本无法接管或停止它——先到那个终端 Ctrl+C，再统一用本脚本。

## 恢复初始化.bat（恢复出厂）

1. 先执行 `nexadmin-server reinit --dry-run`，**列出**将被清空的数据库（地址、表数、行数）与上传目录；
2. 交互确认 y/n；
3. y → 调框架 `reinit`：有 `mysqldump` 时先自动备份到 `app\data\backup\` → 停服务 → **清空配置库所有表** → 清缓存 → 删 `data\uploads` → 删初始化标记 → 自动重启；
4. 打开初始化向导 `/setup`，数据库参数按原值填写（同 `config\config.yaml`，密码同旧值）。

- 保留：`config\config.yaml`、`internal\`、`migrations\business\`、日志。
- 不动：远程对象存储（S3/OSS）里的文件，需要手动清理。
- `app.env=production` 时框架要求手输库名二次确认。
- 取消（n）或中途失败都不会改动任何数据；`--dry-run` 永远只读。

## 文件说明

| 文件 | 作用 |
| --- | --- |
| `common.ps1` | 共享：config 解析（端口/env）、按源码新旧决定是否重建 |
| `start.ps1` | 一键启动逻辑（支持 `-NoBrowser`） |
| `reinit.ps1` | 恢复出厂编排（清单 → y/n → 执行 → 开向导，支持 `-NoBrowser`） |

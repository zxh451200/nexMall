# 框架区临时补丁（升级前必读）

## core/mcp/server.go — 2026-10-23

**原因**：0.1.1 发布包的该文件引用了包内不存在的 `identity` / `identityKey` / `dExpectedMarker`，
另有 3 个未使用 import 与字段数不匹配的结构体字面量，导致 `go build ./...` 和
`go build ./cmd/nexadmin` 全部失败（连脚手架命令都跑不了）。文件 sha256 与
`.nexadmin.files.json` 登记值一致，说明是发布包缺陷，不是本地损坏。

**补丁内容**（仅此三处）：

1. 删除未使用 import：`nextMall--git/core/auth`、`nextMall-git/core/cache`、`go.uber.org/zap`
2. 补占位定义：`type identity struct{}`、`type identityKey struct{}`、`type dExpectedMarker struct{}`
3. `dispatchContext{c.Request.Context()}` → `dispatchContext{Context: c.Request.Context()}`

这组符号在本版没有其它消费方；MCP 的 Origin 校验、递归拦截、鉴权链路均未改动。

**升级时怎么办**：`nexadmin upgrade` 会因哈希不符把旧文件备份为 `core/mcp/server.go.bak` 并输出 WARN。
用新版本文件替换后先跑 `go build ./...`；若上游仍未修复，按上面三条重新应用补丁，然后删除 `.bak`。
不要为了保留补丁而拒绝升级。

## 已知框架缺陷（未改动，需上游修复）

### 1. 迁移文件排序导致全新安装失败 — 2026-10-23

`migrations/framework/*/20261021_user_external_id.sql` 依赖 `sys_user` 表，但迁移按文件名 `sort.Strings`
排序，该文件排在 `system_user.sql` **之前**，全新库执行时报：

- MySQL: `Error 1146 (42S02): Table 'nexmall_dev.sys_user' doesn't exist`
- PostgreSQL: `关系 "sys_user" 不存在 (SQLSTATE 42P01)`

影响：任何全新环境（新库 / reinit 之后）首次 `migrate` 都会卡在这一点。
本次绕法：`migrate --mark-applied framework/20261021_user_external_id.sql` → 建表 → `--unmark` →
手工执行该 ALTER。**没有修改迁移文件**（改了会让已执行环境 checksum 拒绝启动）。
上游修法：把该文件改名为能排到 `system_user.sql` 之后的编号（如 `system_user_002_external_id.sql`），
或让迁移按「依赖表存在」排序。

### 2. modules/system/user 两个测试失败 — 2026-10-23

`TestResolveExternalAutoCreateRespectsQuota` 与 `TestResolveExternalAutoCreateSucceedsWithDefaultRole`
（`ext_login_test.go`）失败，原因是 sqlmock 期望与实际调用序列不一致：
`call to database transaction Begin, was not expected`。即测试夹具按「不开事务」写的，实现已经开了事务。
判断为发布包的测试与实现漂移，**未改动框架代码**；对外部登录自动建号这条路径，建议上游补一次真库（或更新 sqlmock 期望）验证。
当前状态：`go test ./modules/system/user/` 红，其余 `internal/**` 与业务模块全绿。


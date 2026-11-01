# NexMall（基于 NexAdmin 二开的多商户商城）

> 下方保留 NexAdmin 框架的通用说明（特性 / 文档索引 / 目录划分）。本项目的业务内容见「nexMall 项目速览」。

## nexMall 项目速览

在 NexAdmin 框架上二次开发的多商户商城：管理后台（`web/`）+ 商城前台（`shop-web/`）+ 微信小程序（`mini-app/`，Taro）+ Go 后端（`internal/modules/`）。

- 业务模块：店铺 shop（含商户 KYC）、商品 catalog、交易 trade（订单/购物车/支付/退货/拼团）、营销 pricing+promo（市场报价/秒杀/优惠券/积分/会员等级）、物流 fulfillment、关务 customs、结算 settlement、评价 review（含后台治理）、会员 member（收藏/心愿单、手机号登录）、内容 content（含页脚订阅落库）、埋点 analytics、图片变体 media、隐私 privacy
- 支付：`plugins/payment` 支付中心（mock / 微信 / Stripe 渠道），订单经 `/mall/pay` 发起、事件闭环落账；模拟收银台确认后自动回跳
- 前台能力：浏览/搜索/购物车/结算/支付/订单/退货/评价/秒杀/拼团/积分/卡包/等级/地址/找回密码/**收藏（心愿单）**/**最近浏览**/**页脚订阅**；shop-web 含多市场（US/CN/EU/SA，价格按市场汇率换算）、多语言（含 RTL）与 IM 客服
- 会员登录：邮箱密码、**手机号+验证码**、**手机号+密码**、微信小程序静默登录；Google/微信开放平台 OAuth seam 已就绪（配置凭据即用）
- 交付状态与上线边界：见 [internal/docs/delivery-status.md](internal/docs/delivery-status.md)

### Windows 本机一键脚本（根目录）

| 入口 | 说明 |
| --- | --- |
| `启动.bat` | 自动构建（前端产物 + `-tags embedweb` 单 exe）→ 后台启动 → 开浏览器 |
| `恢复初始化.bat` | 列出将清空的库与目录 → y/n 确认 → 恢复出厂 → 回到初始化向导 |

细节见 [scripts-user/README.md](scripts-user/README.md)。开发调试仍可用：`go run ./cmd/server` + `cd web && npm run dev`；小程序 `cd mini-app && npm run dev:weapp`（支付宝端编译：`npm run build:alipay`）。

---

# NexAdmin

以源码交付的后台管理框架：后端 Gin + GORM，前端 React + shadcn/ui。生产构建为单一二进制（前端产物通过 `-tags embedweb` 嵌入）。框架区与用户区在目录上分开，便于二次开发后用 `nexadmin upgrade` 升级。

## 特性（均以当前代码为准）

- 多租户：共享库 + `tenant_id`；租户额度（用户数 / 角色数 / 存储）与到期强制
- 权限：RBAC、五档数据范围、角色可分配三道校验
- 数据库：MySQL / MariaDB / PostgreSQL（各有一份迁移 SQL；真实库验证见各文档「未验证」项）
- 缓存：memory 或 redis（Valkey 兼容）
- 登录：账号密码（连续失败要求验证码、锁定）、手机号短信、第三方 OAuth2（企业微信 / 钉钉 / 飞书 / Google / GitHub / 通用 OIDC）
- SSO：内置 OIDC Provider（`modules/sso`）
- 开放平台：个人访问令牌、应用签名调用、事件目录、Webhook、运行时 OpenAPI 文档
- 文件：tus 断点续传、本地或 S3 兼容存储；异步导出中心；数据库备份（页面）与命令行恢复
- 通知：站内、邮件、短信、群机器人；AI 网关（自然语言筛选、翻译）
- 监控：服务 / 缓存 / 接口 / 健康检查 / 前端错误上报，`/metrics`（Prometheus 文本）
- 国际化（zh-CN、en-US，可增语言）、PWA、移动端适配
- 源码插件体系（离线签名授权，支持离线吊销清单）；CLI：`plugin` / `new` / `add module` / `i18n` / `upgrade` / `release`（`check`、`pack`）

## 10 分钟上手

前置：Go 1.25、Node（Dockerfile 用 node:22）、一个空的 MySQL / MariaDB / PostgreSQL 库。

```
sh scripts/build.sh              # 前端 npm ci + npm run build，再 go build -tags embedweb，产物 bin/nexadmin-server
./bin/nexadmin-server start      # 在项目根目录运行；未初始化时打印向导地址和初始化令牌
```

浏览器打开 `http://localhost:8080/setup`，按向导 4 步（环境检查 → 数据库 → 管理员与站点 → 确认执行），完成后跳转 `/login` 用刚设置的超管账号登录。停止：`./bin/nexadmin-server stop`。

开发模式：`go run ./cmd/server` 起后端，`cd web && npm run dev` 起前端（端口 5173，`/api` 代理到 8080）。`web/.env.development` 里 `VITE_MOCK=true`，用 mock 数据而不连后端（前端仅当 `VITE_MOCK=true` 才启用 mock，未设置即关闭）。

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [docs/部署与运维指南.md](docs/部署与运维指南.md) | 构建、部署、初始化、迁移、备份恢复、监控、安全清单、故障排查 |
| [docs/配置参考.md](docs/配置参考.md) | `config/default.yaml` 全部配置键、环境变量写法 |
| [docs/功能与权限清单.md](docs/功能与权限清单.md) | 内置模块、权限码、登录方式、开放平台、角色与租户规则 |
| [docs/二次开发指南.md](docs/二次开发指南.md) | 所有权分区、定制路径、升级流程 |
| [docs/plugin-development.md](docs/plugin-development.md) | 插件开发 |
| `nexadmin-framework-design.md` | 设计文档，位于框架仓库上一级目录，不在本源码包内；文首有「实现状态」 |

## 目录说明

| 路径 | 所有权 | 说明 |
| --- | --- | --- |
| `cmd/server` `cmd/nexadmin` | 框架区 | 服务入口 / 命令行工具 |
| `core/` `modules/` `pkg/` | 框架区 | 框架核心 / 内置模块 / 能力件 |
| `web/src/framework/` | 框架区 | 前端布局、路由壳、请求封装、内置模块页面 |
| `migrations/framework/` `config/default.yaml` | 框架区 | 框架迁移 / 默认配置 |
| `deploy/` `scripts/` `docs/` | 框架区 | 部署样例与脚本 / 构建脚本 / 文档 |
| `internal/` `web/src/pages/` `migrations/business/` | 用户区 | 业务模块 / 业务页面 / 业务迁移 |
| `config/config.yaml` `config/locales/` | 用户区 | 只写要改的配置项 / 业务翻译 |
| `plugins/` `data/` `logs/` | 用户区 | 已安装插件 / 运行时数据 / 日志 |

所有权的权威来源是 `.nexadmin.manifest.json`。

## 许可与支持

- 许可证：待补充
- 技术支持与联系方式：待补充

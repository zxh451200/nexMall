# 部署说明（CN / Global 双环境）

模板：`ops/docker-compose.{cn,global}.yml`、`ops/nginx.{cn,global}.conf`、`ops/env.{cn,global}.example`；启动命令与上线检查清单见 `ops/README.md`。本文依据 `config/default.yaml`、`core/config`、`internal/modules/**` 与框架《部署与运维指南》整理；本机没有 Docker，compose 未实机校验。

## 1. 拓扑

每个环境一套 compose：`shop-web`（nginx，唯一公网入口 :80）→ `server`（容器 :8080，宿主仅绑定 `127.0.0.1:18080/18081`）→ 数据库 + Valkey。TLS 在云 LB/CDN 终结，不要把 8080 暴露公网。

- `server` 单二进制同时提供 `/api/v1`、`/healthz`、后台 SPA；C 端商城是独立的 `shop-web/dist`，由 nginx 的 `www.<domain>` 提供，并把 `/api/` 同源反代到 `server`（商城默认 `VITE_API_BASE=/api/v1`，因此不需要给商城开 CORS）。
- 两个环境的数据库、缓存、`data/` 卷、`NEXMALL_MEMBER_JWT_SECRET` 完全独立，互不共享。
- 迁移在 server 启动时自动执行（`app.auto_migrate=true`）；生产可设 `NEXADMIN_APP_AUTO_MIGRATE=false`，升级时先手动 `migrate`。

## 2. 环境变量差异

| 项 | CN | Global | 说明 |
|---|---|---|---|
| `NEXADMIN_DATABASE_TYPE` | `mysql` | `postgres` | 分库，不可指向同一实例的同一库 |
| `NEXADMIN_DATABASE_HOST/PORT` | `mysql:3306` | `postgres:5432` | compose 内网服务名 |
| `NEXMALL_SHOP_BASE_DOMAIN` | `shop.example.cn` | `shops.example.global` | 店铺子域后缀，需泛解析 |
| `NEXMALL_MEMBER_JWT_SECRET` | 独立随机，≥32 字符 | 独立随机，≥32 字符 | 消费者令牌密钥，两环境绝不复用 |
| 市场 / 币种 | CN / CNY（已内置 CN 市场与 13% VAT 种子） | EU / EUR | 市场是数据不是 env；启动种子含 US/EU/SA/CN；CN 商品仍需录入 CNY 基准价或配置真实汇率 |
| 支付渠道 | `mock` + **微信 JSAPI（已实现，待商户号/证书）** | `mock` + **Stripe Checkout（已实现）**；PayPal 待接 | `trade.Pay` 走 provider 注册表，默认 mock；配置见文末「Stripe 渠道」「微信支付 JSAPI」，未配真实凭证时不要启用 |
| 短信 | 阿里云 / 腾讯云 | 通用 webhook | `sms.provider`，也可用 `NEXADMIN_SMS_*` |
| 邮件 | 账号邮件（密码重置 / 邮箱验证）：`NEXMALL_MAIL_*`；QQ 邮箱用 `smtp.qq.com:465` + `NEXMALL_MAIL_TLS=implicit` | 同左；也可用国际事务邮件服务（587 STARTTLS） | 授权码当密码，`NEXMALL_MAIL_FROM` 必须与登录账号一致（QQ 的要求）；默认 `NEXMALL_MAIL_DRIVER=file` 写 `data/mail/outbox`，生产必须切 `smtp` |
| 语言 | zh-CN 默认 + en-US | en-US 默认 + zh-CN（商城另支持 ar-SA/RTL） | 写 `config/config.yaml` 的 `languages`（对象列表不建议用 env 覆盖） |
| `NEXADMIN_APP_TIMEZONE` | `Asia/Shanghai` | `UTC` | 影响日志、定时备份等 |

公共项：`NEXADMIN_CACHE_DRIVER=redis`、`NEXADMIN_CACHE_ADDR=redis:6379`、`NEXADMIN_BACKUP_DIR=/app/data/backup`；`NEXADMIN_SERVER_TRUSTED_PROXIES` 默认只信任 compose 网段（CN `172.28.0.0/24`、Global `172.29.0.0/24`），有 CDN 时必须追加 CDN 回源网段。

PDF：面单 / 发票内嵌 Noto Sans SC（中文）与 Amiri（阿拉伯语），许可证在 `internal/pkg/pdfkit/assets/`；二进制因此约 +18MB，不需要额外挂载字体。纯 ASCII 文档不加载字体。
邮件：生产必须配置 `NEXMALL_MAIL_DRIVER=smtp`；QQ 邮箱示例：
`NEXMALL_MAIL_HOST=smtp.qq.com`、`NEXMALL_MAIL_PORT=465`、`NEXMALL_MAIL_TLS=implicit`、`NEXMALL_MAIL_USER=<QQ邮箱>`、`NEXMALL_MAIL_PASS=<授权码>`、`NEXMALL_MAIL_FROM=<QQ邮箱>`、`NEXMALL_PUBLIC_BASE_URL=https://www.<domain>`（重置 / 验证链接的域名）。

## 3. 初始化与迁移

1. 首次启动走 `127.0.0.1:18080` / `18081`（SSH 隧道）的向导，或用 `server init --config <文件>`；`setup.allow_remote` 保持 `false`。
2. 全新库注意框架缺陷：`migrations/framework/*/20261021_user_external_id.sql` 按文件名排在 `system_user.sql` 之前，首次迁移会报 `sys_user` 不存在。按 `internal/docs/framework-patches.md` 用 `migrate --mark-applied` → 建表 → `--unmark` → 手工执行该 ALTER 绕过；不要改框架迁移文件。
3. 迁移只增不改：已执行文件改一个字节就会被 checksum 拒绝启动。业务结构变更只加新编号，`migrations/business/{mysql,mariadb,postgres}/NNN_*.sql` 三引擎各一份。
4. 迁移前先备份（后台「数据备份」或 `mysqldump`/`pg_dump`），备份目录 `/app/data/backup`（`cn_backup`/`global_backup` 卷）。恢复只能在停服务后执行 `nexadmin-server restore <文件>`，它会先做恢复前备份。
5. 多实例：`database.node_id` 必须各不相同；`cache.driver=redis`；所有实例的 `NEXADMIN_AUTH_JWT_SECRET`、`NEXADMIN_SECRET_KEY` 必须相同（这两个是不同的密钥，不要混用）。单实例可留空，密钥落在 `data/`。

## 4. 灰度顺序

默认先 Global、后 CN：

- Global 流量小、没有 ICP 备案与微信强依赖，出问题时影响面和合规风险更小；CN 涉及备案、微信域名校验/支付回调，变更窗口更敏感。
- 先用同一镜像 tag 在 Global 跑通迁移与 smoke（后台登录、商品、下单、mock 支付、退款），确认 `/healthz`、SSE、tus 上传正常，再切 CN。
- 例外：本次只改 CN 特有逻辑（CNY 定价、微信回调）时反过来先灰度 CN；原则是「先小流量、先非强合规链路」。
- 两套分库，不存在跨环境数据迁移；灰度按环境整体切，不做同库双版本。

## 5. 回滚

1. 镜像：生产不要用 `latest` 滚动，构建时打不可变 tag（日期 + commit，如 `nexmall-server:2026.10.22-1`）；回滚时把 compose 的 `image:` 改回上一 tag，`docker compose up -d --no-build`。
2. 迁移不可逆：已执行迁移不会自动回退。需要回退结构时**新增**一个反向迁移（下一个编号），不要删 `sys_migration` 记录、不要改已执行文件；必要时用 `migrate --unmark` 只撤销「手工标记」。
3. 数据：`docker compose stop server` → `docker compose run --rm server restore /app/data/backup/<文件>.sql.gz` → 用旧镜像 `up -d`。备份要与 `data/secret.key`、`data/jwt.secret` 同批，否则加密值/登录态对不上。
4. 静态站：保留上一份 `shop-web/dist` 归档，回滚时换回目录即可（nginx 每次请求读文件，无需重启）。
5. 回滚后执行 `migrate --status` 确认无 checksum 异常，`/healthz` 返回 200 再放流量。

## 6. 上线前额外确认

`/metrics` 配 `metrics.token`（默认只允许回环且无转发头）；生产日志写 `logs/nexadmin.log` 且无内置轮转，需 logrotate；Valkey 开 AOF/定期快照；备份异地保存；Global 的隐私/退货/配送/impressum 法务页必须上线（`shop-web` 已有 Cookie 同意横幅、商品 JSON-LD/OG、`robots.txt` 与动态 sitemap）。sitemap 由后端生成，nginx 需加 `location = /sitemap.xml { proxy_pass http://app:8080/api/v1/mall/sitemap.xml; }`，并设置 `NEXMALL_PUBLIC_BASE_URL=https://<正式域名>`；CN 的 ICP 备案与 `WW_verify_*.txt` 必须就位。

## Stripe 渠道（Global）

1. 后台新建渠道：`POST /api/v1/plugins/payment/channels`
   `{"code":"stripe","name":"Stripe","enabled":true,"config":{"secret_key":"sk_live_...","webhook_secret":"whsec_...","success_url":"https://shop.example.com/pay/result","cancel_url":"https://shop.example.com/cart"}}`。
   `secret_key/webhook_secret` 只存加密后的渠道配置，不回显。
2. Stripe Dashboard 的 Webhook endpoint 指向 `https://api.example.com/api/v1/plugins/payment/notify/stripe`，
   订阅 `checkout.session.completed`、`checkout.session.expired`、`payment_intent.payment_failed`。
3. Provider 实现：Checkout Session（Idempotency-Key=paymentNo）+ PaymentIntent Search（metadata.payment_no）补偿查询 +
   `/v1/refunds` 退款 + `Stripe-Signature`（t + HMAC-SHA256，5 分钟时间窗）验签。
4. 未配置真实 key 时不要启用该渠道；默认 mock 渠道仍可用。Stripe 回调/退款需在有真实测试 key 的环境复验一次。

## 图片变体与 CDN

1. `GET /api/v1/mall/media/variant?token=<公开文件token>&w=<宽度>` 由 `media` 模块生成商品图变体，宽度只允许 `160/320/640/960/1280`；前端 `shop-web` 与小程序已把 `/files/public/<token>/<name>` 自动改写成该地址并带 `srcset`。
2. 存储必须与框架 `file` 模块一致：本地驱动用同一个 `data/uploads/files`（变体写在 `variants/` 子目录），S3 驱动用同一个 bucket/前缀。换 S3 时只改框架存储配置，不需要改 `media` 代码。
3. 变体响应带 `Cache-Control: public, max-age=604800, immutable`，可在 CDN/nginx 缓存；缓存键必须包含 `token` 与 `w` 查询参数（默认包含）。只缓存 `/mall/media/variant`，不要缓存 `/files/:id/content` 等签名/私有地址。
4. 首次请求才生成变体，冷缓存会有一次缩放开销；并发缩放上限 4，源图限制 20MB/40MP。图片更新后 token 会变，旧变体自然失效；清空 CDN 时按 token 前缀清理即可。

## 搜索（Meilisearch）

1. 部署 Meilisearch 后设置 `NEXMALL_SEARCH_URL`、`NEXMALL_SEARCH_KEY`（master/admin key）、`NEXMALL_SEARCH_INDEX`（建议按环境命名，如 `products_cn`）。不设置时 `/mall/products` 与 facets 直接走数据库 LIKE，不会报错。
2. 首次启用后由超管调用 `POST /api/v1/admin/search/reindex` 建索引；接口会等 Meilisearch 的 settings/documents 任务真正执行完才返回，返回 `indexed` 为写入文档数。索引已存在时重复调用是安全的（先清空再全量写）。
3. Meilisearch 不可用时搜索自动回落数据库（结果可能略少）；索引文档含标题、描述与 SKU 编码，商品搜索口径与数据库路径一致。监控应同时看 Meilisearch 健康与后端 `search` 错误日志。索引不是实时同步，商品批量变更后需重跑重建。
4. 本机验证可用便携版 Meilisearch + `NEXMALL_SEARCH_URL=http://127.0.0.1:7700 NEXMALL_SEARCH_KEY=... NEXMALL_SEARCH_INDEX=products_it go test ./internal/pkg/search -run TestMeiliIntegration -v`。


## 微信支付 JSAPI（CN）

1. 后台新建渠道：`code=wechat_jsapi`，`config` 字段：
   `appid`、`mch_id`、`api_v3_key`（32 字节）、`cert_serial_no`、`notify_url`（`https://api.example.cn/api/v1/plugins/payment/notify/wechat_jsapi`）、`private_key`（商户 API 私钥 PEM）、`platform_cert`（微信平台证书 PEM，用于回调验签）；测试可用 `api_base` 指向本地桩。
2. 小程序会员必须先绑定微信（`biz_member_wechat.openid`）；`POST /mall/pay` 会把 openid 传给渠道，响应 `payParams` 由 `Taro.requestPayment` 拉起。未绑定返回 400 `payment.payer_required`。
3. 回调验签 + AES-256-GCM 解密后走与 mock 相同的幂等落账；丢失回调时 `/mall/pay/status` 按 `out_trade_no` 主动查询补偿。退款同步调用 `/v3/refund/domestic/refunds`，需原支付单 total。
4. 商户私钥/平台证书体积较大，渠道配置列已是 TEXT；升级旧库时确保插件迁移 `002_channel_config_text.sql` 已执行。真实商户号、APIv3 key 与证书必须在商户平台生成后复验一次。

# NexMall 交付状态（收官）

最后更新：2026-10-31。本文只记录“做到哪、验证过什么、还差什么外部输入”，细节规则见 `modules.md`。

## 1. 结论

P0 消费闭环与已排期的 P1 功能代码全部完成：商户入驻/KYC、商品与 SKU、库存、购物车/拆单/订单、优惠券/秒杀/拼团、支付抽象（mock/微信 JSAPI/Stripe）、退款/RMA、履约面单与轨迹、关务申报、结算/对账/打款、评价、会员/积分/等级、内容/法务/sitemap、Cookie 与埋点、隐私导出注销、图片变体、Meilisearch 适配与增量同步、双区域部署模板、后台 IM 客服、PC 商城、微信小程序；支付宝小程序仅完成编译目标。

## 2. 本地已验证

| 范围 | 证据 |
| --- | --- |
| 后端 | `go build ./...`、`go vet ./...` 全绿；`go test ./...` 仅 4 个框架包预存红（见 §4），`internal/`、`plugins/` 全绿 |
| 后台 | `tsc --noEmit` + `npm run build`；真实 PG 后端 + 生产构建下 45 个主路由、7 个插件路由走查：0 崩溃、0 接口 4xx；17 个新增弹窗正常打开 |
| 商城前台 | `tsc --noEmit` + `npm run build`；移动/桌面、RTL、三语、搜索/购物车/结算/订单/IM 链路此前已真实浏览器验证；收藏/订单/继续支付/订阅/秒杀拼团/手机号登录全流程 Playwright 实测（见 §3.1） |
| 小程序 | `tsc --noEmit`；`build:weapp`、`build:alipay` 均编译通过；微信开发者工具模拟器验证主流程（登录/浏览/加购/结算/mock 支付/订单/评价/客服） |
| 支付 | 微信 JSAPI 对 mock 微信服务验证下单/回调/退款；Stripe 走测试模式；真实回调需商户凭证 |
| 搜索 | 真实 Meilisearch 验证过重建/搜索/SKU/分面；商品增删改增量同步用同步 mock 验证调用链 |

## 3. 收官时补的最后一批

- 商品增删改后的搜索索引增量同步（失败静默，全量重建兜底）。
- 后台「重建搜索索引」按钮（仅超管）。
- SKU 编码冲突由 500 改为 409；IM 附件上限文案修正为 10MB。
- 后台 i18n 完整性审计：补齐 IM/工单/工作流/支付/定价/两步验证等缺失 key。
- 修复插件管理页崩溃（后端 `{list}` 与框架页数组契约不一致），用用户区整页覆盖 [web/src/pages/plugin-manager](../../web/src/pages/plugin-manager/PluginPage.tsx) 兼容两种形态；建议上游二选一对齐。
- 小程序增加支付宝编译目标（`npm run build:alipay`），登录/支付仍只实现微信。
- PC 商城收尾：购物车/结算价格统一按当前市场换算（此前购物车显示基准 CNY）、购物车支持数量加减、头部搜索联想、商品评分分布、商详移动端底部固定购买栏、结算税费名本地化、移动端无 Banner 时隐藏品牌占位板。
- 小程序收尾：演示封面 SVG 在微信 `<image>` 不渲染的问题改为品牌色块兜底；购物车改数量走后端覆盖接口并按市场刷新价格。


## 3.1 2026-10-31 追加（会员资产与交易补全）

- 交易修复：跨币种结算被「报价币种 ≠ 购物车基准币种」拒绝（CNY 商品 × US 市场无法下单）——购物车快照只用于确定 SKU 与数量，订单金额以报价锁价锁汇为准；全流程 E2E（CNY 商品 × US 市场 → 下单 $6.21 → 模拟收银台 → 确认 → 自动回跳 → 已支付面板）。
- 模拟收银台确认成功后自动回跳商家页（此前需手动点「返回商家」）。
- 会员收藏（心愿单）：表/接口（迁移 032）+ 商品卡心形（未登录引导登录，乐观更新）+ 账户页收藏区。
- 账户页「我的订单」：父单列表/状态徽标/子单行/合计；待支付单「继续支付」直拉收银台，回跳按 sessionStorage 约定恢复已支付面板。
- 无本地上下文的 ?pay= 回跳渲染轻量支付成功卡（订单组号/支付单号/状态），不再落「购物袋为空」。
- 页脚邮件订阅：匿名落库（biz_newsletter_subscriber，迁移 033）+ 后台「内容管理 → 邮件订阅」分页查看与 CSV 导出（带 BOM、防公式注入）。
- 会员登录扩展：手机号+验证码、手机号+密码、账号标识符（邮箱或手机号）统一登录；Google/微信开放平台 OAuth seam（迁移 031，凭据就绪即用）。
- 商品卡片评分聚合（biz_review 一次 GROUP BY，无 N+1）+ 演示评价/秒杀/拼团种子（活动窗口自愈顺延）。
- 市场体系补 CN（中国大陆，CNY）：市场切换器与结算市场可选，跨币种依赖 fx。
- PC 前台退货申请：账户页已支付/已发货/已完成订单卡内联「申请退货」（原因 + 金额，留空按剩余全额），提交后展示退货状态；对接既有 RMA 接口，E2E 实测（含空原因拦截与全额申请）。
- 商城前台：移动端底部导航、客服悬浮球避让、favicon、无封面渐变占位图（确定性配色）、sanitize 图片懒加载顺序修复（消除自检期假请求）。
- 冒烟脚本固化进仓库：`shop-web/scripts/e2e-storefront.mjs`（`npm run e2e`，Playwright + 系统 Edge，无需下载浏览器；覆盖首页/购买闭环/收银台/已支付面板，E2E_PHONE+E2E_PASSWORD 可选追加会员流程），本轮 7/7 通过。

## 4. 已知预存红（框架区，不属本项目改动）

以下失败在底座 0.1.1 上已存在，均位于框架区，按 AGENTS 不手改：

- `cmd/nexadmin`：`TestSourcePackageBoundarySymlink`、`TestUpgradeTransaction`（Windows 文件锁/重命名/权限差异）
- `core/ctl`：`TestVerifySHA256`、`TestReinitUsesConfiguredBackupDir`（Windows 权限/路径）
- `core/setup`：`TestS3OverlayWrittenWithStrictPerms`（Windows 权限位）
- `modules/system/user`：两个 `TestResolveExternalAutoCreate*`（sqlmock 期望与当前查询不一致）

另外底座两处发布缺陷的本地补丁与升级注意见 `framework-patches.md`。

## 5. 上线前必须由业务方提供

1. 法务文本：替换 `internal/modules/content/seed.go` 的 `[PLACEHOLDER]`。
2. 微信：商户号、APIv3 证书/平台证书、request 合法域名、真机与分享卡片、订阅消息模板、`msgSecCheck` 认证。
3. 基础设施：生产 Meilisearch 实例、S3/CDN、SMTP；本机无法下载 Meili 二进制（GitHub 连接被重置），真实实例回归待补。
4. 其他支付：PayPal/支付宝商户凭证与 `my.tradePay`/回调接入；当前只有抽象层与微信/Stripe 实现。
5. README 中的许可证与技术支持联系方式。

## 6. 发布门禁

```bash
go build ./... && go vet ./...
go test ./internal/... ./plugins/...
cd web && npx tsc --noEmit && npm run build
cd shop-web && npx tsc --noEmit && npm run build
cd mini-app && npx tsc --noEmit && npm run build:weapp   # 支付宝：npm run build:alipay
```

生产迁移：`bin/nexadmin-server migrate`；部署模板与渠道配置见 `deploy.md`。

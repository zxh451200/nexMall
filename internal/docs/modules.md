# 业务模块速查（P0）

> 代码即文档，这里只记「模块 → 表 → 接口 → 权限」和几条改代码时必须守住的不变式。

## 模块

| 模块 | 表 | 主要接口 | 权限码 |
|---|---|---|---|
| `shop` | `biz_shop`（平台级，`owner_tid`=店铺所属租户）、`biz_merchant_kyc`（租户级） | 商家入驻 `POST /mall/onboard`、公开店铺 `GET /mall/shops/:handle`、运营 `GET/POST /shops`、`PUT/DELETE /shops/:id`、**`GET/PUT /merchant/kyc`、`POST /merchant/kyc/submit`**、平台审核 `GET /admin/kycs`、`GET /admin/kycs/:id`、`POST /admin/kycs/:id/approve|reject` | `shop:list` `shop:edit` `shop:delete` |
| `catalog` | `biz_category`（平台）、`biz_product` `biz_product_sku` `biz_inventory`（租户级） | 商家 `GET/POST/PUT/DELETE /products`、**`GET /products/low-stock`**、前台 `GET /mall/products`（keyword/categoryId/sort=price_asc|price_desc）、**`GET /mall/products/facets`**、`GET /mall/products/:id`；超管 `POST /admin/search/reindex` | `catalog:list` `catalog:edit` `catalog:delete` |
| `pricing` | `biz_market` `biz_fx_rate` `biz_price_history` `biz_tax_jurisdiction` `biz_tax_rule`（平台级）、`biz_flash_sale`（租户级） | `GET /markets`、`GET /markets/:code`、`POST /mall/quote`、`GET/POST/PUT/DELETE /flash-sales`、`GET /mall/flash-sales`；纯函数 `Derive`/`Compute` | `pricing:list` `pricing:edit` `pricing:delete` |
| `member` | `biz_member`（含 `spend_minor` `token_version` `email_verified`）`biz_member_address` `biz_member_token` `biz_member_wechat` `biz_country_profile` `biz_member_tier`（平台级） | 公开：`POST /mall/member/{register,login,refresh}`、**`POST /mall/member/phone/{code,verify}`**、**`POST /mall/member/wechat/login`**、**`POST /mall/member/password/{forgot,reset}`**、**`POST /mall/member/email/{verify,resend}`**、`GET /mall/member/me`、`POST /mall/member/logout`、`GET/POST/PUT/DELETE /mall/member/addresses`、`GET /mall/countries`、`GET /mall/member/points`、`POST /mall/member/points/redeem`、**`GET /mall/member/tier`**、**`GET /mall/member/coupons`、`POST /mall/member/coupons/claim`** | 无后台权限码 |
| `promo` | `biz_coupon` `biz_coupon_use` `biz_member_coupon` `biz_points_account` `biz_points_ledger`（平台级） | 后台 `GET/POST/PUT/DELETE /coupons`；公开 `POST /mall/coupon/check`；会员卡包 `Wallet/Claim`；积分服务层 `EarnInTx/RedeemInTx/IssuePointsCoupon` | `promo:list` `promo:edit` `promo:delete` |
| `review` | `biz_review`（平台级，`shop_tid`） | 公开 `GET /mall/products/:id/reviews`；会员 `POST /mall/products/:id/reviews`（仅已验证购买） | 无后台权限码 |
| `analytics` | `biz_event`（租户级） | 公开 `POST /mall/events`（批量 ≤20，Cookie 同意后才上报）；后台 `GET /events`、`GET /events/summary?days=7` | `analytics:list` |
| `media` | 只读框架表 `sys_file`（按 token 取公开图） | 公开 `GET /mall/media/variant?token=&w=160|320|640|960|1280` | 无后台权限码 |
| `fulfillment` | `biz_ship_template` `biz_shipment` `biz_shipment_event`（租户级） | `GET/POST/PUT/DELETE /ship-templates`、`POST /orders/:id/shipment`、`GET /orders/:id/shipments`、`PUT /shipments/:id/status`、**`POST /shipments/:id/track`、`GET /shipments/:id/tracking`**、`GET /shipments/:id/label`（HTML）、`GET /shipments/:id/label.pdf`、**`GET /mall/shipments/lookup`**、**`GET /mall/member/orders/:id/shipments`** | `fulfillment:list` `fulfillment:edit` `fulfillment:delete` |
| `customs` | `biz_hs_code`（平台级）、`biz_decl` `biz_decl_item`（租户级） | `GET/POST/PUT /hs-codes`、`POST /orders/:id/declaration`、`GET /orders/:id/declarations`、`GET /declarations/:id`、`POST /declarations/:id/submit`、`GET /declarations/:id/invoice`、**`GET /declarations/:id/invoice.pdf`** | `customs:list` `customs:edit` |
| `settlement` | `biz_commission_rule`（平台级）、`biz_settlement` `biz_settlement_item` `biz_payout_batch` `biz_payout_item`（租户级） | `GET/POST/PUT /commission-rules`、`POST /settlements/generate`、`GET /settlements`、`GET /settlements/:id`、`PUT /settlements/:id/status`、**`GET /settlements/:id/reconciliation`**、**`GET /settlements/:id/reconciliation.csv`**、**`GET/POST /payouts`、`GET /payouts/:id`、`POST /payouts/:id/pay`、`POST /payouts/:id/cancel`** | `settlement:list` `settlement:edit` |
| `content` | `biz_banner` `biz_article` `biz_article_lang` `biz_legal_doc`（平台级） | 公开：`GET /mall/banners`、`GET /mall/articles`、`GET /mall/articles/:slug`、`GET /mall/legal/:type`、**`GET /mall/sitemap.xml`**；后台：`/banners`、`/articles`、`/legal-docs` | `content:list` `content:edit` |
| `privacy` | 无自有表（只读/匿名化既有表） | 消费者：`GET /mall/member/me/export`（数据导出）、`DELETE /mall/member/me`（注销，需 `{"confirm":true}`） | 无后台权限码 |
| `trade` | `biz_cart` `biz_cart_item` `biz_trade_group` `biz_idem`（平台级）、`biz_trade_order` `biz_trade_order_item` `biz_refund` `biz_return_request` `biz_order_address` `biz_groupbuy` `biz_groupbuy_activity` `biz_groupbuy_join`（租户级） | 前台 `POST /mall/cart/items`、`GET /mall/cart`（可选 `?market=` 按市场换算展示价）、`PUT /mall/cart/items/:skuId`（覆盖数量 1-99）、`DELETE /mall/cart/items/:skuId`、**`POST /mall/cart/merge`**、`POST /mall/checkout`、`POST /mall/pay`、`GET /mall/orders/lookup`、**`GET /mall/member/orders`、`GET /mall/member/orders/:id`**、**`POST /mall/member/orders/:id/returns`、`GET /mall/member/orders/:id/returns`、`GET /mall/member/returns`、`GET /mall/member/returns/:id`、`POST /mall/member/returns/:id/cancel`**、`GET /mall/groupbuys`、`POST /mall/groupbuys/checkout`、`GET /mall/groupbuys/activities/:id`；商家 `GET /orders`、`GET /orders/:id`、`PUT /orders/:id/status`、`POST /orders/:id/refund`（可选 `restock`）、`GET /orders/:id/refunds`、**`GET /returns`、`GET /returns/:id`、`POST /returns/:id/approve`、`POST /returns/:id/reject`**、`GET /orders/stats`、**`GET /orders/export.csv`**、`/groupbuys` CRUD、`GET /groupbuys/:id/activities`；超管 `POST /admin/orders/expire`、**`POST /admin/orders/autocomplete`**、`POST /admin/groupbuys/expire` | `trade:list` `trade:edit` |
| `payment` | `biz_pay_txn`（平台级） | `GET /payments`（只读）；扣款由 trade 在同一事务内调 `Service.Charge` | `payment:list` |

## 不变式（改代码前先看这几条）

1. **平台级表绝不能有 `tenant_id` 列**。`core/database` 的租户回调按**列名**匹配，一旦出现就会被自动追加条件；
   店铺维度请用 `owner_tid` / `shop_tid`。平台运营跨租户查询用 `tenant.Skip(ctx)`。
2. **子订单的 `TenantID` 必须显式赋值**。`TenantModel.BeforeCreate` 在非零时直接返回，不会覆盖；
   不赋值就会被填成当前请求租户（跨店拆单会错）。
3. **库存只能条件更新扣减**：`qty_on_hand - qty_locked - qty_reserved >= n`，`RowsAffected==0` 即失败并回滚整个事务。
   本仓库没有分布式锁，别用「先查再改」的写法。
4. **幂等三层**：`biz_idem(scope,idem_key)` 唯一约束 + `unique(provider, provider_txn_id)` + 状态机 `WHERE status=?`。
   下单重放返回首次结果；支付重放返回同一笔流水。
5. **金额永远是 minor units + 币种**，精度用 `internal/pkg/money` 的 `Exponent`（KWD/BHD/OMR=3，JPY=0），不要写 `*100`。
6. **订单金额一律用下单快照**（`unit_minor`/`currency_expert`/`fx_rate`），退款与对账不得二次换算。
7. 前台 `/mall/**` 是匿名组：按 IP 限流 + 可选会员令牌；后台接口走 `r`（需登录 + 权限码）。
   `/mall` 分组已挂 `X-Request-ID` 中间件。
8. **退款**：仅 `paid|shipped|completed` 可退；`amountMinor=0` 表示退剩余全额；累计退款不得超订单金额
   （`orders.refunded_minor` 累加），退完置状态 `refunded`。商家可传 `restock:true` 回补库存并释放秒杀配额；
   **父单支付状态保持 `paid`**（不做部分退款后的支付状态回写），这是有意取舍，结算冲销另走对账流程。
9. **派生价**只在 `pricing.Derive` 里算，订单必须存快照；税费只在 `pricing.Compute` 里算，规则来自 `biz_tax_*`。
   `biz_market` 启动时幂等种入三条：`US`（USD，不含税）、`EU`（EUR，含税，markup 150bp）、`SA`（SAR，含税，markup 200bp，舍入步长 5）。
10. **跨币种必须用汇率换算**（`quote.go` 的 `convert`）：商家只维护基准价，SKU 币种 ≠ 市场币种时按 `biz_fx_rate` 最新一条换算；
    缺汇率返回 400 `pricing.missing_fx_rate`，**绝不静默按 1:1**。启动会种两条占位汇率（`source='seed'`，P3 由汇率源覆盖）。
11. **含税市场总额 = 小计**（税已含在小计里），不含税市场才 `小计 + 税`。这是最容易写错的一处，`quote_test.go` 已用金标值锁住。
12. **消费者令牌与后台令牌完全隔离**：`aud="mall-member"`、独立密钥（`NEXMALL_MEMBER_JWT_SECRET` 或 `data/member.jwt.secret`），
    绝不接入 `core/auth` 的 Provider；否则会把后台密码登录顶掉。
13. **券核销必须原子**：`UPDATE biz_coupon SET used_qty = used_qty + 1 WHERE id = ? AND (total_qty = 0 OR used_qty < total_qty)`，
    `RowsAffected=0` 即已抢完并回滚整单；同时写 `biz_coupon_use` 留痕。折扣按店铺小计 floor 分摊，余数补第一张子单，保证父子总额一致。
14. **一单一发货单**（`uk_biz_shipment_order`）；发货前订单必须是 `paid`；先建发货单再调 `trade.SetStatus(shipped)`，
    后者失败要删除发货单补偿，不能出现「订单已发货但没有发货单」或反之。
15. **报关发票金额必须守恒**：`sum(声明行 lineValueMinor) == 订单总额`；无折扣时行值等于 `qty × unitValueMinor`，
    有折扣时按权重分摊、零头并入最后一条。报关单状态只允许 `draft → submitted`。
16. **结算单四项守恒**：`gross/commission/refund/net` 的汇总值必须等于其明细之和，且 `net = gross - commission - refund`（允许负数，不夹零）；
    账期按 `(tenant_id, period_start, period_end)` 唯一，重复生成幂等返回既有单。佣金按**单笔**四舍五入后汇总，不能用总额乘费率再舍入。
17. **内容语言回退**：文章 `lang → zh-CN → 任意语言`；法务按 `market 精确 → 全局('')`、同档取 `effective_at` 最新。
    法务 HTML 出厂值是 `[PLACEHOLDER]`，**上线前必须由法务替换**；前端渲染前必须走白名单清洗（`shop-web/src/lib/sanitize.ts`）。
18. **收货地址是订单快照**：结算时（可选）为**每个子订单**写一条 `biz_order_address`，之后改地址簿不影响历史订单；
    面单只读快照，所有动态值必须 `html.EscapeString`（有单测覆盖 `<script>`）。
19. **对账闸门**：`sum(结算明细四项) == 结算单头四项` 且 `len(lines)==order_count`，不成立时 `reconciliation` 与 CSV **一律返回 409**，不允许导出不平的账。
20. **积分闭环**：支付成功按**实付金额 1%（100bp）向下取整**发放，同一 `(member, order_earn, trade_group, groupID)` 唯一键防重发；积分失败用 SAVEPOINT 隔离，**不能让支付回滚**（`PayResult.PointsEarned=0` 表示未发）。兑换用条件更新扣减（`balance>=points`），成功后生成 `PT-XXXXXXXX` 个人券（1 point = 1 minor，30 天，限用一次）。
21. **PDF 支持 Unicode（内嵌 OFL 字体）**：面单与发票 PDF 内嵌 Noto Sans SC（中文）与 Amiri（阿拉伯语）子集，许可证在 `internal/pkg/pdfkit/assets/`；纯 ASCII 文档不注册字体（仍用 Helvetica，零额外开销）。阿拉伯语用 `gopdf.ToArabic` 选 Presentation Forms + run 级 RTL（数字、单号、拉丁词保持原顺序），地址整体为阿语时整块右对齐。没有完整 bidi 引擎：中阿混排的长段落应使用 HTML/JSON 版本；PDF 仍是可打印副本。HTML/JSON 永远是完整参照版，页脚保留说明。
22. **等级折扣在券之前**：`tierDiscount = round(quoteTotal × tier.discountBp)`（half-even，夹到 `[0, 总额]`），再算券；`total = 总额 − 等级折扣 − 券折扣`，下限 0。两份折扣各自按店铺小计 floor 分摊、余数补第一单，**父子金额必须各自守恒**。
23. **累计消费只增不减**：`Pay` 成功后 `member.spend_minor += 订单总额`（SAVEPOINT 隔离，失败不回滚支付）；等级每次按 `spend_minor` 实时取最高档，**退款不回退等级**（业务决定，若要回退需改成按流水重算）。
24. **`/orders/stats` 按 UTC 日聚合**：`todayPaidMinor` 为 UTC 当天零点起；`last7d` 固定 7 项、缺日补 0；`mixedCurrency=true` 时金额不可直接相加。
25. **对账差异与 409 闸门分离**：`Balanced()`（四项守恒）不平 → 409 阻止导出；差异归类（`missing_payment`/`amount_mismatch`/`refund_mismatch`/`order_not_found`）只写入 JSON 供人工核对，**不影响导出是否放行**，CSV 不含差异列。
26. **超时关单只做四件事**：父单 `pending→closed`（条件更新，`RowsAffected=0` 即已被支付）、子单 `→cancelled`、`UnlockInTx` 释放库存、退回券的 `used_qty`。默认 TTL 30 分钟（`NEXMALL_ORDER_TTL_MINUTES`，下限 5 分钟）；后台每分钟跑一次，多实例靠 `cache.Locker.SetNX` 租约互斥；超管可用 `POST /admin/orders/expire?beforeMinutes=N` 演练。
27. **消费者查询必须双要素**：订单查询要「父单号 + 下单邮箱」、物流查询要「子单号 + 下单邮箱」；**不匹配与不存在都返回同一个 404**，且限流 10/min，禁止用订单号枚举他人订单。
28. **退款回补库存是可选动作**（`restock=true`）：按订单行数量加回 `qty_on_hand`，`biz_refund.restocked` 留审计；默认不回补，已发货订单由操作者确认货已退回后再勾选。
29. **秒杀**：报价取 `min(派生价, 秒杀价)`，只在秒杀价更低且币种一致时生效；订单行记录 `flash_sale_id`；下单事务内 `ReserveFlashInTx` 条件更新占配额（含单笔限购），关单与退款回补时 `ReleaseFlashInTx` 归还。**配额不足整单回滚**，不允许超卖。
30. **拼团**：规则（租户）+ 活动（开团 24h 或规则结束，取更早）+ 参与（同活动同邮箱唯一）。`joined >= target` 即成团；超时未成团由后台任务置 `failed`，对已支付订单全额退款并回补库存，未支付订单交给超时关单。
31. **拼团单走独立下单路径**：金额 = 拼团价 × 数量，**不做市场换算、不计税、不叠等级折扣**（有意简化，拼团价被视为含税一口价）；支付、发货、退款复用普通订单链路。`/mall` 分组的 `OptionalMember` 会把登录会员写进父单 `member_id`（游客为 0），所以会员在「我的订单」能看到自己开的团/参的团。
32. **商城端入口**：商品详情页按所选 SKU 拉 `/mall/flash-sales` 与 `/mall/groupbuys?skuId=`，命中秒杀时显示秒杀价（划线基准价 + 截止时间），拼团区可直接「发起拼团」或「参团」；参团弹窗填邮箱、数量（受单笔限购）与可选地址，提交后立即走 mock 支付，成功后给出订单号与物流查询入口。**秒杀价按 SKU 币种展示，结算仍按市场换算**（与列表/详情的既有口径一致）。
33. **商品详情价格以 `POST /mall/quote` 为准**：按当前市场（`useMarket`）与默认国家取价，因此会同时体现市场换算、秒杀价与四舍五入；当展示币种与 SKU 币种不同时页面标注「已按所选市场换算」。商户订单导出 `GET /orders/export.csv` 带 BOM、`order_no/status/total/currency/refunded/created_at` 六列、最多 10000 行；CSV 金额按币种精度展开，不使用浮点。
34. **前端请求必须带 `Accept-Language`**：`shop-web` 的 axios 拦截器把当前界面语言写进请求头，后端 `middleware.I18n` 据此返回对应语言的错误文案；新增的语言（ar-SA）同样生效。
35. **数据主体权利（`privacy` 模块）**：导出 = 账号 + 地址 + 积分账户与流水 + 全部订单（父单/子单/行），带 `Content-Disposition: attachment` 并按 IP 限流（5 次/10 分钟）；注销 = 匿名化账号（邮箱 `deleted+<id>@invalid`、清空密码/昵称/电话、状态 `deleted`）、删除地址与积分、清空订单上的下单邮箱；**订单/支付/结算记录按法定留存保留**，注销后旧凭据无法登录、旧「订单号+邮箱」查询失效。
36. **跨引擎布尔列**：Go `bool` 字段在 PostgreSQL 必须是 `BOOLEAN`（pgx 拒绝 bool→int2），MySQL/MariaDB 用 `TINYINT`。迁移 020 已把 `is_default/rtl/cod_allowed/restocked/restricted` 五列在 PG 上改为 BOOLEAN；**新增 bool 字段时必须同时写对三种引擎的列类型**，否则 PG 会在首次写入时报 `cannot find encode plan`。
37. **隐私模块跨域读取**：`privacy` 用 `tenant.Skip` + 明确列名读取 member/trade/promo/review 的表（不 import 它们的模型），避免与 `trade→member` 的依赖方向冲突；导出含账号、地址、积分、订单、评价、卡包与核销记录；注销删卡包、解绑核销、清空订单地址快照的姓名/电话/街道/城市/邮编、把评价的 `member_id` 置 0 并改作者名为 `Deleted member`。新增列不自动进入导出，改表时要同步 `Export` 的 `Select`。
38. **登出与注销都即时失效**：令牌带 `jti`；`Logout` 把 access（以及客户端提交的 refresh）的 jti 写入 `member:revoked:<jti>`，TTL 与令牌到期一致；所有会员守卫与 `/mall/member/refresh` 都查黑名单。另外所有守卫在验签之后再查一次 `biz_member.status`，非 `active` 一律 401/匿名（覆盖注销场景，不依赖缓存）。**黑名单存在 cache**：memory 驱动重启即清、且多实例不共享——生产必须用 Redis；`Logout` 只有客户端提交 refresh 时才能吊销 refresh。代价是每个受保护请求一次状态查询 + 一次缓存查。
39. **合规自助 UI**：账户页「数据与账号」卡片提供「下载我的数据」（带令牌取 blob，走 `/mall/member/me/export`）与「注销账号」（展开后必须手输确认词 `DELETE`，成功后清本地令牌并回首页）。注销按钮**不得**做成一次点击即生效。
40. **运营查询口径**：商家订单列表的 `keyword` 同时匹配 `order_no` 与所属父单的 `buyer_email`（`EXISTS` 子查询），仍受租户隔离；`GET /products/low-stock` 按 `qty_on_hand - qty_locked - qty_reserved <= threshold` 升序返回本租户 SKU，阈值默认 10、上限 100000，`limit` 默认 20、上限 200。工作台「低库存」卡失败时显示占位符，不拖垮其它卡片。
41. **对账差异只展示不改判**：结算详情在四项汇总之外列出 `discrepancies`（最多 10 条，类型 + 订单号 + 期望/实际），它**不参与** 409 闸门，也不改变状态推进按钮的可用性。
42. **错误文案全覆盖**：所有 `response.BadRequest/Conflict/NotFound/Forbidden/Unauthorized/Unavailable` 的 key 必须能在 `core/i18n/locales` 或 `config/locales` 找到（当前 186 个 used key 全覆盖，缺失 0）。加新错误时同步补中英两份；用一次性脚本比对 `internal/**/*.go` 与两份 YAML 的扁平 key 集合即可。
43. **会员写接口独立限流**：地址增删改与积分兑换挂在 `mall-member-write`（`ByIP`，60 次/分钟），与登录/注册的 10 次/分钟分开；导出接口另挂 5 次/10 分钟。
44. **时间比较一律 UTC**：库里的 `created_at/updated_at/expire_at` 都是 UTC（连接层 `NowFunc=UTC`）。任何拿 `time.Now()` 结果去和这些列比较的入口，必须在比较前 `.UTC()`；`ExpireBefore` / `ExpireGroupbuys` 已在内部归一化，`utcDay` 本身也做了归一化。**曾经的真实事故**：定时任务传入本地时间（+08:00），cutoff 比库里时间快 8 小时，新订单 25 秒后被误判超时并释放库存——并发压测时表现为「10 单成功但库存回到 10」。
45. **防超卖以并发实测为准**：25 个并发结算抢 10 件库存 → 恰好 10 成功、15 个 409、库存归零、无其它错误（`D:\tmp\nexmall\verify-oversell.sh`）。下单接口自身的 30 次/分钟限流会让更高并发出现 429，这不是超卖，压测时要先算上限流。
46. **卡包与每人限领/限用**：`biz_member_coupon` 每个 `(member_id, coupon_id)` 只有一行，`qty` 是领取份数；领取用 `OnConflict DoNothing` + `qty < per_member` 条件自增，并发不会超领（`per_member=0` 视为不限领，按 99 兜底）。**核销次数不写卡包**，始终以 `biz_coupon_use(member_id)` 计数；因此 `CouponUse.MemberID` 必须取下单身份（不是购物车行的 `member_id`，匿名车恒为 0）。结算在券行 `UPDATE` 之后计数：券行锁让同一张券的并发结算串行，超过 `per_member` 返回 `reason=per_member` 并回滚整单。**`per_member>0` 的券必须登录使用**：游客不带令牌会返回 `reason=login_required`，否则不带 Authorization 就能绕过限用；不限领券（`per_member=0`）游客仍可直接用。领取只是把券放进卡包，不等于锁库存/锁发行量——真正的总量闸门仍在结算时的 `used_qty` 条件更新（`D:\tmp\nexmall\verify-wallet.sh`）。
47. **登录后合并游客车**：`POST /mall/cart/merge`（会员令牌）按当前设备的 `anonToken` 合并。会员没有 open 车时直接把游客车 `member_id` 认领（token 不变）；已有同币种车时按 SKU 相加（单行夹到 99），游客车置 `status=merged`，之后用原 `anonToken` 取不到；币种不同返回 409 `trade.currency_mismatch`，两边都不动。响应会带回目标车 token，前端写到本地存储。**源车已经属于其他会员时返回 403**，不能被他人认领；关闭源车与认领都用条件更新（`member_id=0 AND status=open`），同一 token 并发合并只有一方生效，另一方直接返回会员车而不是 500。合并只是搬运行，不碰库存（库存仍在下单事务里条件扣减）；未登录调用 401（`D:\tmp\nexmall\verify-cart-merge.sh`）。
48. **发货后自动完成**：订单 `shipped` 且发货单时间（`COALESCE(delivered_at, shipped_at, created_at)`）早于 cutoff → `completed`；默认 7 天（`NEXMALL_ORDER_AUTOCOMPLETE_DAYS`，下限 1 天），后台每小时跑一次并靠缓存租约互斥，超管可用 `POST /admin/orders/autocomplete?beforeMinutes=0` 演练，`dryRun=1` 只报数量不写库。条件更新 `WHERE status='shipped'`，与退款 / 手工完成并发时只有一方生效；完成不改金额、不补发积分（积分在支付时已发），未发货的 `paid` 单不会被推进（`D:\tmp\nexmall\verify-autocomplete.sh`）。
49. **评价只认已验证购买**：`POST /mall/products/:id/reviews` 需要会员令牌，并在 `trade.PurchasedOrderForProduct` 里按 `group.member_id + order.tenant_id + order_item.product_id` 找 `paid|shipped|completed` **且未全额退款**（`refunded_minor < total_minor`）的订单；找不到返回 403，**不能只信前端**。`(order_id, product_id)` 唯一键保证同一订单同一商品只评一次（重复 409）。列表公开、取最新 20 条，`average` 用 `AVG` 实时计算（不存汇总列）。作者名是创建时的昵称快照，没有昵称显示 `Customer`（不暴露邮箱）；注销时 `privacy` 把 `member_id` 置 0、作者名改为 `Deleted member`，正文保留（`D:\tmp\nexmall\verify-review.sh`）。
50. **密码重置与令牌版本**：`POST /mall/member/password/forgot` 无论邮箱是否存在都返回 200（防枚举）；令牌 32 字节随机、只存 SHA-256、30 分钟、一次性，重新申请会让旧链接立即失效。`POST /mall/member/password/reset` 成功后 `biz_member.token_version + 1`，所有旧 access/refresh 的 `ver` 对不上立即 401；会员守卫一次主键查询同时检查 `status` 与 `token_version`。邮件默认写 `data/mail/outbox/*.eml`，`NEXMALL_MAIL_DRIVER=smtp` 时走 SMTP（`NEXMALL_MAIL_HOST/PORT/USER/PASS/FROM`），链接基址用 `NEXMALL_PUBLIC_BASE_URL`。邮件发送失败只记日志，不影响响应（`D:\tmp\nexmall\verify-password-reset.sh`）。
51. **商品搜索**：关键词同时匹配 `title`、`description` 与 SKU 编码（`EXISTS biz_product_sku`），统一 `LOWER(...) LIKE` 抹平 MySQL/PG 大小写差异，并用 `escapeLike` 转义 `% _ \`，避免用户输入通配符把查询放大成全表扫描（`D:\tmp\nexmall\verify-search.sh`）。
52. **浏览器 E2E**：`D:\tmp\nexmall\ui-e2e.cjs`（Playwright 1.64 + 系统 Chrome）跑真实前端链路：评价列表与登录提示、注册、邮箱验证提示与落地页、卡包领取、忘记密码、未购买会员评价被后端拒绝；同时断言无页面脚本错误与无 5xx。默认连 `http://localhost:5199`（Vite dev）与 `http://127.0.0.1:18080`（后端）；MySQL 由 phpStudy 手动开关，停服时用 PG 起同一套后端即可复跑。截图落在 `D:\tmp\nexmall\ui-*.png`。
53. **邮箱验证**：注册成功即发 24 小时一次性验证链接（`biz_member_token` purpose=`verify_email`，只存 SHA-256）；`POST /mall/member/email/verify` 无需登录，令牌一次性，重新发送会让旧链接失效；`/email/resend` 需登录且 3 次/10 分钟。`biz_member.email_verified` 只做账号安全提示，**不阻塞下单 / 评价**；注册时邮件发送失败只记日志。注销会删除该会员的 `biz_member_token`（`D:\tmp\nexmall\verify-email-verify.sh`）。
54. **小程序静默登录与会员订单**：`POST /mall/member/wechat/login` 用 `code` 换 openid（`NEXMALL_WECHAT_APPID/SECRET`，`NEXMALL_WECHAT_API_BASE` 可指向 mock）；`biz_member_wechat.openid` 唯一，一个 openid 对应一个会员。新会员用 `wx_<hash>@wechat.invalid` 占位邮箱（满足现有 NOT NULL 唯一键），会员视图隐藏该邮箱、找回密码跳过；`session_key` 不落库。小程序复用同一消费者 TokenManager（`aud=mall-member`）。`GET /mall/member/orders(+/:id)` 按 `member_id` 查父单+子单，不依赖邮箱；登录会员结算可省略 `email`，游客仍必填（`trade.email_required`）。注销会删除微信绑定。
55. **退货申请（RMA）**：会员只能对 `paid|shipped|completed` 且 `refunded_minor < total_minor` 的**自己**子订单发起；`amount_minor=0` 表示按申请时剩余全额，超过剩余 400。`open_order_id` 仅在 `requested` 时等于 `order_id`，`(tenant_id, open_order_id)` 唯一保证一单最多一个待审申请（关闭后置 NULL 可再次申请）。申请**不冻结金额、不建退款单**；商家 `approve` 才复用 `Service.Refund`（渠道退款、可选回补库存，幂等键 `rma_<申请ID>`），再条件更新 `requested→approved`；重复 approve 命中退款幂等键，不会二次打款。`reject`/`cancel` 只允许 `requested`，均条件更新并清空 `open_order_id`。
56. **打款批次**：只有 `confirmed` 结算单可以入批，同批结算单币种必须一致；`biz_payout_item(tenant_id, settlement_id)` 唯一，一张结算单同时只能在一个批次。批次 `draft → paid|cancelled`；标记已打款时**批次与结算单在同一事务**内推进，结算单必须仍为 `confirmed`，否则整批回滚（`payout_settlement_changed`），回执号必填。取消草稿会删除明细、保留批次头快照，结算单仍是 `confirmed` 可重新入批。批次 `total_minor == sum(明细金额)`、`settlement_count == len(明细)`。
57. **事件埋点**：`POST /mall/events` 公开批量上报（≤20 条），事件名白名单（page_view/product_view/add_to_cart/begin_checkout/purchase/search）；不存 IP/UA，`props` 必须合法 JSON 且 ≤4KB；会员令牌可选，只注入 `member_id`。查询按租户隔离，summary 用 `CAST(created_at AS DATE)` 统一 MySQL/PG。前端只有 Cookie 同意为 `all` 时才上报（`shop-web/src/lib/consent.ts` 的 `hasAnalyticsConsent()`），同意前不排队、不上报。
58. **商户 KYC**：一个租户一份档案（`tenant_id` 唯一）。`draft|rejected` 可编辑，`pending|approved` 锁定；提交要求主体名称/注册号/国家/联系人/合法邮箱/至少 1 份证明/打款账户齐全，并用条件更新把 `draft|rejected` 推进到 `pending`。平台审核只允许 `pending`，驳回必须写原因。证明材料只接受 `https://` 或站内 `/` 路径，最多 10 份、每份 ≤500 字符。
59. **承运商轨迹**：`POST /shipments/:id/track` 调 `internal/pkg/carrier` 的 `Tracker`（17TRACK v2.2 兼容；未配 key 返回 503，`NEXMALL_TRACKER_PROVIDER=mock` 仅供验证）。轨迹按 `(tenant_id, shipment_id, event_key)` 唯一，`event_key` 由发生时间+状态+描述+地点哈希，重复同步不产生重复行；原始报文截断到 60KB 存 `raw`。读取接口只返回本租户数据，按发生时间倒序。消费者订单详情用 `GET /mall/member/orders/:id/shipments`（RequireMember）：先校验父单 `member_id`，再返回该父单所有子单的发货单与轨迹；别人的单 404、匿名 401，不依赖下单邮箱。
60. **动态 sitemap**：`GET /api/v1/mall/sitemap.xml` 输出静态页 + 最多 4000 个在售商品 + 1000 篇已发布文章；base URL 取 `NEXMALL_PUBLIC_BASE_URL`，缺省按请求 Host 拼 `https://`（生产必须配置）。XML 逐段 `xml.EscapeText`，缓存 1 小时。生产 nginx 需把 `/sitemap.xml` 反代到该路径，`robots.txt` 已声明。
61. **前台搜索**：`GET /mall/products` 支持 `keyword`、`categoryId` 与 `sort=price_asc|price_desc`（非法/缺省回落最新）；`GET /mall/products/facets` 返回分类计数（`category_id<>0`）与基准价区间。价格排序按 `base_amount`，多币种列表不保证展示价单调；分类来自平台 `biz_category`，未分类商品不进分面。
62. **搜索引擎适配**：设置 `NEXMALL_SEARCH_URL`（可选 `NEXMALL_SEARCH_KEY/INDEX`）后，`/mall/products` 与 facets 优先走 Meilisearch，HTTP 失败或未配置回落数据库；索引文档含 title/description/skuCodes，`matchingStrategy=all` 保证 `SKU-UNIQ-2` 不会把同前缀 SKU 一起搜出来；`POST /admin/search/reindex` 清空后分批 upsert（排序/过滤字段由 settings 固定）。Meilisearch 的 settings/documents/clear 都是异步任务，客户端必须轮询 `/tasks/:uid` 到成功再返回，否则重建接口刚返回时搜索还读不到新文档（真实实例验证见 `search_integration_test.go`）。索引同步：商品新增/修改/下架在事务提交后按单条 upsert/delete 增量同步（5 秒超时，失败静默，不影响保存；未配置索引直接跳过），管理端全量重建仍保留作为兜底。
63. **图片变体**：`GET /mall/media/variant` 只接受框架 `sys_file` 的**公开** token（`^[A-Za-z0-9]{8,64}$`），宽度白名单 160/320/640/960/1280，**不接受任意 URL**，避免变成 SSRF 代理。源文件 ≤20MB、像素 ≤40MP；等比缩放（只缩不放），PNG/GIF→PNG、其余→JPEG(q85)。变体写入同一存储的 `variants/<token>-w<宽度><扩展名>` 并带 7 天 immutable 缓存；本地驱动不存 Content-Type，读取时按内容嗅探。并发缩放上限 4，超限的源返回 `media.too_large`，SVG/非图片返回 `media.unsupported_type`。存储配置必须与框架 `file` 模块一致（同 `DataDir/uploads/files` 或同一 S3 bucket），否则查得到记录但读不到对象。
64. **会员手机号绑定**：`POST /mall/member/phone/code` 与 `/verify` 都要求会员登录；验证码 6 位、5 分钟有效、同号 60 秒冷却、连续错 5 次作废，发送接口另有 5 次/10 分钟 IP 限流。中国大陆 11 位自动补 `+86`，其它号码必须带国家码；绑定前检查 `biz_member.phone_e164` 不与其他会员重复（409 `member.phone_taken`）。验证码只以加盐 SHA-256 存 cache，`sms.provider` 为空返回 503 `member.sms_unavailable`；`log` 通道仅供开发。
65. **微信支付 JSAPI**：插件渠道 code `wechat_jsapi`，配置 `appid/mch_id/api_v3_key/cert_serial_no/notify_url/private_key/platform_cert`（后两者为 PEM）。`trade.Pay` 从 `biz_member_wechat` 取 openid 作为 `PayerID`，渠道返回小程序 `requestPayment` 所需的 `payParams`；未绑定微信返回 400 `payment.payer_required`。请求用商户 RSA 签名；回调验 `Wechatpay-Signature`（平台证书）+ 5 分钟时间窗，再用 APIv3 key AES-256-GCM 解密；查询/退款按 `out_trade_no`，退款需要原单 total。渠道配置含 PEM，`plg_payment_channel.config_json` 已由插件迁移 002 扩为 TEXT；真实商户号/证书仍需上线前复验。
66. **在线客服 IM（插件 im）**：访客用不可枚举 `visitorToken` 开会话（`bizType/bizNo` 幂等挂商品/订单），坐席认领写 `assignee_id/name`（`assignee=me` 过滤，可释放/转派），未读数按 `seq > agent_read_seq` 计算。消息默认 2000 字；附件先 `POST /plugins/im/visitor/attachments?convNo=`（图片或 PDF/ZIP/TXT/CSV、≤10MB），图片以 `!img <站内URL>`、文件以 `!file <站内URL>|<名称>` 发送，URL 只接受本站附件前缀。坐席关闭后访客可 `POST /plugins/im/visitor/conversations/:no/reopen` 重开；SSE 每 5 秒发 refresh 事件，跨实例消息最迟 5 秒可见。附件存框架存储 `im-files/`，登记到 `plg_im_attachment`；启动后每 6 小时清理 24h 前未被消息引用的孤儿文件。公开 URL 仅靠随机 key 保护，不写 `sys_file`。

## 部署

两套区域部署模板在 `ops/`（compose / nginx / env 样例，cn 与 global 分库），说明见 [deploy.md](deploy.md)。
本机没有 docker，模板未做 `docker compose config` 语法校验，上线前必须在有 docker 的机器跑一次。

## 迁移

- 目录：`migrations/business/{mysql,mariadb,postgres}/NNN_名.sql`，三引擎各一份，只建表不写数据。
- MySQL 与 MariaDB 可以用同一份内容；PostgreSQL 必须不同（`TIMESTAMP(3)` vs `DATETIME(3)`、`SMALLINT` vs `TINYINT`、
  `NUMERIC` vs `DECIMAL`）。三份内容完全相同时说明有一个引擎没被真正验证。
- 已执行过的文件改一个字节都会被 checksum 拒绝启动；要改结构就加新编号。
- 全新安装会踩到框架迁移排序缺陷，见 `framework-patches.md` 的「已知框架缺陷」。

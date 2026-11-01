# 小程序端接入与发布

## 代码位置

- 工程：`mini-app/`（Taro 4.3.1 + React 18 + TypeScript，Taroify 1.0.6）。
- 后端接口：现有 `internal/modules/*` 的 `/api/v1/mall/**`，无小程序专用后端模块。
- 鉴权：`POST /mall/member/wechat/login`（`aud=mall-member` 消费者令牌），与后台令牌完全隔离。

## 构建

```bash
cd mini-app
npm install
npm run typecheck
TARO_APP_API_BASE=https://api.example.com/api/v1 npm run build:weapp
```

- Node 20/22 LTS。本机 Node 26 对 Taro 4 属未验证版本，已验证使用便携 Node 22.14.0。
- H5 仅用于本地视觉验证：`TARO_APP_PROXY=http://127.0.0.1:8080 npm run dev:h5`。
- 产物 `mini-app/dist/`；根目录 `project.config.json` 已指向 `dist/`。

## 服务端环境

| 变量 | 说明 |
|---|---|
| `NEXMALL_WECHAT_APPID` | 小程序 appid |
| `NEXMALL_WECHAT_SECRET` | AppSecret（仅服务端，不进入前端仓库） |
| `NEXMALL_WECHAT_API_BASE` | 可选；联调 mock 时指向本地假 jscode2session |
| `NEXMALL_PUBLIC_BASE_URL` | 邮件/支付回跳使用的公网基地址 |

异地部署时把小程序 API 域名加入微信 request 合法域名；没有 HTTPS/备案/类目审核，`wx.login` 之后的业务请求会全部失败。

## P0 支付链路

1. `POST /mall/checkout` 创建父单，`POST /mall/pay` 创建支付单（mock 渠道）。
2. 小程序支付结果页展示模拟收银台，确认时调用
   `POST /api/v1/plugins/payment/mock/cashier/confirm {"paymentNo":"...","outcome":"success"}`。
3. `GET /mall/pay/status?groupId=...` 轮询到 `payStatus=paid`。
4. 真实 JSAPI 支付接入时只替换 `mini-app/src/services/order.ts` 的 `confirmMockPay`，页面流程不变。

## 地址与市场

- `biz_country_profile` 启动时幂等种入 `CN`（结构化地址、6 位邮编、`+86/86/11 位`手机号、locality+street1 必填），
  与 `CN` 市场一起使用；US/DE/SA 保留原有画像。
- 购物车是**单币种容器**：`POST /mall/cart/items` 混币种直接 400，结算报价币种必须等于购物车币种。
  小程序据此由购物车币种反推结算市场，不再让用户任意切市场后触发 `trade.currency_mismatch`。

## 退货（RMA）

- 会员在订单详情对 `paid|shipped|completed` 子订单发起 `POST /mall/member/orders/:id/returns`（`amountMinor=0` 为剩余全额），
  可在审核前撤销；同一订单同时只能有一个待审申请（`(tenant_id, open_order_id)` 唯一）。
- 商家在后台「交易 → 退货申请」审核：通过后复用退款渠道与可选库存回补，驳回只改状态不退款。
- 小程序订单详情展示最近一次申请状态与退款金额。

## 游客订单查询

- 「登录页」与游客状态下的「我的」都提供入口；输入父订单号（`G` 开头）+ 下单邮箱，调 `GET /mall/orders/lookup`，不需要登录。
- 返回父单状态、金额与按店铺拆分的子单/商品行；查询失败统一提示“未找到匹配的订单”，后端对不存在与邮箱不匹配返回同一个 404，避免枚举订单。

## 手机号绑定

- 「我的 → 账号与设置」可绑定手机号：中国大陆 11 位自动补 `+86`，国际号码带 `+`；发送验证码后 60 秒内不能重发。
- 验证码 5 分钟有效、连续错 5 次作废；后端要求会员登录并检查号码未被其他会员占用。`sms.provider` 未配置时接口返回 503，小程序提示“短信服务未启用”。
- 绑定成功后 `GET /mall/member/me` 返回 `phone`，设置页立即显示；号码可用于后续短信通知/找回（具体发送场景需另配模板）。

## 物流与账号安全

- 订单详情调 `GET /mall/member/orders/:id/shipments`（会员令牌）展示承运商、运单号、发货状态与已落库轨迹；接口先校验父单属于当前会员，别人的单返回 404，不依赖下单邮箱。
- 「账号与设置」：忘记密码页发 `POST /mall/member/password/forgot`，重置页粘贴邮件 token 调 `/password/reset`；邮箱验证页粘贴 token 调 `/email/verify`。邮件链接仍指向主站，小程序负责 token 兜底。
- 「联系客服」走平台 IM 插件：`subpackages/member/support` 用 `visitorToken` 打开会话，3 秒轮询拉取消息；商品详情/订单详情会把 `bizType + bizNo + subject` 带进会话，坐席后台能看到来源上下文。

## 评价

- 商品详情「写评价」：会员选 1-5 星、填正文后调 `POST /mall/products/:id/reviews`；后端按「同店已支付/已完成且未全退」校验，未购买返回 403，重复评价 409。
- 成功后刷新评价列表；正文上限 1000 字，作者名取会员昵称快照。

## 埋点

- 入口：`src/lib/analytics.ts`，只上报白名单事件（`page_view/product_view/add_to_cart/begin_checkout/purchase/search`），1.5 秒或 10 条批量发 `POST /mall/events`；失败静默，不影响下单。
- 匿名 id 存本地 `mall-mini-anon-id`；会员令牌存在时由后端注入 `member_id`，后台「分析」看板可直接按会员/事件查看。props 只放关键词、金额等小字段，不采集 IP/UA。
- 已埋点页面：首页/分类/购物车/我的（page_view）、商品详情（product_view、加购）、搜索（search）、结算与拼团（begin_checkout）、支付结果（purchase，每个 groupId 只报一次）。

## 已知边界

- 本机已安装微信开发者工具（`D:\chengxu\微信web开发者工具`），用测试 AppID `wx471144a456fef5fa` 在模拟器验证了首页/商品详情/加购/结算/mock 支付/会员订单/写评价；真机、分享卡片、合法域名、订阅消息与真实支付回调仍需真机 + 商户号复核。
- 秒杀价由结算报价自动命中（后端 `Quote` 校验活动/配额后覆盖单元价），小程序结算无需额外参数。拼团详情页已提供「开团/参团」入口：选团、数量、邮箱与可选地址后调 `/mall/groupbuys/checkout`，直接进入模拟收银台；登录会员的拼团单会写入父单 `member_id`，在「我的订单」可见。
- 订阅消息、内容安全 `msgSecCheck` 需要微信认证/订阅模板，暂不启用；手机号走短信验证码绑定，不依赖微信手机号组件。
- 邮件里的重置/验证链接仍落在 shop-web，小程序支持粘贴 token 完成。支付宝小程序已配置构建目标（`npm run build:alipay`，Taro + `@tarojs/plugin-platform-alipay`），但登录/支付仍只实现微信：支付宝端按 H5 逻辑回退到邮箱登录，`my.tradePay` 与支付宝商户凭证未接入。
- 法务文本 `[PLACEHOLDER]` 必须由法务替换；小程序端只做白名单清洗后渲染，不信任原文。

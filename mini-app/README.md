# NexMall 小程序端（Taro 4）

一套 Taro + React 代码，当前以**微信小程序（weapp）**为 P0 目标，同时能构建 H5 用于本地视觉验证。
接口全部复用现有 `/api/v1/mall/**` 与支付插件，不复制后端业务逻辑。

## 技术栈

| 项 | 选择 |
|---|---|
| 框架 | Taro 4.3.1 + React 18.3.1 + TypeScript 5.6 |
| UI | Taroify 1.0.6（按钮/反馈组件按需引入），金额、数量、空态等由 `src/components/ui` 统一封装 |
| 状态 | Zustand 5（会话 / 购物车 / 市场） |
| 构建 | Webpack 5；Node 22 LTS（本机 Node 26 对 Taro 4 属未验证版本） |
| 鉴权 | `wx.login` → `POST /mall/member/wechat/login`（`aud=mall-member` 令牌），401 单飞刷新 |

## 目录

```
mini-app/
  config/{index,dev,prod}.ts     API 基地址注入、H5 代理、别名
  src/app.config.ts             主包 + 4 个分包 + TabBar
  src/pages/                    首页 / 分类 / 搜索 / 购物车 / 我的 / 登录
  src/subpackages/product/      商品详情（含分享）
  src/subpackages/trade/        结算 / 支付结果 / 订单列表 / 订单详情 / 退货 / 订单查询 / 地址
  src/subpackages/member/       卡包 / 积分 / 等级 / 设置 / 在线客服 / 找回密码 / 重置密码 / 邮箱验证
  src/subpackages/content/      资讯 / 文章 / 法务
  src/services/                 request、auth、catalog、cart、order、member、marketing、content
  src/stores/                   session、cart、prefs
  src/lib/                      money、sanitize、tokens、address、countries、date
  src/components/ui/            金额、数量、空态、按钮等基础组件
```

## 构建与运行

```bash
cd mini-app

# 依赖：使用 Node 20/22 LTS
npm install

# H5（本地联调：先构建，再起带 /api 代理的静态预览）
npm run build:h5
API_TARGET=http://127.0.0.1:8080 PORT=10086 npm run preview:h5   # http://127.0.0.1:10086

# 微信小程序（必须注入可访问的 HTTPS API 基地址）
TARO_APP_API_BASE=https://api.example.com/api/v1 npm run build:weapp
# 产物 dist/，用微信开发者工具打开本目录 mini-app/（project.config.json 指向 dist/）

npm run typecheck
```

> Taro 4.3.1 的 `taro build --type h5 --watch` 只重编译、不监听端口；H5 验收请用 `build:h5 + preview:h5`。
> 注意小程序与 H5 共用 `dist/`，切换端前先重新构建。

环境变量：

| 变量 | 用途 |
|---|---|
| `TARO_APP_API_BASE` | 小程序 API 基地址（含 `/api/v1`）；H5 留空走 `/api/v1` 代理 |
| `TARO_APP_PROXY` | 仅 H5 devServer 代理目标 |

### 发布前必须在微信后台完成

1. `project.config.json` 的 `appid` 换成真实小程序 appid（当前 `touristappid` 仅用于工具预览）。
2. 后端配置 `NEXMALL_WECHAT_APPID` / `NEXMALL_WECHAT_SECRET`；AppSecret 只放服务端。
3. `api.<域名>` 必须 HTTPS 且已备案，并加入「开发管理 → 服务器域名 → request 合法域名」；商品图域名同样要加白名单。
4. 小程序类目、隐私协议、用户信息收集说明按平台要求提交审核。
5. 真实微信支付需要商户号；当前使用 mock 收银台。手机号绑定走短信验证码，不依赖微信手机号组件。

## P0 已实现

- 静默微信登录建档；邮箱登录/注册作为 H5 与账号找回路径。
- 首页 Banner、限时活动、推荐商品；分类/关键词搜索与分页。
- 商品详情、规格与数量、加购、立即购买、已购会员写评价、分享卡片。
- 购物车增删改数量；登录后游客车自动并入会员车（`/mall/cart/merge`）。
- 结算：按购物车币种自动匹配市场（购物车是单币种容器，混币种加购会被后端拒绝）、报价与税费、券码校验、地址快照、下单幂等。
- 支付：`POST /mall/pay` 创建支付单 → 模拟收银台确认 → 轮询 `/mall/pay/status` 落账。
- 我的订单（`/mall/member/orders`）与订单详情（含地址、退款记录、物流单号与已同步轨迹）；游客可用「订单号 + 下单邮箱」查询订单（无需登录）。
- 账号：忘记密码（发送重置邮件 + 粘贴 token 重置）、邮箱验证令牌、退出登录、在线客服（平台 IM 会话，商品/订单详情可带上下文进入）。
- 退货/退款申请（RMA）：订单详情发起、撤销；商家审核通过后原路退款，可选回补库存。
- 会员卡包、积分兑换、等级进度、地址簿、账号设置（导出数据/注销）。
- 资讯、文章、法务文本；HTML 经 `src/lib/sanitize.ts` 白名单清洗后渲染。
- 语义色变量与移动优先布局，触控区域 ≥44px。

## 验证结果（2026-10-25）

- `tsc --noEmit`：通过。
- `npm run build:weapp`：通过；主包约 160 KB，全量产物 < 1 MB（主包 < 2 MB）。
- `npm run build:h5`：通过（webpack 仅提示 entrypoint 体积建议，不影响运行）。
- H5 + 真实后端（MySQL 实例）的 Playwright 端到端 29 项全绿：
  注册登录 → 首页商品 → 详情加购 → 购物车 → 结算（单币种市场）→ mock 支付 → 会员订单/详情
  → 退货申请 → 商家审核退款 → 订单显示已退款 → 积分兑换 → 领券入卡包 → 等级
  → 新增 CN 地址 → 搜索 → 分类 → 法务/资讯。
- 已用微信开发者工具（测试 AppID `wx471144a456fef5fa`）在模拟器验证主流程；真机、分享卡片、支付回调与合法域名仍需真机/商户号复核。

## 仍需外部条件或后续版本

- 真机预览、分享卡片、request 合法域名、真实微信 JSAPI 支付：需要商户号、APIv3 key、商户私钥/平台证书。
- 订阅消息、内容安全 `msgSecCheck`：需要微信认证与订阅模板。
- 支付宝小程序端适配（当前只构建 weapp/H5）。
- 邮件里的重置/验证链接仍指向 shop-web；小程序支持粘贴邮件 token 完成，若要让链接直达小程序需另配业务域名与跳转页。

## 约定

- 不修改框架区文件；本目录全部为业务代码。
- 金额一律用 minor units + `currencyExpert` 格式化（`src/lib/money.ts`），不写 `*100`。
- 小程序请求域名不要写死在源码里，统一由 `TARO_APP_API_BASE` 注入。
- 法务文本出厂是 `[PLACEHOLDER]`，上线前必须由法务替换。

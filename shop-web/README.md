# NexMall Shop（C 端商城）

- 安装：`npm install`
- 开发：`npm run dev`（http://localhost:5173，`/api` 代理到 http://127.0.0.1:18080）
- 检查：`npm run typecheck`；构建：`npm run build`
- 路由：`/` 编辑式首页（Hero / 品类 / 上新 / 精选 / 限时 / 故事）、`/shop` 商品目录（品类与价格筛选、搜索）、
  `/p/:id` 商品详情、`/cart` 购物袋、`/checkout` 结算与模拟支付、`/deals` 限时活动、
  `/orders/lookup` 订单查询、`/account` 账户、`/articles` 文章列表、`/articles/:slug` 文章详情、`/legal/:type` 法务页
- 环境变量见 `.env.example`（`VITE_API_BASE=/api/v1`）

## 视觉系统（PC 优先）

- 方向：编辑式高端多商户集市（参考 SSENSE / Net-a-Porter 的留白、字阶与图像主导），暖象牙底色 + 墨色正文 + 勃艮第红强调色。
- 字体：`Fraunces`（标题衬线）+ `Instrument Sans`（正文），中文回退到 Noto Serif SC / 系统字体；字体通过 Google Fonts 引入，离线时回退本地字体栈。
- 组件：商品卡不再使用圆角卡片，改为图像主导 + 细线分隔；按钮以直角/描边为主，动效只保留慢速图片缩放与首屏淡入（`prefers-reduced-motion` 下关闭）。
- 结构：顶部工具条（配送/市场/语言）、主站导航 + 品类大菜单、搜索、账户与购物袋；桌面目录页使用左侧吸顶筛选，移动端折叠为 `<details>`。

## 数据来源（商城前台）

- 券码：`POST /api/v1/mall/coupon/check` 校验并取 `discountMinor`，下单时通过 `couponCode` 传给 `POST /api/v1/mall/checkout`；失败 `reason` 映射到 `coupon.reason.*`。
- 结算收货地址：来源二选一——登录后从地址簿（`GET /api/v1/mall/member/addresses`）选卡片并自动填入表单，或直接手填（游客同样可填）；字段组复用 `src/components/address-form.tsx` 的受控 `AddressFields`。
- 地址随 `POST /api/v1/mall/checkout` 的可选 `address` 提交，字段为 `recipientName / phone / country / region1 / region2 / locality / postalCode / street1 / street2 / freeText`；整块留空则不传该字段，后端旧版本忽略它，仍可无地址下单。
- 内容页：`GET /api/v1/mall/banners` 提供首页 Banner，`GET /api/v1/mall/articles` 与 `GET /api/v1/mall/articles/:slug` 提供文章列表与正文。
- 法务页：`GET /api/v1/mall/legal/:type`（privacy/terms/returns/shipping/impressum）按当前市场与语言取文。
- 积分：登录会员结算时前端会带上 `Authorization: Bearer <member token>`，支付成功后按实付金额 1% 发放积分（`POST /api/v1/mall/pay` 返回 `pointsEarned`），余额与明细来自 `GET /api/v1/mall/member/points`。
- 积分兑换：账户页 `POST /api/v1/mall/member/points/redeem` 生成券码，结算时把该券码填入「优惠券」输入框即可抵扣。
- 会员等级：账户页 `GET /api/v1/mall/member/tier` 取 `code / name / discountBp / spendMinor / nextCode / nextAtMinor`，展示在积分卡上方；接口 404 或失败时整块隐藏（等级属增强信息），未登录不请求。
  累计消费按 `currencyExpert=2` 格式化，接口没给币种时用当前市场基准币种（US→USD、EU→EUR、SA→SAR）。升级提示只算 `nextAtMinor - spendMinor`，不画进度条（后端未提供当前档门槛）。
- 等级折扣：`POST /api/v1/mall/checkout` 返回 `tierDiscountMinor`（在券之前扣减，`total = quoteTotal - tierDiscount - couponDiscount`），大于 0 时在结算确认页与支付成功页的摘要里显示「会员折扣」一行。

文章 `bodyHtml` 与法务 `html` 渲染前统一经过 `src/lib/sanitize.ts`（DOMParser + 标签/属性白名单，强制 `a[rel]`、限制 `img[src]`）。
工程未引入测试框架，清洗器内置 3 个断言函数并在开发模式启动时自检，失败只打 `console.error`。

## 多语言与 PWA

### 语言与字典

- 字典在 `src/i18n/`：`zh-CN.ts`、`en-US.ts`、`ar-SA.ts`，key 为扁平点号命名（如 `home.title`）。
  `zh-CN.ts` 是 key 的唯一来源，另外两份用 `Record<MessageKey, string>` 约束，漏 key 会直接编译报错。
- 文案统一走 `t(key, vars?)`；组件里用 `useI18n()` 拿到 `{ locale, dir, setLocale, t }` 并在语言切换时重渲染。
  非 React 代码（请求层、金额/日期格式化）直接调用 `t()`，它读取当前语言。
- 当前语言优先级：URL `?lang=` > `localStorage['mall-locale']` > `navigator.language` 前缀 > `zh-CN`。
  切换时会同步 `<html lang>` 与 `<html dir>`、写回 localStorage；如果地址栏已有 `?lang=`，会一并改写。
  从 `?lang=` 进入时也会落盘一次，站内跳转丢掉查询串后刷新仍保持该语言。
- 新增一种语言：复制 `en-US.ts` → 改值 → 在 `src/i18n/index.ts` 的 `LOCALES`、`DICTIONARIES`、
  `matchLocale()` 前缀里登记，然后到 `src/components/site-header.tsx` 确认下拉能显示。
- 金额/数量用 `src/lib/money.ts` 的 `formatMoney` / `formatNumber`，日期时间用 `src/lib/date.ts` 的
  `formatDateTime`，三者默认都读取当前语言。价格 JSX 统一用 `<Money>`（内部 `<bdi>`）。

### RTL 注意事项

- 只用逻辑方向类：`ms-/me-/ps-/pe-/start-/end-/text-start/text-end`，不要写 `ml-/mr-/pl-/pr-/left-/right-/text-left/text-right`。
- 有方向的图标加 `rtl:rotate-180`（返回箭头、分页箭头）或 `rtl:-scale-x-100`（外链箭头）。
- 价格、订单号、SKU、数量用 `<bdi>` 包裹；`src/index.css` 对 `[dir="rtl"]` 下的 `bdi`、`time`、
  `.tabular-nums` 追加 `unicode-bidi: isolate`。
- 阿语字体栈：`"Noto Sans Arabic", "Segoe UI", system-ui, sans-serif`（`[lang='ar'] body`）。
- 阿语没有大小写，且拉丁式字距会拆开连写：`.eyebrow` 的 `uppercase`/`tracking-*` 在
  `[lang='ar']`/`[dir='rtl']` 下会被 `src/index.css` 末尾的无层规则还原。
- 自测顺序：`?lang=ar-SA` 打开首页 → 商品详情 → 购物袋 → 结算 → 支付成功，检查横向滚动、
  价格/数量方向、面包屑与分页箭头。

### PWA

- `public/manifest.webmanifest`：`start_url "/"`、`display standalone`、品牌色 `#7f2a1d`、192/512 图标。
  图标是脚本生成的占位图：`node scripts/generate-icons.mjs`（纯 Node，无额外依赖），
  品牌色底 + 白色地球线稿，内容在 maskable 安全区内。
- `public/sw.js`：只对同源 `/assets/` 和字体（`request.destination === 'font'` 或 `/fonts/`）做
  cache-first；导航请求 network-first 且 **不缓存 HTML**；离线时返回内联 503 提示页。
  静态缓存名带版本（`nexmall-static-v1`），升级时改版本号即可清理旧缓存。
- 注册在 `src/main.tsx`，仅 `import.meta.env.PROD` 且浏览器支持时注册，失败静默；开发环境不注册，
  避免干扰 Vite HMR。
- 首次部署后用 HTTPS（或 localhost）打开，DevTools → Application 检查 Manifest / Service Worker。

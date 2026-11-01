# e2e · 真库端到端验证

对**真实运行的服务**验证插件与交易全流程(非 mock)。覆盖:登录(平台 + 商户)、工单
(建单 / SLA / 回复 / 状态机 / 重开)、IM(幂等会话 / 消息 / SSE 实时推送 / 未读 / 流票)、
商城(加购 → 结算 → 异步支付 → 收银台确认 → 事件落账 → 重复回调幂等 → 商户退款)、
结算(生成 → 对账平账闸门 → 插件支付数据源)。

## 运行

```bash
# 1. 配置 config/config.yaml 指向本地 MySQL(phpstudy: root / 123456),然后构建
go build -o bin\nexmall-e2e.exe ./cmd/server

# 2. 起服务(避免与日常开发端口冲突,推荐 18099)
set NEXADMIN_SERVER_PORT=18099&& bin\nexmall-e2e.exe start

# 3. 跑断言(需要 Node 22+)
node e2e\e2e.mjs

# 4. 停服务
bin\nexmall-e2e.exe stop
```

可配置环境变量:`E2E_BASE`(默认 http://127.0.0.1:18099)、`E2E_ADMIN_USER/PASS`、
`E2E_SHOP_USER/PASS`。商户账号必须在 `E2E_SHOP_USER` 所属租户下有在售 SKU 与订单
(脚本会自动选库存 > 1 的 SKU)。

## 已知口径

- **商户登录必须带 `X-Tenant-ID`**:租户解析链(域名 > X-Tenant-ID > JWT > 默认租户)
  决定了登录查库的租户范围,平台默认租户下查不到租户用户。
- **对账差异中的历史订单**:接入支付插件**之前**支付的存量订单没有 `plg_payment_order`
  流水,对账会报 `missing_payment`(真实部署切换时需为存量已支付订单补建支付单,
  或在对账口径中对 cutoff 日期前的订单回退 `biz_pay_txn` 兜底)。
- 退出码:0 全绿 / 1 有断言失败 / 2 脚本异常。

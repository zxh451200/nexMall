// nexMall 真库端到端验证:工单 / IM(含 SSE 实时流) / 下单支付退款 / 结算对账。
// 前置:18099 是带 im/ticket/payment 插件的新构建;admin 与 demo@example.com 密码均为 admin123。
const BASE = 'http://127.0.0.1:18099/api/v1'
const RUN = Date.now()
let token = ''
let shopToken = ''
let passed = 0
let failed = 0

function ok(name, cond, detail) {
  if (cond) {
    passed++
    console.log(`  PASS ${name}`)
  } else {
    failed++
    console.log(`  FAIL ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 500) : ''}`)
  }
}

async function req(method, path, body, opts = {}) {
  const headers = { 'Content-Type': 'application/json' }
  const t = opts.shop ? shopToken : token
  if (!opts.anon && t) headers.Authorization = `Bearer ${t}`
  if (opts.tenant) headers['X-Tenant-ID'] = opts.tenant
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  return { status: res.status, json }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function main() {
  // ---- 登录 ----
  console.log('== 登录')
  const login = await req('POST', '/auth/login', { username: 'admin', password: 'admin123' }, { anon: true })
  ok('平台 admin 登录', login.status === 200 && login.json.data?.accessToken, login.json)
  token = login.json.data.accessToken

  // ---- 工单全流程 ----
  console.log('== 工单')
  const tk = await req('POST', '/plugins/ticket/visitor/tickets', {
    title: 'E2E 售后工单', content: '商品破损,请处理', priority: 'high',
    bizType: 'trade_group', bizNo: `E2E-G-${RUN}`,
    reporterType: 'reporter', reporterId: 'e2e-visitor', reporterName: 'E2E Tester',
  }, { anon: true })
  ok('访客建单', tk.status === 200 && tk.json.data?.ticketNo?.startsWith('TK'), tk.json)
  const ticketNo = tk.json.data?.ticketNo

  const tkDue = new Date(tk.json.data?.dueAt) - new Date(tk.json.data?.createdAt)
  ok('SLA due_at 按优先级(high≈8h)', tkDue > 7 * 3600e3 && tkDue <= 8 * 3600e3 + 5000, tkDue)

  const r1 = await req('POST', `/plugins/ticket/visitor/tickets/${ticketNo}/replies`, { content: '还有照片' }, { anon: true })
  ok('报告人补充回复(seq=2,保持 open)', r1.status === 200 && r1.json.data?.reply?.seq === 2 && r1.json.data?.ticket?.status === 'open', r1.json)

  const a1 = await req('POST', `/plugins/ticket/tickets/${ticketNo}/replies`, { content: '已收到,马上补发' })
  ok('坐席回复 → processing', a1.status === 200 && a1.json.data?.ticket?.status === 'processing', a1.json.data?.ticket)
  ok('默认认领 + firstReplyAt',
    Number(a1.json.data?.ticket?.assigneeId) !== 0 && !!a1.json.data?.ticket?.firstReplyAt,
    { assigneeId: a1.json.data?.ticket?.assigneeId, firstReplyAt: a1.json.data?.ticket?.firstReplyAt })
  ok('坐席回复重置 due_at 并清 overdue', a1.json.data?.ticket?.dueAt && !a1.json.data?.ticket?.overdue, a1.json.data?.ticket)

  const st1 = await req('POST', `/plugins/ticket/tickets/${ticketNo}/status`, { status: 'resolved' })
  ok('标记解决', st1.status === 200 && st1.json.data?.status === 'resolved', st1.json)

  const r2 = await req('POST', `/plugins/ticket/visitor/tickets/${ticketNo}/replies`, { content: '还有问题' }, { anon: true })
  ok('报告人在 resolved 后回复自动重开', r2.status === 200 && r2.json.data?.ticket?.status === 'processing', r2.json)

  const st2 = await req('POST', `/plugins/ticket/tickets/${ticketNo}/status`, { status: 'closed' })
  ok('关闭工单', st2.status === 200 && st2.json.data?.status === 'closed', st2.json)
  const r3 = await req('POST', `/plugins/ticket/visitor/tickets/${ticketNo}/replies`, { content: 'closed 后再回' }, { anon: true })
  ok('closed 后报告人回复再次重开', r3.status === 200 && r3.json.data?.ticket?.status === 'processing', r3.json)

  const list = await req('GET', '/plugins/ticket/tickets?keyword=' + ticketNo)
  ok('坐席列表可见', list.status === 200 && list.json.data?.total >= 1, list.json)

  // ---- IM 全流程(含 SSE) ----
  console.log('== IM')
  const visitorToken = `e2e-v-${RUN}`
  const conv = await req('POST', '/plugins/im/visitor/conversations', {
    visitorToken, visitorName: 'E2E 访客', bizType: 'trade_group', bizNo: `E2E-G-${RUN}`,
  }, { anon: true })
  ok('访客开幂等会话', conv.status === 200 && conv.json.data?.convNo?.startsWith('IM'), conv.json)
  const convNo = conv.json.data?.convNo
  const conv2 = await req('POST', '/plugins/im/visitor/conversations', {
    visitorToken, visitorName: 'E2E 访客', bizType: 'trade_group', bizNo: `E2E-G-${RUN}`,
  }, { anon: true })
  ok('同三元组幂等', conv2.json.data?.convNo === convNo, conv2.json)

  const m1 = await req('POST', `/plugins/im/visitor/conversations/${convNo}/messages`,
    { senderId: visitorToken, senderName: 'E2E 访客', content: '你好,订单到哪了?' }, { anon: true })
  ok('访客发消息(seq=1)', m1.status === 200 && m1.json.data?.seq === 1, m1.json)

  // SSE:访客流先连上,坐席回复后应收到推送
  const streamChunks = []
  const ac = new AbortController()
  const streamPromise = fetch(`${BASE}/plugins/im/visitor/stream/${convNo}`, { signal: ac.signal })
    .then(async (res) => {
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        streamChunks.push(dec.decode(value))
      }
    })
    .catch(() => {})
  await sleep(800)
  const a2 = await req('POST', `/plugins/im/visitor/conversations/${convNo}/messages`,
    { senderId: visitorToken, senderName: 'E2E 访客', content: '您好,已在补发途中' }, { anon: true })
  ok('第二条消息(seq=2)', a2.status === 200 && a2.json.data?.seq === 2, a2.json)
  await sleep(1200)
  ac.abort()
  await streamPromise
  ok('SSE 流推送了新消息', streamChunks.join('').includes('已在补发途中'), streamChunks.join('').slice(0, 200))

  const msgs = await req('GET', `/plugins/im/visitor/conversations/${convNo}/messages?since=0`, undefined, { anon: true })
  ok('增量拉取两条消息', msgs.json.data?.messages?.length === 2, msgs.json.data?.messages?.length)

  const convs = await req('GET', '/plugins/im/conversations?keyword=' + convNo)
  ok('坐席列表带未读', convs.status === 200 && convs.json.data?.list?.[0]?.unread >= 1, convs.json.data?.list?.[0])

  // 流票:坐席流必须带 Bearer + 一次性票
  console.log('== IM 流票')
  const st = await req('POST', '/plugins/im/stream-ticket')
  ok('坐席换流票', st.status === 200 && st.json.data?.ticket?.length >= 32, st.json)
  const sseTicket = st.json.data?.ticket
  const noauth = await fetch(`${BASE}/plugins/im/stream/${convNo}?ticket=${sseTicket}`)
  ok('坐席流无 Bearer 401', noauth.status === 401, noauth.status)
  const bad = await fetch(`${BASE}/plugins/im/stream/${convNo}?ticket=bad`, { headers: { Authorization: `Bearer ${token}` } })
  ok('无效流票 401', bad.status === 401, bad.status)
  const ac2 = new AbortController()
  const good = await fetch(`${BASE}/plugins/im/stream/${convNo}?ticket=${sseTicket}`, {
    signal: ac2.signal, headers: { Authorization: `Bearer ${token}` },
  })
  const reader2 = good.body.getReader()
  const first = new TextDecoder().decode((await reader2.read()).value)
  ok('有效流票建流(: connected)', good.status === 200 && first.includes(': connected'), first)
  ac2.abort()
  const reuse = await fetch(`${BASE}/plugins/im/stream/${convNo}?ticket=${sseTicket}`, { headers: { Authorization: `Bearer ${token}` } })
  ok('流票一次性(重放 401)', reuse.status === 401, reuse.status)

  // ---- 商城:下单 → 异步支付 → 商户退款 ----
  console.log('== 商城')
  const shopLogin = await req('POST', '/auth/login', { username: 'demo@example.com', password: 'admin123' },
    { anon: true, tenant: '371797152701091840' })
  ok('商户登录(带 X-Tenant-ID)', shopLogin.status === 200 && shopLogin.json.data?.accessToken, shopLogin.json)
  shopToken = shopLogin.json.data.accessToken

  const anon = `e2e-anon-${RUN}`
  const add = await req('POST', '/mall/cart/items',
    { anonToken: anon, skuId: '371798472778584064', qty: 2 }, { anon: true })
  ok('加购', add.status === 200, add.json)

  const co = await req('POST', '/mall/checkout',
    { anonToken: anon, email: 'e2e@test.local', market: 'US', country: 'US', idemKey: `e2e-co-${RUN}` }, { anon: true })
  ok('结算拆单', co.status === 200 && co.json.data?.groupId, co.json)
  const groupId = co.json.data?.groupId

  const pay = await req('POST', '/mall/pay', { groupId }, { anon: true })
  ok('发起支付 → pending + 收银台地址',
    pay.status === 200 && pay.json.data?.payStatus === 'unpaid' && pay.json.data?.payUrl?.includes('mock/cashier') && pay.json.data?.paymentNo, pay.json)
  const paymentNo = pay.json.data?.paymentNo

  const confirm = await req('POST', '/plugins/payment/mock/cashier/confirm', { paymentNo, outcome: 'success' }, { anon: true })
  ok('模拟收银台支付成功', confirm.status === 200 && confirm.json.data?.status === 'paid', confirm.json)

  await sleep(600)
  const ps = await req('GET', `/mall/pay/status?groupId=${groupId}`, undefined, { anon: true })
  ok('支付状态查询 → paid(payment.succeeded 事件已落账)', ps.status === 200 && ps.json.data?.payStatus === 'paid', ps.json)

  const dup = await req('POST', '/plugins/payment/mock/cashier/confirm', { paymentNo, outcome: 'success' }, { anon: true })
  ok('重复回调幂等(200)', dup.status === 200, dup.json)

  const orders = co.json.data?.orders ?? []
  const oid = orders[0]?.id
  const before = await req('GET', `/orders/${oid}`, undefined, { shop: true })
  const total = before.json.data?.totalMinor
  ok('商户查单可见(租户隔离)', before.status === 200 && total > 0, before.json)

  const rf = await req('POST', `/orders/${oid}/refund`, { amountMinor: 0, reason: 'E2E 全额退款', restock: true }, { shop: true })
  ok('全额退款走支付插件 → succeeded', rf.status === 200 && rf.json.data?.status === 'succeeded' && rf.json.data?.amountMinor === total, rf.json)
  const after = await req('GET', `/orders/${oid}`, undefined, { shop: true })
  ok('订单转 refunded', after.json.data?.status === 'refunded' && after.json.data?.refundedMinor === total, after.json)

  // ---- 结算 + 对账(验证 settlement → payment 插件数据源切换) ----
  console.log('== 结算')
  const gen = await req('POST', '/settlements/generate', { periodStart: '2026-10-01', periodEnd: '2026-10-31' }, { shop: true })
  const settlements = Array.isArray(gen.json.data) ? gen.json.data : (gen.json.data ? [gen.json.data] : [])
  ok('生成结算单', settlements.length >= 1, gen.json)
  const mine = settlements.find((s) => (s.items ?? []).some((it) => String(it.orderId) === String(oid))) ?? settlements[0]
  if (mine?.id) {
    const rec = await req('GET', `/settlements/${mine.id}/reconciliation`, undefined, { shop: true })
    const d = rec.json.data
    // Balanced 是闸门:不平账时端点直接 409,200 即平账;discrepancies 仅人工核对。
    ok('对账平账(200 即通过 Balanced 闸门)', rec.status === 200, rec.json)
    const myMissing = (d?.discrepancies ?? []).some(
      (x) => x.type === 'missing_payment' && String(x.orderId) === String(oid),
    )
    ok('本单支付流水可查(插件数据源)', !myMissing, { orderId: oid, disc: d?.discrepancyCount })
  } else {
    ok('结算单可定位', false, settlements)
  }

  console.log(`\n结果: ${passed} 通过, ${failed} 失败`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((e) => {
  console.error('E2E 脚本异常:', e)
  process.exit(2)
})

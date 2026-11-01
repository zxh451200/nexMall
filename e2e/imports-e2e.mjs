// 导入中心真库端到端验证:模板 → 上传(2 成功 + 1 坏行) → 台账 → 错误报告 → 商品落库。
// 前置:18099 是带 imports 插件 + catalog products 来源的新构建;demo@example.com 密码 admin123。
const BASE = (process.env.E2E_BASE || 'http://127.0.0.1:18099') + '/api/v1'
const RUN = Date.now()
const TENANT = '371797152701091840'
let token = ''
let passed = 0
let failed = 0

function ok(name, cond, detail) {
  if (cond) {
    passed++
    console.log(`  PASS ${name}`)
  } else {
    failed++
    console.log(`  FAIL ${name}${detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 400) : ''}`)
  }
}

async function req(method, path, body, extraHeaders = {}) {
  const headers = { 'Content-Type': 'application/json', 'X-Tenant-ID': TENANT, ...extraHeaders }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  return { status: res.status, json }
}

async function main() {
  console.log('== 登录')
  const login = await req('POST', '/auth/login', { username: 'demo@example.com', password: 'admin123' })
  ok('商户登录', login.status === 200 && login.json.data?.accessToken, login.json)
  token = login.json.data.accessToken

  console.log('== 来源与模板')
  const sources = await req('GET', '/plugins/imports/sources')
  ok('来源清单含 products', (sources.json.data ?? []).some((s) => s.name === 'products'), sources.json.data)
  const products = (sources.json.data ?? []).find((s) => s.name === 'products')
  ok('products 有 5 列说明', products?.columns?.length === 5, products?.columns)

  const tpl = await fetch(`${BASE}/plugins/imports/template?source=products`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': TENANT },
  })
  const tplBuf = new Uint8Array(await tpl.arrayBuffer())
  // TextDecoder('utf-8') 默认剥 BOM,所以断言看原始字节(EF BB BF)。
  const tplText = new TextDecoder('utf-8').decode(tplBuf)
  const hasBOM = tplBuf[0] === 0xEF && tplBuf[1] === 0xBB && tplBuf[2] === 0xBF
  ok('模板 CSV(BOM + 表头 + 示例)', tpl.status === 200 && hasBOM && tplText.includes('商品标题') && tplText.includes('云南小粒咖啡'), tpl.status)

  console.log('== 上传导入')
  // 3 行:2 行有效(带 sku_code,第二次可复跑验证幂等)+ 1 行缺必填标题
  const csv = [
    '商品标题,价格(元),币种,库存,SKU编码(重复则更新)',
    `E2E 导入商品甲,19.90,CNY,50,E2E-SKU-${RUN}-A`,
    `E2E 导入商品乙,39.90,CNY,30,E2E-SKU-${RUN}-B`,
    `,9.90,CNY,10,E2E-SKU-${RUN}-C`,
  ].join('\r\n')
  const form = new FormData()
  form.append('source', 'products')
  form.append('file', new File([csv], `e2e-${RUN}.csv`, { type: 'text/csv' }))
  const run = await fetch(`${BASE}/plugins/imports`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': TENANT },
    body: form,
  })
  const runJson = await run.json()
  ok('导入执行:2 成功 1 失败', run.status === 200 && runJson.data?.okRows === 2 && runJson.data?.failRows === 1 && runJson.data?.status === 'done', runJson.data)
  const jobId = runJson.data?.id

  console.log('== 台账与错误报告')
  const detail = await req('GET', `/plugins/imports/${jobId}`)
  ok('台账详情含错误明细(缺标题)', detail.json.data?.errors?.[0]?.row === 3 && detail.json.data?.errors?.[0]?.key === 'title', detail.json.data?.errors)

  const errs = await fetch(`${BASE}/plugins/imports/${jobId}/errors.csv`, {
    headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': TENANT },
  })
  const errsText = await errs.text()
  ok('错误报告 CSV(行号/原因)', errs.status === 200 && errsText.includes('3') && errsText.includes('必填'), errsText.slice(0, 120))

  const jobs = await req('GET', '/plugins/imports?source=products')
  ok('台账列表含本次', (jobs.json.data?.list ?? []).some((j) => j.id === jobId), jobs.json.data?.total)

  console.log('== 商品落库(业务断言)')
  const list = await req('GET', '/products?keyword=E2E 导入商品甲')
  const hit = (list.json.data?.list ?? []).find((p) => p.title === 'E2E 导入商品甲')
  ok('商品 A 已落库(价格 19.90 元 = 1990 minor)', !!hit && hit.baseAmount === 1990, list.json.data?.list)
  ok('商品 A 状态 active', hit?.status === 'active', hit)

  console.log(`\n结果: ${passed} 通过, ${failed} 失败`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((e) => {
  console.error('E2E 脚本异常:', e)
  process.exit(2)
})

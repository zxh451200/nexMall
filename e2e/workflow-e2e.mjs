// 工作流真库端到端验证:定义 → 发起(幂等) → 或签 → 会签 → 加签 → 回退 → 完成 → 撤回。
// 前置:18099 是带 workflow 插件的新构建;admin 密码 admin123。
const BASE = (process.env.E2E_BASE || 'http://127.0.0.1:18099') + '/api/v1'
const RUN = Date.now()
const ADMIN_ID = '1800000000000000001'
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

async function req(method, path, body) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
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
  console.log('== 登录')
  const login = await req('POST', '/auth/login', { username: 'admin', password: 'admin123' })
  ok('admin 登录', login.status === 200 && login.json.data?.accessToken, login.json)
  token = login.json.data.accessToken

  console.log('== 定义')
  const flowKey = `e2e_flow_${RUN}`
  const saved = await req('POST', '/plugins/workflow/defs', {
    key: flowKey, name: 'E2E 审批流', status: 'published',
    definition: {
      key: flowKey, name: 'E2E 审批流', start: 'start',
      nodes: [
        { key: 'start', name: '开始', kind: 'start' },
        { key: 'n1', name: '一级审批', kind: 'approval', approvers: [ADMIN_ID], mode: 'any', escalateTo: 'n2', timeoutMinutes: 1 },
        { key: 'n2', name: '会签', kind: 'approval', approvers: [ADMIN_ID, '2'], mode: 'all' },
        { key: 'end', name: '结束', kind: 'end' },
      ],
      edges: [
        { from: 'start', to: 'n1' },
        { from: 'n1', to: 'n2' },
        { from: 'n2', to: 'end' },
      ],
    },
  })
  ok('创建并发布定义', saved.status === 200 && saved.json.data?.id, saved.json)
  const defId = saved.json.data?.id

  const xml = await fetch(`${BASE}/plugins/workflow/defs/${defId}/xml`, { headers: { Authorization: `Bearer ${token}` } })
  const xmlText = await xml.text()
  ok('BPMN XML 导出', xml.status === 200 && xmlText.includes('<bpmn:process') && xmlText.includes('userTask'), xml.status)

  console.log('== 发起')
  const inst1 = await req('POST', '/plugins/workflow/instances', {
    defId, title: 'E2E 审批一', bizType: 'e2e', businessKey: `E2E-WF-1-${RUN}`, vars: { amount: '100' },
  })
  ok('发起实例 → 停在 n1', inst1.status === 200 && inst1.json.data?.status === 'running' && inst1.json.data?.current?.[0] === 'n1', inst1.json)
  const iid = inst1.json.data?.id

  const inst2 = await req('POST', '/plugins/workflow/instances', {
    defId, title: 'E2E 审批一', bizType: 'e2e', businessKey: `E2E-WF-1-${RUN}`, vars: { amount: '100' },
  })
  ok('同业务键幂等(复用运行中实例)', inst2.json.data?.id === iid, inst2.json.data)

  console.log('== 审批')
  const ap1 = await req('POST', `/plugins/workflow/instances/${iid}/approve`, { comment: '一级通过' })
  ok('或签通过 → 推进到 n2(会签)', ap1.status === 200 && ap1.json.data?.current?.[0] === 'n2', ap1.json)

  const cs = await req('POST', `/plugins/workflow/instances/${iid}/countersign`, { approver: '2', comment: '拉上财务' })
  ok('加签', cs.status === 200, cs.json)

  const ap2 = await req('POST', `/plugins/workflow/instances/${iid}/approve`, { comment: '超管票' })
  ok('会签未齐仍 running(还缺加签人 2)', ap2.status === 200 && ap2.json.data?.status === 'running', ap2.json)

  const rb = await req('POST', `/plugins/workflow/instances/${iid}/rollback`, { toNode: 'n1', comment: '材料不齐' })
  ok('回退到 n1 且清投票', rb.status === 200 && rb.json.data?.current?.[0] === 'n1' && !rb.json.data?.votes?.n1, rb.json)

  const ap3 = await req('POST', `/plugins/workflow/instances/${iid}/approve`, { comment: '重新提交' })
  ok('回退后重新推进到 n2', ap3.status === 200 && ap3.json.data?.current?.[0] === 'n2', ap3.json)

  const ap4 = await req('POST', `/plugins/workflow/instances/${iid}/approve`, { comment: '超管票' })
  ok('会签未齐仍 running(还缺加签人 2)', ap4.status === 200 && ap4.json.data?.status === 'running', ap4.json)

  const wd = await req('POST', `/plugins/workflow/instances/${iid}/withdraw`, { comment: 'E2E 撤回' })
  ok('提交人撤回 → cancelled', wd.status === 200 && wd.json.data?.status === 'cancelled', wd.json)

  // ---- 完整通过流(单审批人定义验证 approved 终态与终态不可再操作) ----
  console.log('== 完整通过')
  const singleKey = `e2e_single_${RUN}`
  const single = await req('POST', '/plugins/workflow/defs', {
    key: singleKey, name: 'E2E 单级审批', status: 'published',
    definition: {
      key: singleKey, name: 'E2E 单级审批', start: 'start',
      nodes: [
        { key: 'start', name: '开始', kind: 'start' },
        { key: 'n1', name: '审批', kind: 'approval', approvers: [ADMIN_ID], mode: 'any' },
        { key: 'end', name: '结束', kind: 'end' },
      ],
      edges: [
        { from: 'start', to: 'n1' },
        { from: 'n1', to: 'end' },
      ],
    },
  })
  const sinst = await req('POST', '/plugins/workflow/instances', {
    defId: single.json.data?.id, title: 'E2E 单级', bizType: 'e2e', businessKey: `E2E-WF-2-${RUN}`,
  })
  ok('发起单级实例', sinst.status === 200 && sinst.json.data?.status === 'running', sinst.json)
  const sa = await req('POST', `/plugins/workflow/instances/${sinst.json.data?.id}/approve`, { comment: '通过' })
  ok('审批通过 → approved', sa.status === 200 && sa.json.data?.status === 'approved', sa.json)

  const sr = await req('POST', `/plugins/workflow/instances/${sinst.json.data?.id}/reject`, { comment: '事后驳回' })
  ok('已结束实例不可再操作(400/409)', sr.status === 400 || sr.status === 409, sr.status)

  // ---- 待办口径:撤回的实例不该在待办;其审批记录应在"我已办" ----
  console.log('== 待办')
  await sleep(300)
  const todo = await req('GET', '/plugins/workflow/instances?todo=1&keyword=E2E')
  ok('撤回实例不在待办', !(todo.json.data?.list ?? []).some((x) => x.id === iid), todo.json.data?.list?.map((x) => x.status))
  const doneList = await req('GET', '/plugins/workflow/instances?done=1&keyword=E2E')
  ok('我已办含撤回实例(有审批记录)', (doneList.json.data?.list ?? []).some((x) => x.id === iid), doneList.json.data?.list?.length)

  console.log(`\n结果: ${passed} 通过, ${failed} 失败`)
  process.exit(failed > 0 ? 1 : 0)
}

main().catch((e) => {
  console.error('E2E 脚本异常:', e)
  process.exit(2)
})

import { defineMock, genId, mockError } from '@/framework/request/mock'
import type {
  CommissionRule,
  Reconciliation,
  ReconciliationLine,
  SettlementDetail,
  SettlementItem,
} from './api'

let rules: CommissionRule[] = [
  { id: '1890000000000004001', categoryId: 'cat-electronics', rateBp: 500, fixedMinor: 0, currency: 'USD', status: 'active' },
  { id: '1890000000000004002', categoryId: 'cat-apparel', rateBp: 1200, fixedMinor: 0, currency: 'USD', status: 'active' },
  { id: '1890000000000004003', categoryId: 'cat-grocery', rateBp: 800, fixedMinor: 50, currency: 'USD', status: 'active' },
  { id: '1890000000000004004', categoryId: 'cat-books', rateBp: 1000, fixedMinor: 0, currency: 'USD', status: 'disabled' },
]

const janItems: SettlementItem[] = [
  { orderNo: 'NEX2501001', grossMinor: 520000, commissionMinor: 52000, refundedMinor: 0, netMinor: 468000 },
  { orderNo: 'NEX2501002', grossMinor: 380000, commissionMinor: 38000, refundedMinor: 12000, netMinor: 330000 },
  { orderNo: 'NEX2501003', grossMinor: 240000, commissionMinor: 24000, refundedMinor: 20000, netMinor: 196000 },
  { orderNo: 'NEX2501004', grossMinor: 140000, commissionMinor: 14000, refundedMinor: 0, netMinor: 126000 },
]

const febItems: SettlementItem[] = [
  { orderNo: 'NEX2502001', grossMinor: 460000, commissionMinor: 46000, refundedMinor: 0, netMinor: 414000 },
  { orderNo: 'NEX2502002', grossMinor: 320000, commissionMinor: 32000, refundedMinor: 0, netMinor: 288000 },
  { orderNo: 'NEX2502003', grossMinor: 200000, commissionMinor: 20000, refundedMinor: 0, netMinor: 180000 },
]

const marItems: SettlementItem[] = [
  { orderNo: 'NEX2503001', grossMinor: 640000, commissionMinor: 64000, refundedMinor: 25000, netMinor: 551000 },
  { orderNo: 'NEX2503002', grossMinor: 560000, commissionMinor: 56000, refundedMinor: 0, netMinor: 504000 },
  { orderNo: 'NEX2503003', grossMinor: 340000, commissionMinor: 34000, refundedMinor: 0, netMinor: 306000 },
]

let settlements: SettlementDetail[] = [
  {
    id: '1890000000000005001',
    periodStart: '2025-01-01',
    periodEnd: '2025-01-31',
    grossMinor: 1280000,
    commissionMinor: 128000,
    refundMinor: 32000,
    netMinor: 1120000,
    orderCount: 42,
    currency: 'USD',
    currencyExpert: 2,
    status: 'paid',
    items: janItems,
  },
  {
    id: '1890000000000005002',
    periodStart: '2025-02-01',
    periodEnd: '2025-02-28',
    grossMinor: 980000,
    commissionMinor: 98000,
    refundMinor: 0,
    netMinor: 882000,
    orderCount: 31,
    currency: 'USD',
    currencyExpert: 2,
    status: 'confirmed',
    items: febItems,
  },
  {
    id: '1890000000000005003',
    periodStart: '2025-03-01',
    periodEnd: '2025-03-31',
    grossMinor: 1540000,
    commissionMinor: 154000,
    refundMinor: 25000,
    netMinor: 1361000,
    orderCount: 48,
    currency: 'USD',
    currencyExpert: 2,
    status: 'draft',
    items: marItems,
  },
]

interface RuleBody {
  categoryId?: string
  rateBp?: number
  fixedMinor?: number
  currency?: string
  status?: string
}

const ruleFind = (id: string) => rules.find((r) => r.id === id) ?? mockError(404, 'Not found')

function toRule(body: RuleBody, base?: CommissionRule): CommissionRule {
  const categoryId = String(body.categoryId ?? '').trim()
  if (!categoryId) mockError(400, 'categoryId required')
  const rateBp = Math.trunc(Number(body.rateBp ?? 0))
  if (!Number.isFinite(rateBp) || rateBp < 0 || rateBp > 10000) mockError(400, 'rateBp out of range')
  const fixedMinor = Math.trunc(Number(body.fixedMinor ?? 0))
  if (!Number.isFinite(fixedMinor) || fixedMinor < 0) mockError(400, 'fixedMinor invalid')
  const currency = String(body.currency ?? 'USD').trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) mockError(400, 'currency invalid')
  return {
    id: base?.id ?? genId(),
    categoryId,
    rateBp,
    fixedMinor,
    currency,
    status: body.status === 'disabled' ? 'disabled' : 'active',
  }
}

function toSummary(row: SettlementDetail): SettlementDetail {
  return {
    id: row.id,
    periodStart: row.periodStart,
    periodEnd: row.periodEnd,
    grossMinor: row.grossMinor,
    commissionMinor: row.commissionMinor,
    refundMinor: row.refundMinor,
    netMinor: row.netMinor,
    orderCount: row.orderCount,
    currency: row.currency,
    currencyExpert: row.currencyExpert,
    status: row.status,
  }
}

/**
 * 按明细行汇总对账数据，并校验与结算单金额一致。
 * 与后端一致：明细合计与结算单金额不一致时返回 409（详情弹窗据此展示错误条）。
 */
function reconciliationOf(row: SettlementDetail): Reconciliation {
  const lines: ReconciliationLine[] = (row.items ?? []).map((item, index) => ({
    // 结算明细只带订单号，mock 里派生一个稳定的 19 位订单 ID
    orderId: `${row.id.slice(0, 15)}${String(index + 1).padStart(4, '0')}`,
    orderNo: item.orderNo,
    grossMinor: item.grossMinor,
    commissionMinor: item.commissionMinor,
    refundedMinor: item.refundedMinor,
    netMinor: item.netMinor,
  }))
  const sum = (pick: (line: ReconciliationLine) => number) => lines.reduce((acc, line) => acc + pick(line), 0)
  const grossMinor = sum((l) => l.grossMinor)
  const commissionMinor = sum((l) => l.commissionMinor)
  const refundMinor = sum((l) => l.refundedMinor)
  const netMinor = sum((l) => l.netMinor)
  if (
    grossMinor !== row.grossMinor ||
    commissionMinor !== row.commissionMinor ||
    refundMinor !== row.refundMinor ||
    netMinor !== row.netMinor
  ) {
    mockError(409, '对账不平：明细合计与结算单金额不一致')
  }
  return {
    settlementId: row.id,
    currency: row.currency,
    currencyExpert: row.currencyExpert,
    lines,
    grossMinor,
    commissionMinor,
    refundMinor,
    netMinor,
    // mock 的明细只是抽样，单数沿用结算单，保持前后一致
    orderCount: row.orderCount,
    generatedAt: new Date().toISOString(),
  }
}

const reconciliationCsv = (data: Reconciliation) => {
  const header = 'orderId,orderNo,grossMinor,commissionMinor,refundedMinor,netMinor'
  const lines = data.lines.map((line) =>
    [line.orderId, line.orderNo, line.grossMinor, line.commissionMinor, line.refundedMinor, line.netMinor].join(','),
  )
  // 不带 BOM：前端按文本落盘时统一补 BOM，和真实后端保持一致
  return [header, ...lines].join('\r\n')
}

defineMock([
  {
    method: 'GET',
    url: '/commission-rules',
    handler: () => rules.map((r) => ({ ...r })),
  },
  {
    method: 'POST',
    url: '/commission-rules',
    handler: ({ body }) => {
      const row = toRule((body ?? {}) as RuleBody)
      rules = [row, ...rules]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/commission-rules/:id',
    handler: ({ params, body }) => {
      const cur = ruleFind(params.id)
      const row = toRule((body ?? {}) as RuleBody, cur)
      rules = rules.map((r) => (r.id === cur.id ? row : r))
      return row
    },
  },
  {
    method: 'GET',
    url: '/settlements',
    handler: ({ query }) => {
      const status = String(query.status ?? '').trim()
      let rows = settlements.slice()
      if (status) rows = rows.filter((s) => s.status === status)
      rows.sort((a, b) => b.periodStart.localeCompare(a.periodStart))
      const page = Number(query.page ?? 1)
      const pageSize = Number(query.pageSize ?? 10)
      return {
        list: rows.slice((page - 1) * pageSize, page * pageSize).map(toSummary),
        total: rows.length,
        page,
        pageSize,
      }
    },
  },
  {
    method: 'POST',
    url: '/settlements/generate',
    handler: ({ body }) => {
      const periodStart = String(body?.periodStart ?? '').trim()
      const periodEnd = String(body?.periodEnd ?? '').trim()
      if (!/^\d{4}-\d{2}-\d{2}$/.test(periodStart) || !/^\d{4}-\d{2}-\d{2}$/.test(periodEnd)) {
        mockError(400, 'period required')
      }
      if (periodEnd <= periodStart) mockError(400, 'invalid period')
      const existing = settlements.find((s) => s.periodStart === periodStart && s.periodEnd === periodEnd)
      if (existing) return existing
      const seed = Number(periodStart.replace(/-/g, '')) % 97
      const grossMinor = 300000 + seed * 10000
      const commissionMinor = Math.round(grossMinor * 0.1)
      const refundMinor = seed % 3 === 0 ? 15000 : 0
      const netMinor = grossMinor - commissionMinor - refundMinor
      const parts = [0.5, 0.3, 0.2]
      const items: SettlementItem[] = parts.map((ratio, index) => {
        const gross = Math.round(grossMinor * ratio)
        const commission = Math.round(commissionMinor * ratio)
        return {
          orderNo: `NEX${periodStart.replace(/-/g, '').slice(2)}-${index + 1}`,
          grossMinor: gross,
          commissionMinor: commission,
          refundedMinor: 0,
          netMinor: gross - commission,
        }
      })
      const row: SettlementDetail = {
        id: genId(),
        periodStart,
        periodEnd,
        grossMinor,
        commissionMinor,
        refundMinor,
        netMinor,
        orderCount: 5 + (seed % 30),
        currency: 'USD',
        currencyExpert: 2,
        status: 'draft',
        items,
      }
      settlements = [row, ...settlements]
      return row
    },
  },
  {
    method: 'GET',
    url: '/settlements/:id/reconciliation.csv',
    handler: ({ params }) => {
      const row = settlements.find((s) => s.id === params.id)
      if (!row) mockError(404, 'Not found')
      return reconciliationCsv(reconciliationOf(row))
    },
  },
  {
    method: 'GET',
    url: '/settlements/:id/reconciliation',
    handler: ({ params }) => {
      const row = settlements.find((s) => s.id === params.id)
      if (!row) mockError(404, 'Not found')
      return reconciliationOf(row)
    },
  },
  {
    method: 'GET',
    url: '/settlements/:id',
    handler: ({ params }) => {
      const row = settlements.find((s) => s.id === params.id)
      if (!row) mockError(404, 'Not found')
      return { ...row, items: (row.items ?? []).map((i) => ({ ...i })) }
    },
  },
  {
    method: 'PUT',
    url: '/settlements/:id/status',
    handler: ({ params, body }) => {
      const row = settlements.find((s) => s.id === params.id)
      if (!row) mockError(404, 'Not found')
      const status = String(body?.status ?? '')
      if (status !== 'confirmed' && status !== 'paid') mockError(400, 'invalid status')
      if (status === row.status) return toSummary(row)
      const allowed =
        (row.status === 'draft' && status === 'confirmed') || (row.status === 'confirmed' && status === 'paid')
      if (!allowed) mockError(409, 'invalid transition')
      row.status = status
      return toSummary(row)
    },
  },
])

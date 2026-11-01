import { defineMock, genId, mockError } from '@/framework/request/mock'
import type { Coupon } from './api'

const T = '2025-03-01T10:00:00.000Z'
const now = () => new Date().toISOString()

let coupons: Coupon[] = [
  {
    id: '1890000000000001001',
    code: 'WELCOME10',
    name: '新人立减',
    type: 'fixed',
    value: 1000,
    minSubtotalMinor: 5000,
    startsAt: T,
    endsAt: '2026-12-31T23:59:59.000Z',
    totalQty: 1000,
    usedQty: 128,
    perMember: 1,
    status: 'active',
    createdAt: T,
    updatedAt: T,
  },
  {
    id: '1890000000000001002',
    code: 'SPRING5',
    name: '春季 5% 折扣',
    type: 'percent',
    value: 500,
    minSubtotalMinor: 0,
    startsAt: T,
    endsAt: null,
    totalQty: 0,
    usedQty: 32,
    perMember: 2,
    status: 'active',
    createdAt: T,
    updatedAt: T,
  },
  {
    id: '1890000000000001003',
    code: 'LEGACY20',
    name: '旧活动 20%',
    type: 'percent',
    value: 2000,
    minSubtotalMinor: 10000,
    startsAt: T,
    endsAt: '2025-01-31T23:59:59.000Z',
    totalQty: 500,
    usedQty: 500,
    perMember: 1,
    status: 'disabled',
    createdAt: T,
    updatedAt: T,
  },
]

interface CouponBody {
  code?: string
  name?: string
  type?: string
  value?: number
  minSubtotalMinor?: number
  startsAt?: string | null
  endsAt?: string | null
  totalQty?: number
  perMember?: number
  status?: string
}

const normalizeCode = (code: unknown) => String(code ?? '').toUpperCase().replace(/\s+/g, '')
const find = (id: string) => coupons.find((c) => c.id === id) ?? mockError(404, 'Not found')
const duplicated = (code: string, exceptId?: string) =>
  coupons.some((c) => c.code === code && c.id !== exceptId)

/** 与后端 NormalizeCode / 状态规整保持一致，方便 mock 下直接联调。 */
function toRecord(body: CouponBody, base?: Coupon): Coupon {
  const startsAt =
    typeof body.startsAt === 'string' && body.startsAt.trim()
      ? body.startsAt
      : (base?.startsAt ?? now())
  const endsAt =
    typeof body.endsAt === 'string' && body.endsAt.trim() ? body.endsAt : null
  return {
    id: base?.id ?? genId(),
    code: normalizeCode(body.code),
    name: String(body.name ?? '').trim(),
    type: body.type === 'percent' ? 'percent' : 'fixed',
    value: Math.trunc(Number(body.value ?? 0)),
    minSubtotalMinor: Math.trunc(Number(body.minSubtotalMinor ?? 0)),
    startsAt,
    endsAt,
    totalQty: Math.trunc(Number(body.totalQty ?? 0)),
    usedQty: base?.usedQty ?? 0,
    perMember: Math.trunc(Number(body.perMember ?? 0)),
    status: body.status === 'disabled' ? 'disabled' : 'active',
    createdAt: base?.createdAt ?? now(),
    updatedAt: now(),
  }
}

defineMock([
  {
    method: 'GET',
    url: '/coupons',
    handler: ({ query }) => {
      const keyword = String(query.keyword ?? '').trim().toLowerCase()
      const status = String(query.status ?? '').trim()
      let rows = coupons.slice()
      if (keyword) {
        rows = rows.filter(
          (c) => c.code.toLowerCase().includes(keyword) || c.name.toLowerCase().includes(keyword),
        )
      }
      if (status) rows = rows.filter((c) => c.status === status)
      rows.sort((a, b) => b.id.localeCompare(a.id))
      const page = Number(query.page ?? 1)
      const pageSize = Number(query.pageSize ?? 10)
      return {
        list: rows.slice((page - 1) * pageSize, page * pageSize),
        total: rows.length,
        page,
        pageSize,
      }
    },
  },
  {
    method: 'POST',
    url: '/coupons',
    handler: ({ body }) => {
      const payload = body as CouponBody
      const code = normalizeCode(payload?.code)
      if (!code) mockError(400, 'code required')
      if (duplicated(code)) mockError(409, 'duplicate code')
      const row = toRecord(payload)
      coupons = [row, ...coupons]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/coupons/:id',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      const payload = body as CouponBody
      const code = normalizeCode(payload?.code)
      if (!code) mockError(400, 'code required')
      if (duplicated(code, cur.id)) mockError(409, 'duplicate code')
      const row = toRecord(payload, cur)
      coupons = coupons.map((c) => (c.id === cur.id ? row : c))
      return row
    },
  },
  {
    method: 'DELETE',
    url: '/coupons/:id',
    handler: ({ params }) => {
      find(params.id)
      coupons = coupons.filter((c) => c.id !== params.id)
      return null
    },
  },
])

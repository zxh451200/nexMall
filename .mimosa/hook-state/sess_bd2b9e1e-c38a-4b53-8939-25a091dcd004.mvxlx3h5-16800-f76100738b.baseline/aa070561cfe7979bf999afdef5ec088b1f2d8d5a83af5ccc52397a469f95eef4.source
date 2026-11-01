import { defineMock, genId, mockError } from '@/framework/request/mock'
import type { Shop, ShopForm } from './api'

const T = '2025-03-01T10:00:00.000Z'

const seed = (id: string, name: string, handle: string, status: string, marketCode: string): Shop => ({
  id,
  name,
  handle,
  status,
  ownerTid: `18900000000000000${id.slice(-2)}`,
  marketCode,
  contactEmail: `${handle}@example.com`,
  createdAt: T,
  updatedAt: T,
})

let items: Shop[] = [
  seed('1880000000000000001', 'Nex Apparel', 'nex-apparel', 'active', 'US'),
  seed('1880000000000000002', 'Outdoor Supply', 'outdoor-supply', 'active', 'US'),
  seed('1880000000000000003', 'Home Living', 'home-living', 'suspended', 'CN'),
  seed('1880000000000000004', 'Gadget Lab', 'gadget-lab', 'active', 'EU'),
  seed('1880000000000000005', 'Daily Market', 'daily-market', 'closed', 'US'),
]

const find = (id: string) => items.find((x) => x.id === id) ?? mockError(404, 'Not found')
const order = (a: Shop, b: Shop) => b.id.localeCompare(a.id)

// 固定路径必须先于 /:id 注册
defineMock([
  {
    method: 'GET',
    url: '/shops',
    handler: ({ query }) => {
      let rows = items.slice()
      const kw = String(query.keyword ?? '').trim().toLowerCase()
      // 与后端 List 一致：只搜 name / handle。
      if (kw) rows = rows.filter((x) => x.name.toLowerCase().includes(kw) || x.handle.toLowerCase().includes(kw))
      rows.sort(order)
      const page = Number(query.page ?? 1)
      const pageSize = Number(query.pageSize ?? 10)
      return { list: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize }
    },
  },
  { method: 'GET', url: '/shops/:id', handler: ({ params }) => find(params.id) },
  {
    method: 'POST',
    url: '/shops',
    handler: ({ body }) => {
      const now = new Date().toISOString()
      const f = body as ShopForm
      // 后端 CreateForm 不接收 contactEmail；status / marketCode 为空时取默认值。
      const row: Shop = {
        id: genId(),
        name: f.name.trim(),
        handle: f.handle.trim().toLowerCase(),
        status: f.status || 'active',
        ownerTid: f.ownerTid,
        marketCode: (f.marketCode || 'US').toUpperCase(),
        contactEmail: '',
        createdAt: now,
        updatedAt: now,
      }
      items = [...items, row]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/shops/:id',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      const f = body as ShopForm
      // 后端 Update 只吃 name / status / marketCode / contactEmail，空串不覆盖原值。
      const next: Shop = {
        ...cur,
        name: f.name.trim(),
        status: f.status || cur.status,
        marketCode: f.marketCode || cur.marketCode,
        contactEmail: f.contactEmail || cur.contactEmail,
        updatedAt: new Date().toISOString(),
      }
      items = items.map((x) => (x.id === cur.id ? next : x))
      return next
    },
  },
  {
    method: 'DELETE',
    url: '/shops/:id',
    handler: ({ params }) => {
      items = items.map((x) => (x.id === params.id ? { ...x, status: 'closed' } : x))
      return null
    },
  },
  {
    method: 'DELETE',
    url: '/shops',
    handler: ({ query }) => {
      const ids = String(query.ids ?? '').split(',')
      items = items.map((x) => (ids.includes(x.id) ? { ...x, status: 'closed' } : x))
      return null
    },
  },
])

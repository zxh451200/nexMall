import { defineMock, genId, mockError } from '@/framework/request/mock'
import type { ShipTemplate } from './api'

let templates: ShipTemplate[] = [
  {
    id: '1890000000000002001',
    name: 'Standard US',
    country: 'US',
    baseMinor: 800,
    perKgMinor: 300,
    freeOverMinor: 5000,
    status: 'active',
  },
  {
    id: '1890000000000002002',
    name: 'Europe Ground',
    country: 'DE',
    baseMinor: 1200,
    perKgMinor: 450,
    freeOverMinor: 8000,
    status: 'active',
  },
  {
    id: '1890000000000002003',
    name: 'Legacy Rest of World',
    country: '',
    baseMinor: 2000,
    perKgMinor: 600,
    freeOverMinor: 0,
    status: 'disabled',
  },
]

interface TemplateBody {
  name?: string
  country?: string
  baseMinor?: number
  perKgMinor?: number
  freeOverMinor?: number
  status?: string
}

const find = (id: string) => templates.find((t) => t.id === id) ?? mockError(404, 'Not found')

/** 与后端 ValidateTemplateForm 的规整规则一致：国家码大写、状态只保留 active/disabled。 */
function toRecord(body: TemplateBody, base?: ShipTemplate): ShipTemplate {
  return {
    id: base?.id ?? genId(),
    name: String(body.name ?? '').trim(),
    country: String(body.country ?? '').trim().toUpperCase(),
    baseMinor: Math.max(0, Math.trunc(Number(body.baseMinor ?? 0))),
    perKgMinor: Math.max(0, Math.trunc(Number(body.perKgMinor ?? 0))),
    freeOverMinor: Math.max(0, Math.trunc(Number(body.freeOverMinor ?? 0))),
    status: body.status === 'disabled' ? 'disabled' : 'active',
  }
}

defineMock([
  {
    method: 'GET',
    url: '/ship-templates',
    handler: ({ query }) => {
      const keyword = String(query.keyword ?? '').trim().toLowerCase()
      let rows = templates.slice()
      if (keyword) rows = rows.filter((t) => t.name.toLowerCase().includes(keyword))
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
    url: '/ship-templates',
    handler: ({ body }) => {
      const payload = body as TemplateBody
      if (!String(payload?.name ?? '').trim()) mockError(400, 'name required')
      const row = toRecord(payload)
      templates = [row, ...templates]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/ship-templates/:id',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      const payload = body as TemplateBody
      if (!String(payload?.name ?? '').trim()) mockError(400, 'name required')
      const row = toRecord(payload, cur)
      templates = templates.map((t) => (t.id === cur.id ? row : t))
      return row
    },
  },
  {
    method: 'DELETE',
    url: '/ship-templates/:id',
    handler: ({ params }) => {
      find(params.id)
      templates = templates.filter((t) => t.id !== params.id)
      return null
    },
  },
])

import { defineMock, genId, mockError } from '@/framework/request/mock'
import type { HsCode } from './api'

let codes: HsCode[] = [
  {
    id: '1890000000000003001',
    code: '0101.2100',
    parentCode: '0101',
    descEn: 'Live pure-bred breeding horses',
    dutyDefaultBp: 0,
    restricted: false,
    status: 'active',
  },
  {
    id: '1890000000000003002',
    code: '0201.3000',
    parentCode: '0201',
    descEn: 'Fresh or chilled bovine cuts, boneless',
    dutyDefaultBp: 1250,
    restricted: true,
    status: 'active',
  },
  {
    id: '1890000000000003003',
    code: '0901.1100',
    parentCode: '0901',
    descEn: 'Coffee, not roasted, not decaffeinated',
    dutyDefaultBp: 800,
    restricted: false,
    status: 'active',
  },
  {
    id: '1890000000000003004',
    code: '1006.3000',
    parentCode: '1006',
    descEn: 'Semi-milled or wholly milled rice',
    dutyDefaultBp: 500,
    restricted: true,
    status: 'active',
  },
  {
    id: '1890000000000003005',
    code: '3004.9099',
    parentCode: '3004',
    descEn: 'Medicaments, retail packs, other',
    dutyDefaultBp: 0,
    restricted: true,
    status: 'disabled',
  },
  {
    id: '1890000000000003006',
    code: '6109.1000',
    parentCode: '6109',
    descEn: 'T-shirts, singlets and vests, of cotton',
    dutyDefaultBp: 1200,
    restricted: false,
    status: 'active',
  },
  {
    id: '1890000000000003007',
    code: '8471.3000',
    parentCode: '8471',
    descEn: 'Portable automatic data-processing machines',
    dutyDefaultBp: 0,
    restricted: false,
    status: 'active',
  },
  {
    id: '1890000000000003008',
    code: '8517.1300',
    parentCode: '8517',
    descEn: 'Smartphones and other cellular telephones',
    dutyDefaultBp: 0,
    restricted: false,
    status: 'active',
  },
]

interface HsCodeBody {
  code?: string
  parentCode?: string
  descEn?: string
  dutyDefaultBp?: number
  restricted?: boolean
  status?: string
}

const normalizeCode = (code: unknown) => String(code ?? '').trim()
const find = (id: string) => codes.find((c) => c.id === id) ?? mockError(404, 'Not found')
const duplicated = (code: string, exceptId?: string) =>
  codes.some((c) => c.code === code && c.id !== exceptId)

/** 与后端写入规整保持一致，方便 mock 下直接联调。 */
function toRecord(body: HsCodeBody, base?: HsCode): HsCode {
  const code = normalizeCode(body.code)
  if (!code) mockError(400, 'code required')
  const bp = Math.trunc(Number(body.dutyDefaultBp ?? 0))
  if (!Number.isFinite(bp) || bp < 0 || bp > 10000) mockError(400, 'dutyDefaultBp out of range')
  return {
    id: base?.id ?? genId(),
    code,
    parentCode: normalizeCode(body.parentCode),
    descEn: String(body.descEn ?? '').trim(),
    dutyDefaultBp: bp,
    restricted: !!body.restricted,
    status: body.status === 'disabled' ? 'disabled' : 'active',
  }
}

defineMock([
  {
    method: 'GET',
    url: '/hs-codes',
    handler: ({ query }) => {
      const keyword = String(query.keyword ?? '').trim().toLowerCase()
      let rows = codes.slice()
      if (keyword) {
        rows = rows.filter(
          (c) =>
            c.code.toLowerCase().includes(keyword) ||
            c.parentCode.toLowerCase().includes(keyword) ||
            c.descEn.toLowerCase().includes(keyword),
        )
      }
      rows.sort((a, b) => a.code.localeCompare(b.code))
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
    url: '/hs-codes',
    handler: ({ body }) => {
      const row = toRecord((body ?? {}) as HsCodeBody)
      if (duplicated(row.code)) mockError(409, 'duplicate code')
      codes = [row, ...codes]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/hs-codes/:id',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      const row = toRecord((body ?? {}) as HsCodeBody, cur)
      if (duplicated(row.code, cur.id)) mockError(409, 'duplicate code')
      codes = codes.map((c) => (c.id === cur.id ? row : c))
      return row
    },
  },
])

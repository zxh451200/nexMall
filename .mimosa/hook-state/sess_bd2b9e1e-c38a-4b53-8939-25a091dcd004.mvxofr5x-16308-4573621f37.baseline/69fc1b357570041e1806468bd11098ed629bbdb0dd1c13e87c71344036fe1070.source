import { defineMock, genId, mockError } from '@/framework/request/mock'
import type { Catalog, CatalogForm, CatalogSku, CatalogSkuForm } from './api'

const T = '2025-03-01T10:00:00.000Z'

/** mock 内部保存详情（含 skus）；列表接口按后端行为不返回 skus。 */
type StoredCatalog = Catalog & { skus: CatalogSku[] }

const expertOf = (currency: string) => (currency === 'JPY' ? 0 : 2)

const makeSku = (
  id: string,
  skuCode: string,
  title: string,
  baseAmount: number,
  currency: string,
  weightG: number,
  available: number,
): CatalogSku => ({
  id,
  skuCode,
  title,
  baseAmount,
  currency,
  currencyExpert: expertOf(currency),
  weightG,
  status: 'active',
  available,
})

const seed = (id: string, title: string, status: string, amount: number, skus?: CatalogSku[]): StoredCatalog => ({
  id,
  title,
  status,
  categoryId: '1888000000000000001',
  cover: [],
  baseAmount: skus?.length ? Math.min(...skus.map((s) => s.baseAmount)) : amount,
  currency: skus?.[0]?.currency ?? 'USD',
  description: '',
  createdAt: T,
  updatedAt: T,
  skus: skus ?? [makeSku(`${id}01`, `DEFAULT-${id.slice(-6)}`, title, amount, 'USD', 0, 0)],
})

let items: StoredCatalog[] = [
  seed('1880000000000000001', 'Classic Cotton Tee', 'active', 1999, [
    makeSku('1880000000000000101', 'TEE-S', 'S', 1999, 'USD', 180, 50),
    makeSku('1880000000000000102', 'TEE-M', 'M', 2099, 'USD', 200, 30),
    makeSku('1880000000000000103', 'TEE-L', 'L', 2199, 'USD', 220, 12),
  ]),
  seed('1880000000000000002', 'Trail Running Shoes', 'active', 12900),
  seed('1880000000000000003', 'Ceramic Pour-over Set', 'draft', 4599),
  seed('1880000000000000004', 'USB-C Charging Hub', 'active', 6999),
  seed('1880000000000000005', 'Linen Bed Sheet Set', 'archived', 8999),
]

const find = (id: string) => items.find((x) => x.id === id) ?? mockError(404, 'Not found')
const order = (a: Catalog, b: Catalog) => b.id.localeCompare(a.id)

const listView = (row: StoredCatalog): Catalog => {
  const { skus: _skus, ...rest } = row
  void _skus
  return rest
}

/** 与后端一致：skus 非空时按数组全量表达，商品价格取最低 SKU 价。 */
const buildSkus = (forms: CatalogSkuForm[], fallbackCurrency: string, previous: CatalogSku[]): CatalogSku[] => {
  const currencies = new Set(forms.map((s) => (s.currency || fallbackCurrency).toUpperCase()))
  if (currencies.size > 1) mockError(400, 'All SKUs must use the same currency')
  return forms.map((s) => {
    const prev = s.id ? previous.find((x) => x.id === s.id) : undefined
    return makeSku(
      s.id || genId(),
      s.skuCode,
      s.title,
      s.baseAmount,
      (s.currency || fallbackCurrency).toUpperCase(),
      s.weightG,
      s.qty && s.qty > 0 ? s.qty : (prev?.available ?? 0),
    )
  })
}

// 接口路径是 /products（后端 catalog 模块），固定路径必须先于 /:id 注册。
defineMock([
  {
    method: 'GET',
    url: '/products',
    handler: ({ query }) => {
      let rows = items.slice()
      const kw = String(query.keyword ?? '').trim().toLowerCase()
      // 与后端 List 一致：keyword 只搜 title，status 精确匹配。
      if (kw) rows = rows.filter((x) => x.title.toLowerCase().includes(kw))
      const status = String(query.status ?? '').trim()
      if (status) rows = rows.filter((x) => x.status === status)
      rows.sort(order)
      const page = Number(query.page ?? 1)
      const pageSize = Number(query.pageSize ?? 10)
      return {
        list: rows.slice((page - 1) * pageSize, page * pageSize).map(listView),
        total: rows.length,
        page,
        pageSize,
      }
    },
  },
  { method: 'GET', url: '/products/:id', handler: ({ params }) => find(params.id) },
  {
    method: 'POST',
    url: '/products',
    handler: ({ body }) => {
      const now = new Date().toISOString()
      const f = body as CatalogForm
      const currency = (f.currency || 'USD').toUpperCase()
      // 单规格商品：后端在 skus 为空时按 baseAmount/currency 自动建 DEFAULT SKU。
      const skus = f.skus?.length
        ? buildSkus(f.skus, currency, [])
        : [makeSku(genId(), `DEFAULT-${genId().slice(-6)}`, f.title, f.baseAmount, currency, 0, 0)]
      const row: StoredCatalog = {
        id: genId(),
        title: f.title.trim(),
        status: f.status || 'draft',
        categoryId: f.categoryId ?? '',
        cover: f.cover ?? [],
        baseAmount: Math.min(...skus.map((s) => s.baseAmount)),
        currency: skus[0]?.currency ?? currency,
        description: f.description ?? '',
        createdAt: now,
        updatedAt: now,
        skus,
      }
      items = [...items, row]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/products/:id',
    handler: ({ params, body }) => {
      const cur = find(params.id)
      const f = body as CatalogForm
      const currency = (f.currency || cur.currency).toUpperCase()
      // 后端 ProductForm 是全量覆盖：缺省 status 回到 draft，description 缺省会清空。
      // skus 为空时只同步唯一 SKU 的标题/价格/币种（不动物库存）。
      const skus = f.skus?.length
        ? buildSkus(f.skus, currency, cur.skus)
        : cur.skus.length
          ? [
              {
                ...cur.skus[0],
                title: f.title.trim(),
                baseAmount: f.baseAmount,
                currency,
                currencyExpert: expertOf(currency),
              },
              ...cur.skus.slice(1),
            ]
          : [makeSku(genId(), `DEFAULT-${genId().slice(-6)}`, f.title, f.baseAmount, currency, 0, 0)]
      const next: StoredCatalog = {
        ...cur,
        title: f.title.trim(),
        status: f.status || 'draft',
        categoryId: f.categoryId ?? '',
        cover: f.cover ?? [],
        baseAmount: Math.min(...skus.map((s) => s.baseAmount)),
        currency: skus[0]?.currency ?? currency,
        description: f.description ?? '',
        updatedAt: new Date().toISOString(),
        skus,
      }
      items = items.map((x) => (x.id === cur.id ? next : x))
      return next
    },
  },
  {
    method: 'DELETE',
    url: '/products/:id',
    handler: ({ params }) => {
      // 后端是下架（归档）而非物理删除。
      items = items.map((x) => (x.id === params.id ? { ...x, status: 'archived' } : x))
      return null
    },
  },
  {
    method: 'DELETE',
    url: '/products',
    handler: ({ query }) => {
      const ids = String(query.ids ?? '').split(',')
      items = items.map((x) => (ids.includes(x.id) ? { ...x, status: 'archived' } : x))
      return null
    },
  },
])

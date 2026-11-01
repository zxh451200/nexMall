import { defineMock, genId, mockError } from '@/framework/request/mock'
import type { Article, ArticleLang, Banner, LegalDoc } from './api'

const T = '2025-03-01T10:00:00.000Z'
const now = () => new Date().toISOString()
const bannerImage = (label: string, fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="180"><rect width="480" height="180" rx="12" fill="${fill}"/><text x="240" y="102" font-family="Arial, sans-serif" font-size="28" fill="white" text-anchor="middle">${label}</text></svg>`,
  )}`

/* ---------------------------------- banners -------------------------------- */

let banners: Banner[] = [
  {
    id: '1890000000000006001',
    marketCode: 'GLOBAL',
    title: 'Spring collection 2025',
    image: bannerImage('Spring 2025', 'hsl(210 75% 45%)'),
    link: '/catalog?tag=spring',
    sort: 10,
    status: 'active',
    startAt: '2025-03-01T00:00:00.000Z',
    endAt: '2025-05-31T23:59:59.000Z',
  },
  {
    id: '1890000000000006002',
    marketCode: 'US',
    title: 'Free shipping over $59',
    image: bannerImage('Free shipping', 'hsl(150 55% 38%)'),
    link: '/shipping',
    sort: 20,
    status: 'active',
    startAt: '2025-06-01T00:00:00.000Z',
    endAt: null,
  },
  {
    id: '1890000000000006003',
    marketCode: 'EU',
    title: 'Member day preview',
    image: bannerImage('Member day', 'hsl(280 55% 45%)'),
    link: '/member',
    sort: 30,
    status: 'disabled',
    startAt: '2025-04-01T00:00:00.000Z',
    endAt: '2025-04-15T23:59:59.000Z',
  },
  {
    id: '1890000000000006004',
    marketCode: 'GLOBAL',
    title: 'Holiday campaign 2024',
    image: bannerImage('Holiday 2024', 'hsl(12 70% 45%)'),
    link: '',
    sort: 5,
    status: 'disabled',
    startAt: '2024-12-01T00:00:00.000Z',
    endAt: '2024-12-31T23:59:59.000Z',
  },
]

interface BannerBody {
  marketCode?: string
  title?: string
  image?: string
  link?: string
  sort?: number
  status?: string
  startAt?: string | null
  endAt?: string | null
}

function toBanner(body: BannerBody, base?: Banner): Banner {
  const marketCode = String(body.marketCode ?? '').trim().toUpperCase()
  if (!marketCode) mockError(400, 'marketCode required')
  const title = String(body.title ?? '').trim()
  if (!title) mockError(400, 'title required')
  const image = String(body.image ?? '').trim()
  if (!image) mockError(400, 'image required')
  const sort = Math.trunc(Number(body.sort ?? 0))
  if (!Number.isFinite(sort) || sort < 0) mockError(400, 'sort invalid')
  return {
    id: base?.id ?? genId(),
    marketCode,
    title,
    image,
    link: String(body.link ?? '').trim(),
    sort,
    status: body.status === 'disabled' ? 'disabled' : 'active',
    startAt: typeof body.startAt === 'string' && body.startAt.trim() ? body.startAt : null,
    endAt: typeof body.endAt === 'string' && body.endAt.trim() ? body.endAt : null,
  }
}

/* --------------------------------- articles -------------------------------- */

const springBodyZh =
  '<h2>春季新品上线</h2><p>精选轻薄外套与通勤鞋履，会员下单享额外九折。</p><ul><li>3 月 1 日 10:00 开售</li><li>全球直邮，满 59 美元免运费</li></ul>'
const springBodyEn =
  '<h2>Spring collection is here</h2><p>Lightweight outerwear and everyday shoes, with an extra 10% off for members.</p>'

function lang(langCode: string, title: string, summary: string, bodyHtml: string): ArticleLang {
  return { lang: langCode, title, summary, bodyHtml }
}

let articles: Article[] = [
  {
    id: '1890000000000007001',
    slug: 'spring-collection-2025',
    status: 'published',
    createdAt: T,
    updatedAt: '2025-03-02T09:30:00.000Z',
    langs: [
      lang('zh-CN', '2025 春季新品', '轻薄外套与通勤鞋履，会员额外九折。', springBodyZh),
      lang('en-US', 'Spring collection 2025', 'Lightweight outerwear and everyday shoes for members.', springBodyEn),
    ],
  },
  {
    id: '1890000000000007002',
    slug: 'how-to-track-order',
    status: 'published',
    createdAt: T,
    updatedAt: '2025-02-20T14:10:00.000Z',
    langs: [
      lang('zh-CN', '如何查询订单物流', '登录后在「我的订单」查看承运商与运单号。', '<p>打开「我的订单」，选择对应订单即可查看物流轨迹。</p>'),
      lang('en-US', 'How to track your order', 'Find the carrier and tracking number under My Orders.', '<p>Open My Orders and select an order to see the shipment timeline.</p>'),
    ],
  },
  {
    id: '1890000000000007003',
    slug: 'member-day-preview',
    status: 'draft',
    createdAt: T,
    updatedAt: '2025-03-05T08:00:00.000Z',
    langs: [lang('zh-CN', '会员日预告', '4 月会员日玩法抢先看。', '<p>会员日将于 4 月 1 日开启，敬请期待。</p>')],
  },
]

interface ArticleBody {
  slug?: string
  status?: string
  langs?: Array<Partial<ArticleLang>>
}

const findArticle = (id: string) => articles.find((a) => a.id === id) ?? mockError(404, 'Not found')
const slugTaken = (slug: string, exceptId?: string) =>
  articles.some((a) => a.slug === slug && a.id !== exceptId)

function toArticle(body: ArticleBody, base?: Article): Article {
  const slug = String(body.slug ?? '').trim().toLowerCase()
  if (!slug) mockError(400, 'slug required')
  const langs = (Array.isArray(body.langs) ? body.langs : [])
    .map((entry) => ({
      lang: String(entry?.lang ?? '').trim(),
      title: String(entry?.title ?? '').trim(),
      summary: String(entry?.summary ?? '').trim(),
      bodyHtml: String(entry?.bodyHtml ?? ''),
    }))
    .filter((entry) => entry.lang && entry.title)
  if (langs.length === 0) mockError(400, 'langs required')
  return {
    id: base?.id ?? genId(),
    slug,
    status: body.status === 'published' ? 'published' : 'draft',
    langs,
    createdAt: base?.createdAt ?? now(),
    updatedAt: now(),
  }
}

/* -------------------------------- legal docs ------------------------------- */

let legalDocs: LegalDoc[] = [
  {
    id: '1890000000000008001',
    market: 'GLOBAL',
    type: 'terms',
    lang: 'zh-CN',
    version: '2025-01-01',
    html: '<h2>服务条款</h2><p>使用本平台即表示您同意以下条款。</p>',
    effectiveAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: '1890000000000008002',
    market: 'GLOBAL',
    type: 'terms',
    lang: 'en-US',
    version: '2025-01-01',
    html: '<h2>Terms of service</h2><p>By using this platform you agree to the terms below.</p>',
    effectiveAt: '2025-01-01T00:00:00.000Z',
  },
  {
    id: '1890000000000008003',
    market: 'EU',
    type: 'privacy',
    lang: 'en-US',
    version: '2025-02-15',
    html: '<h2>Privacy policy</h2><p>How we collect and process personal data under GDPR.</p>',
    effectiveAt: '2025-02-15T00:00:00.000Z',
  },
  {
    id: '1890000000000008004',
    market: 'US',
    type: 'refund',
    lang: 'en-US',
    version: '2024-12-01',
    html: '<h2>Refund policy</h2><p>Returns are accepted within 30 days of delivery.</p>',
    effectiveAt: '2024-12-01T00:00:00.000Z',
  },
]

interface LegalBody {
  market?: string
  type?: string
  lang?: string
  version?: string
  html?: string
  effectiveAt?: string | null
}

function toLegal(body: LegalBody): LegalDoc {
  const market = String(body.market ?? '').trim().toUpperCase()
  if (!market) mockError(400, 'market required')
  const type = String(body.type ?? '').trim()
  if (!type) mockError(400, 'type required')
  const lang = String(body.lang ?? '').trim()
  if (!lang) mockError(400, 'lang required')
  const version = String(body.version ?? '').trim()
  if (!version) mockError(400, 'version required')
  const html = String(body.html ?? '').trim()
  if (!html) mockError(400, 'html required')
  return {
    id: genId(),
    market,
    type,
    lang,
    version,
    html: String(body.html ?? ''),
    effectiveAt: typeof body.effectiveAt === 'string' && body.effectiveAt.trim() ? body.effectiveAt : null,
  }
}

defineMock([
  {
    method: 'GET',
    url: '/banners',
    handler: () => [...banners].sort((a, b) => a.sort - b.sort),
  },
  {
    method: 'POST',
    url: '/banners',
    handler: ({ body }) => {
      const row = toBanner((body ?? {}) as BannerBody)
      banners = [row, ...banners]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/banners/:id',
    handler: ({ params, body }) => {
      const cur = banners.find((b) => b.id === params.id) ?? mockError(404, 'Not found')
      const row = toBanner((body ?? {}) as BannerBody, cur)
      banners = banners.map((b) => (b.id === cur.id ? row : b))
      return row
    },
  },
  {
    method: 'DELETE',
    url: '/banners/:id',
    handler: ({ params }) => {
      if (!banners.some((b) => b.id === params.id)) mockError(404, 'Not found')
      banners = banners.filter((b) => b.id !== params.id)
      return null
    },
  },
  {
    method: 'GET',
    url: '/articles',
    handler: ({ query }) => {
      const keyword = String(query.keyword ?? '').trim().toLowerCase()
      let rows = articles.slice()
      if (keyword) {
        rows = rows.filter(
          (a) =>
            a.slug.toLowerCase().includes(keyword) ||
            (a.langs ?? []).some(
              (l) =>
                l.title.toLowerCase().includes(keyword) ||
                l.summary.toLowerCase().includes(keyword),
            ),
        )
      }
      rows.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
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
    method: 'GET',
    url: '/articles/:id',
    handler: ({ params }) => {
      const row = findArticle(params.id)
      return { ...row, langs: (row.langs ?? []).map((l) => ({ ...l })) }
    },
  },
  {
    method: 'POST',
    url: '/articles',
    handler: ({ body }) => {
      const row = toArticle((body ?? {}) as ArticleBody)
      if (slugTaken(row.slug)) mockError(409, 'duplicate slug')
      articles = [row, ...articles]
      return row
    },
  },
  {
    method: 'PUT',
    url: '/articles/:id',
    handler: ({ params, body }) => {
      const cur = findArticle(params.id)
      const row = toArticle((body ?? {}) as ArticleBody, cur)
      if (slugTaken(row.slug, cur.id)) mockError(409, 'duplicate slug')
      articles = articles.map((a) => (a.id === cur.id ? row : a))
      return row
    },
  },
  {
    method: 'DELETE',
    url: '/articles/:id',
    handler: ({ params }) => {
      findArticle(params.id)
      articles = articles.filter((a) => a.id !== params.id)
      return null
    },
  },
  {
    method: 'GET',
    url: '/legal-docs',
    handler: () =>
      [...legalDocs].sort((a, b) => (b.effectiveAt ?? '').localeCompare(a.effectiveAt ?? '')),
  },
  {
    method: 'POST',
    url: '/legal-docs',
    handler: ({ body }) => {
      const row = toLegal((body ?? {}) as LegalBody)
      legalDocs = [row, ...legalDocs]
      return row
    },
  },
  {
    method: 'DELETE',
    url: '/legal-docs/:id',
    handler: ({ params }) => {
      if (!legalDocs.some((d) => d.id === params.id)) mockError(404, 'Not found')
      legalDocs = legalDocs.filter((d) => d.id !== params.id)
      return null
    },
  },
])

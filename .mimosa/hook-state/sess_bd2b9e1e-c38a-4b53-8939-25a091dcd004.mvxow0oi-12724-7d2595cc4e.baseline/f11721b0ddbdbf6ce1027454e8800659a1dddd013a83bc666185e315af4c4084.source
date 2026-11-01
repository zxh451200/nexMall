import { api } from '@/lib/api'
import type {
  ArticleDetail,
  ArticleSummary,
  Banner,
  LegalDocument,
  LegalType,
  Market,
  PageResult,
} from '@/types/mall'

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function num(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function normalizeBanner(raw: Banner): Banner {
  return {
    id: String(raw?.id ?? ''),
    title: text(raw?.title).trim(),
    image: text(raw?.image).trim() || undefined,
    link: text(raw?.link).trim() || undefined,
    sort: num(raw?.sort),
  }
}

/** 首页 Banner；后端未就绪（404/5xx）由调用方决定是否隐藏该区块。 */
export async function fetchBanners(market: Market): Promise<Banner[]> {
  const data = await api.get<{ market?: string; items?: Banner[] }>('/mall/banners', { market })
  const items = Array.isArray(data?.items) ? data.items.map(normalizeBanner) : []
  return items
    .filter((item) => Boolean(item.title || item.image))
    .sort((a, b) => a.sort - b.sort)
}

function normalizeArticle(raw: ArticleSummary): ArticleSummary {
  return {
    id: String(raw?.id ?? ''),
    slug: text(raw?.slug),
    title: text(raw?.title).trim(),
    summary: text(raw?.summary).trim() || undefined,
    publishedAt: text(raw?.publishedAt) || undefined,
  }
}

export async function fetchArticles(input: {
  lang: string
  page: number
  pageSize: number
}): Promise<PageResult<ArticleSummary>> {
  const data = await api.get<PageResult<ArticleSummary>>('/mall/articles', {
    lang: input.lang,
    page: input.page,
    pageSize: input.pageSize,
  })
  return {
    list: Array.isArray(data?.list) ? data.list.map(normalizeArticle) : [],
    total: num(data?.total),
    page: num(data?.page) || input.page,
    pageSize: num(data?.pageSize) || input.pageSize,
  }
}

export async function fetchArticle(slug: string, lang: string): Promise<ArticleDetail> {
  const data = await api.get<ArticleDetail>(
    `/mall/articles/${encodeURIComponent(slug)}`,
    { lang },
  )
  return {
    ...normalizeArticle(data),
    bodyHtml: text(data?.bodyHtml),
    lang: text(data?.lang) || lang,
  }
}

export async function fetchLegal(
  type: LegalType,
  market: Market,
  lang: string,
): Promise<LegalDocument> {
  const data = await api.get<LegalDocument>(
    `/mall/legal/${encodeURIComponent(type)}`,
    { market, lang },
  )
  return {
    type: (text(data?.type) || type) as LegalType,
    market: text(data?.market) || market,
    lang: text(data?.lang) || lang,
    version: text(data?.version).trim() || undefined,
    html: text(data?.html),
    effectiveAt: text(data?.effectiveAt) || undefined,
  }
}

/** 页脚邮件订阅：匿名可提交；重复订阅后端幂等成功。 */
export async function subscribeNewsletter(input: {
  email: string
  market?: string
  locale?: string
}): Promise<{ subscribed: boolean }> {
  return api.post<{ subscribed: boolean }>('/mall/newsletter/subscribe', input)
}

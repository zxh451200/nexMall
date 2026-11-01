import { api } from './request'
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

export async function fetchBanners(market: Market): Promise<Banner[]> {
  const data = await api.get<{ items?: Banner[] }>('/mall/banners', { market })
  const items = Array.isArray(data?.items) ? data.items : []
  return items
    .map((item) => ({
      id: item?.id != null ? String(item.id) : '',
      title: text(item?.title).trim(),
      image: text(item?.image).trim() || undefined,
      link: text(item?.link).trim() || undefined,
      sort: num(item?.sort),
    }))
    .filter((item) => Boolean(item.title || item.image))
    .sort((a, b) => a.sort - b.sort)
}

export async function fetchArticles(input: {
  lang: string
  page: number
  pageSize: number
}): Promise<PageResult<ArticleSummary>> {
  const data = await api.get<PageResult<ArticleSummary>>('/mall/articles', input)
  return {
    list: Array.isArray(data?.list)
      ? data.list.map((item) => ({
          id: item?.id != null ? String(item.id) : '',
          slug: text(item?.slug),
          title: text(item?.title).trim(),
          summary: text(item?.summary).trim() || undefined,
          publishedAt: text(item?.publishedAt) || undefined,
        }))
      : [],
    total: num(data?.total),
    page: num(data?.page) || input.page,
    pageSize: num(data?.pageSize) || input.pageSize,
  }
}

export async function fetchArticle(slug: string, lang: string): Promise<ArticleDetail> {
  const data = await api.get<ArticleDetail>(`/mall/articles/${encodeURIComponent(slug)}`, { lang })
  return {
    id: data?.id != null ? String(data.id) : '',
    slug: text(data?.slug) || slug,
    title: text(data?.title).trim(),
    summary: text(data?.summary).trim() || undefined,
    publishedAt: text(data?.publishedAt) || undefined,
    bodyHtml: text(data?.bodyHtml),
    lang: text(data?.lang) || lang,
  }
}

export async function fetchLegal(type: LegalType, market: Market, lang: string): Promise<LegalDocument> {
  const data = await api.get<LegalDocument>(`/mall/legal/${encodeURIComponent(type)}`, { market, lang })
  return {
    type: (text(data?.type) || type) as LegalType,
    market: text(data?.market) || market,
    lang: text(data?.lang) || lang,
    version: text(data?.version).trim() || undefined,
    html: text(data?.html),
    effectiveAt: text(data?.effectiveAt) || undefined,
  }
}

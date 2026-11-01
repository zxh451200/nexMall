import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, http } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

/* ---------------------------------- Banner --------------------------------- */

export interface Banner {
  id: string
  /** 市场编码，如 GLOBAL / US / EU。 */
  marketCode: string
  title: string
  /** 图片 URL。 */
  image: string
  /** 点击跳转链接，可留空。 */
  link: string
  sort: number
  status: string
  startAt?: string | null
  endAt?: string | null
}

export interface BannerForm {
  marketCode: string
  title: string
  image: string
  link: string
  sort: number
  status: string
  startAt?: string
  endAt?: string
}

/* --------------------------------- Articles -------------------------------- */

export interface ArticleLang {
  lang: string
  title: string
  summary: string
  bodyHtml: string
}

export interface Article {
  id: string
  slug: string
  status: string
  /** 列表接口可能只返回摘要；编辑前用详情接口回填。 */
  langs?: ArticleLang[]
  createdAt?: string
  updatedAt?: string
}

export interface ArticleDetail extends Article {
  langs: ArticleLang[]
}

export interface ArticleForm {
  slug: string
  status: string
  langs: ArticleLang[]
}

export type ArticleQuery = PageQuery

/* -------------------------------- Legal docs ------------------------------- */

export interface LegalDoc {
  id: string
  market: string
  /** terms / privacy / refund 等。 */
  type: string
  lang: string
  version: string
  html: string
  effectiveAt?: string | null
}

export interface LegalDocForm {
  market: string
  type: string
  lang: string
  version: string
  html: string
  effectiveAt?: string
}

const KEY = ['content'] as const

/* ---------------------------------- hooks ---------------------------------- */

export function useBannerList() {
  return useQuery({
    queryKey: [...KEY, 'banners'],
    queryFn: () => api.get<Banner[]>('/banners'),
  })
}

export function useSaveBanner() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: BannerForm }) =>
      id ? api.put<Banner>(`/banners/${id}`, data) : api.post<Banner>('/banners', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'banners'] }),
  })
}

export function useDeleteBanner() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/banners/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'banners'] }),
  })
}

export function useArticleList(query: ArticleQuery) {
  return useQuery({
    queryKey: [...KEY, 'articles', 'list', query],
    queryFn: () => api.get<Page<Article>>('/articles', query),
    placeholderData: keepPreviousData,
  })
}

/** 编辑前拉详情：列表行可能不含多语言正文。 */
export function useArticleDetail(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'articles', 'detail', id],
    queryFn: () => api.get<ArticleDetail>(`/articles/${id}`),
    enabled: !!id,
    refetchOnWindowFocus: false,
  })
}

export function useSaveArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: ArticleForm }) =>
      id ? api.put<Article>(`/articles/${id}`, data) : api.post<Article>('/articles', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'articles'] }),
  })
}

export function useDeleteArticle() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/articles/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'articles'] }),
  })
}

export function useLegalDocList() {
  return useQuery({
    queryKey: [...KEY, 'legal-docs'],
    queryFn: () => api.get<LegalDoc[]>('/legal-docs'),
  })
}

/* -------------------------------- Newsletter ------------------------------- */

export interface NewsletterSubscriber {
  id: string
  email: string
  market: string
  locale: string
  source: string
  createdAt: string
}

export type NewsletterQuery = PageQuery

export function useNewsletterSubscribers(page: number, pageSize: number) {
  return useQuery({
    queryKey: [...KEY, 'newsletter', page, pageSize],
    queryFn: () =>
      api.get<Page<NewsletterSubscriber>>('/newsletter/subscribers', { page, pageSize }),
    placeholderData: keepPreviousData,
  })
}

function filenameFromDisposition(header: unknown, fallback: string) {
  if (typeof header !== 'string') return fallback
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header)
  const raw = match?.[1]?.trim()
  if (!raw) return fallback
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * 下载订阅 CSV。
 *
 * 不能用 `<a href>` 直链：下载接口要求 `Authorization: Bearer`，浏览器直接打开链接不带令牌。
 * 用带令牌的 axios 实例（responseType=blob）取回文件，再 createObjectURL 触发下载；
 * 后端 CSV 自带 UTF-8 BOM，Excel 可直接打开。
 */
export async function downloadNewsletterSubscribersCSV(): Promise<void> {
  const res = await http.get<unknown>('/newsletter/subscribers.csv', {
    responseType: 'blob',
    silent: true,
  })
  const blob =
    res.data instanceof Blob
      ? res.data
      : new Blob(['\uFEFF', String(res.data)], { type: 'text/csv;charset=utf-8' })
  saveBlob(filenameFromDisposition(res.headers?.['content-disposition'], 'newsletter-subscribers.csv'), blob)
}

export function useCreateLegalDoc() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: LegalDocForm) => api.post<LegalDoc>('/legal-docs', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'legal-docs'] }),
  })
}

export function useDeleteLegalDoc() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/legal-docs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'legal-docs'] }),
  })
}

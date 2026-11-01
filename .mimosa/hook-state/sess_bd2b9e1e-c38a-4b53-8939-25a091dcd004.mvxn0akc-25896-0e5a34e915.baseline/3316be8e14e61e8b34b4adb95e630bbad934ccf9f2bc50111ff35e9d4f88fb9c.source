import { api } from './request'
import type { PageResult, Product, ProductDetail, ProductReviewList, PublicFacets, Sku } from '@/types/mall'

const CURRENCY_FALLBACK = 'CNY'
const EXPERT_FALLBACK = 2

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function expert(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : EXPERT_FALLBACK
}

function normalizeProduct(product: Product): Product {
  return {
    ...product,
    baseAmount: num(product.baseAmount),
    currency: product.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(product.currencyExpert),
  }
}

function normalizeSku(sku: Sku): Sku {
  return {
    ...sku,
    baseAmount: num(sku.baseAmount),
    currency: sku.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(sku.currencyExpert),
    available: Boolean(sku.available),
  }
}

export async function fetchProducts(input: {
  page: number
  pageSize: number
  keyword?: string
  categoryId?: string
  sort?: string
}): Promise<PageResult<Product>> {
  const data = await api.get<PageResult<Product>>('/mall/products', {
    page: input.page,
    pageSize: input.pageSize,
    ...(input.keyword ? { keyword: input.keyword } : {}),
    ...(input.categoryId ? { categoryId: input.categoryId } : {}),
    ...(input.sort ? { sort: input.sort } : {}),
  })
  return {
    list: Array.isArray(data?.list) ? data.list.map(normalizeProduct) : [],
    total: num(data?.total),
    page: num(data?.page, input.page),
    pageSize: num(data?.pageSize, input.pageSize),
  }
}

export async function fetchProduct(id: string): Promise<ProductDetail> {
  const data = await api.get<ProductDetail>(`/mall/products/${encodeURIComponent(id)}`)
  return {
    ...normalizeProduct(data),
    skus: Array.isArray(data?.skus) ? data.skus.map(normalizeSku) : [],
  }
}

export async function fetchProductReviews(productId: string): Promise<ProductReviewList> {
  const data = await api.get<ProductReviewList>(
    `/mall/products/${encodeURIComponent(productId)}/reviews`,
  )
  return {
    average: Math.min(5, Math.max(0, num(data?.average))),
    count: Math.max(0, num(data?.count)),
    items: Array.isArray(data?.items)
      ? data.items.map((item) => ({
          id: item?.id != null ? String(item.id) : '',
          rating: Math.min(5, Math.max(0, num(item?.rating))),
          content: typeof item?.content === 'string' ? item.content : '',
          authorName: typeof item?.authorName === 'string' ? item.authorName : '',
          createdAt: typeof item?.createdAt === 'string' ? item.createdAt : '',
        }))
      : [],
  }
}

export async function createProductReview(
  productId: string,
  input: { rating: number; content: string },
): Promise<void> {
  await api.post(`/mall/products/${encodeURIComponent(productId)}/reviews`, input, { auth: true })
}

export async function fetchProductFacets(keyword?: string): Promise<PublicFacets> {
  const data = await api.get<PublicFacets>('/mall/products/facets', keyword ? { keyword } : undefined)
  return {
    total: Number(data?.total) || 0,
    categories: Array.isArray(data?.categories) ? data.categories : [],
    minPriceMinor: Number(data?.minPriceMinor) || 0,
    maxPriceMinor: Number(data?.maxPriceMinor) || 0,
  }
}

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'
import type { UploadedFile } from '@/framework/upload/types'

/** 商品详情里的 SKU（列表接口不返回）。 */
export interface CatalogSku {
  id: string
  skuCode: string
  title: string
  baseAmount: number
  currency: string
  currencyExpert: number
  weightG: number
  status: string
  available: number
}

/** 提交时按数组全量表达规格；id 为空表示新建 SKU。 */
export interface CatalogSkuForm {
  id?: string
  skuCode: string
  title: string
  baseAmount: number
  currency: string
  weightG: number
  /** 已有 SKU 填 0 表示不改库存；新增行不填按 0 处理。 */
  qty?: number
}

export interface Catalog {
  id: string
  title: string
  status: string
  categoryId: string
  cover: UploadedFile[]
  baseAmount: number
  currency: string
  description: string
  /** 仅详情接口返回；单规格商品也可能只有一条默认 SKU。 */
  skus?: CatalogSku[]
  createdAt: string
  updatedAt: string
}

export interface CatalogForm {
  title: string
  status: string
  categoryId: string
  cover: UploadedFile[]
  baseAmount: number
  currency: string
  description: string
  /** 不传（或空数组）时后端按 baseAmount/currency 自动建一个默认 SKU。 */
  skus?: CatalogSkuForm[]
}

/** 列表查询：keyword 与各筛选项（字典 / 引用字段的值）。 */
export type CatalogQuery = PageQuery

const KEY = ['catalog'] as const

export function useCatalogList(query: CatalogQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<Catalog>>('/products', query),
    placeholderData: keepPreviousData,
  })
}

/** 编辑前拉详情：列表行不返回 skus，必须用详情回填规格。 */
export function useCatalogDetail(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'detail', id],
    queryFn: () => api.get<Catalog>(`/products/${id}`),
    enabled: !!id,
    // 编辑中窗口重新聚焦时不要用服务端数据覆盖用户已填的表单。
    refetchOnWindowFocus: false,
  })
}

export function useSaveCatalog() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: CatalogForm }) =>
      id ? api.put<Catalog>(`/products/${id}`, data) : api.post<Catalog>('/products', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteCatalogs() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) =>
      ids.length === 1 ? api.del(`/products/${ids[0]}`) : api.del('/products', { ids: ids.join(',') }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** 全量重建商品搜索索引（仅超管）；返回写入文档数。 */
export function useReindexSearch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<{ indexed: number }>('/admin/search/reindex'),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

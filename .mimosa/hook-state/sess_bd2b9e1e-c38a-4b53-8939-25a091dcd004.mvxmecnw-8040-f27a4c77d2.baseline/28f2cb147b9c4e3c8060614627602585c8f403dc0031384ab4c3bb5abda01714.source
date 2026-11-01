import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export interface Shop {
  id: string
  name: string
  handle: string
  status: string
  ownerTid: string
  marketCode: string
  contactEmail: string
  createdAt: string
  updatedAt: string
}

export interface ShopForm {
  name: string
  handle: string
  status: string
  ownerTid: string
  marketCode: string
  contactEmail: string
}

/** 列表查询：keyword 与各筛选项（字典 / 引用字段的值）。 */
export type ShopQuery = PageQuery

const KEY = ['shop'] as const

export function useShopList(query: ShopQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<Shop>>('/shops', query),
    placeholderData: keepPreviousData,
  })
}

/** 新增走 POST /shops（handle / ownerTid 必填），编辑走 PUT /shops/:id（后端忽略这两个字段）。 */
export function useSaveShop() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: ShopForm }) =>
      id ? api.put<Shop>(`/shops/${id}`, data) : api.post<Shop>('/shops', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useDeleteShops() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) =>
      ids.length === 1 ? api.del(`/shops/${ids[0]}`) : api.del('/shops', { ids: ids.join(',') }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

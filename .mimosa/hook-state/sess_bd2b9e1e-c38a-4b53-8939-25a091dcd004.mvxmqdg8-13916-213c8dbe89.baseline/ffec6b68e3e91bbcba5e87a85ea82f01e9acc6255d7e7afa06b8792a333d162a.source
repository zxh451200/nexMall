import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export interface ShipTemplate {
  id: string
  name: string
  country: string
  /** 金额均为最小货币单位。 */
  baseMinor: number
  perKgMinor: number
  freeOverMinor: number
  status: string
}

export interface ShipTemplateForm {
  name: string
  country: string
  baseMinor: number
  perKgMinor: number
  freeOverMinor: number
  status: string
}

export type ShipTemplateQuery = PageQuery

const KEY = ['fulfillment'] as const

export function useShipTemplateList(query: ShipTemplateQuery) {
  return useQuery({
    queryKey: [...KEY, 'ship-templates', 'list', query],
    queryFn: () => api.get<Page<ShipTemplate>>('/ship-templates', query),
    placeholderData: keepPreviousData,
  })
}

export function useSaveShipTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: ShipTemplateForm }) =>
      id ? api.put<ShipTemplate>(`/ship-templates/${id}`, data) : api.post<ShipTemplate>('/ship-templates', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** 后端只提供单个删除接口：多选删除逐个提交。 */
export function useDeleteShipTemplates() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) => Promise.all(ids.map((id) => api.del(`/ship-templates/${id}`))),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

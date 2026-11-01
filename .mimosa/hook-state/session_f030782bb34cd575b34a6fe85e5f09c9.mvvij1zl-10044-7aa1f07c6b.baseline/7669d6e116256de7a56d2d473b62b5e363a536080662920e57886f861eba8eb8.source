import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

/** HS 编码（海关商品编码）。dutyDefaultBp 为默认税率，单位基点（500 = 5%）。 */
export interface HsCode {
  id: string
  code: string
  parentCode: string
  descEn: string
  dutyDefaultBp: number
  restricted: boolean
  status: string
}

export interface HsCodeForm {
  code: string
  parentCode: string
  descEn: string
  /** 基点：500 = 5%，10000 = 100%。 */
  dutyDefaultBp: number
  restricted: boolean
  status: string
}

export type HsCodeQuery = PageQuery

const KEY = ['customs'] as const

export function useHsCodeList(query: HsCodeQuery) {
  return useQuery({
    queryKey: [...KEY, 'hs-codes', 'list', query],
    queryFn: () => api.get<Page<HsCode>>('/hs-codes', query),
    placeholderData: keepPreviousData,
  })
}

export function useSaveHsCode() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: HsCodeForm }) =>
      id ? api.put<HsCode>(`/hs-codes/${id}`, data) : api.post<HsCode>('/hs-codes', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

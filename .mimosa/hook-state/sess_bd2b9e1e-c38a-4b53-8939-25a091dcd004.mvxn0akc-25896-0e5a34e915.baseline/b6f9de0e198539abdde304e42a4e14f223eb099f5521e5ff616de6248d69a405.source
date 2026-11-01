import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export interface FlashSale {
  id: string
  skuId: string
  productId?: string
  title: string
  priceMinor: number
  currency: string
  currencyExpert: number
  startAt: string
  endAt: string
  quota: number
  soldQty: number
  perOrderLimit: number
  status: string
  remaining: number
}

export interface FlashForm {
  skuId: string
  title: string
  priceMinor: number
  startAt: string
  endAt: string
  quota: number
  perOrderLimit: number
}

export interface Groupbuy {
  id: string
  skuId: string
  productId?: string
  title: string
  priceMinor: number
  currency: string
  currencyExpert: number
  minMembers: number
  perOrderLimit: number
  startAt: string
  endAt: string
  quota: number
  soldQty: number
  status: string
  remaining: number
}

export interface GroupbuyForm {
  skuId: string
  title: string
  priceMinor: number
  minMembers: number
  perOrderLimit: number
  startAt: string
  endAt: string
  quota: number
}

export interface Activity {
  id: string
  joined: number
  target: number
  status: string
  expireAt: string
}

export type MarketingQuery = PageQuery

const FLASH = ['marketing', 'flash'] as const
const GROUPS = ['marketing', 'groupbuy'] as const

export function useFlashList(query: MarketingQuery) {
  return useQuery({
    queryKey: [...FLASH, 'list', query],
    queryFn: () => api.get<Page<FlashSale>>('/flash-sales', query),
    placeholderData: keepPreviousData,
  })
}

export function useSaveFlash() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: FlashForm }) =>
      id ? api.put<FlashSale>(`/flash-sales/${id}`, data) : api.post<FlashSale>('/flash-sales', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: FLASH }),
  })
}

export function useDeleteFlash() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/flash-sales/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: FLASH }),
  })
}

export function useGroupbuyList(query: MarketingQuery) {
  return useQuery({
    queryKey: [...GROUPS, 'list', query],
    queryFn: () => api.get<Page<Groupbuy>>('/groupbuys', query),
    placeholderData: keepPreviousData,
  })
}

export function useSaveGroupbuy() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: GroupbuyForm }) =>
      id ? api.put<Groupbuy>(`/groupbuys/${id}`, data) : api.post<Groupbuy>('/groupbuys', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: GROUPS }),
  })
}

export function useDeleteGroupbuy() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`/groupbuys/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: GROUPS }),
  })
}

export function useActivities(id: string | null) {
  return useQuery({
    queryKey: [...GROUPS, 'activities', id],
    queryFn: () => api.get<Activity[]>(`/groupbuys/${id}/activities`),
    enabled: !!id,
  })
}

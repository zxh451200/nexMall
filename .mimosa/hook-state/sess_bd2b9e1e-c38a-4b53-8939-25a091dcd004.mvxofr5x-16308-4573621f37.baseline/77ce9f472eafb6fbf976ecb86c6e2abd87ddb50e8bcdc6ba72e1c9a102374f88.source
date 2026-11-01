import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

const KEY = ['analytics'] as const

export interface EventSummaryItem {
  day: string
  name: string
  count: number
}

export interface AnalyticsEvent {
  id: string
  name: string
  path: string
  anonId: string
  memberId: string
  productId: string
  skuId: string
  groupId: string
  props: unknown
  createdAt: string
}

export type EventQuery = PageQuery & { name?: string }

export function useEventSummary(days: number) {
  return useQuery({
    queryKey: [...KEY, 'summary', days],
    queryFn: () => api.get<{ days: number; items: EventSummaryItem[] }>('/events/summary', { days }),
    placeholderData: keepPreviousData,
  })
}

export function useEventList(query: EventQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<AnalyticsEvent>>('/events', query),
    placeholderData: keepPreviousData,
  })
}

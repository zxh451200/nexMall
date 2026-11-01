import { useQuery } from '@tanstack/react-query'
import { api } from '@/framework/request/http'

export interface Market {
  id: string
  code: string
  name: string
  baseCurrency: string
  priceDisplay: string
  markupBp: number
  roundingStep: number
  timezone: string
  status: string
  createdAt: string
  updatedAt: string
}

const KEY = ['pricing'] as const

export function useMarketList() {
  return useQuery({
    queryKey: [...KEY, 'list'],
    queryFn: () => api.get<Market[]>('/markets'),
  })
}

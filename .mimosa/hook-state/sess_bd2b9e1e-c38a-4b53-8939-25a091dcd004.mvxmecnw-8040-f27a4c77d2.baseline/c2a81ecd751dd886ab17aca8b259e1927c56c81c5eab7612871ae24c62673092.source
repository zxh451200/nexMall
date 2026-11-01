import { api } from '@/lib/api'
import type { CheckoutAddress, CoverField } from '@/types/mall'

export interface FlashItem {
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
  remaining: number
  cover?: CoverField
}

export interface GroupbuyActivity {
  id: string
  joined: number
  target: number
  status: string
  expireAt: string
}

export interface GroupbuyItem {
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
  activities?: GroupbuyActivity[]
}

export interface JoinResult {
  activityId: string
  groupId: string
  groupNo: string
  totalMinor: number
  currency: string
  currencyExpert: number
  joined: number
  target: number
  status: string
  expireAt: string
}

/** 秒杀列表。传 market 时后端按该市场换算价格（与报价、商品列表同口径）。 */
export async function fetchFlashSales(
  scope?: 'active' | 'upcoming' | 'ended',
  market?: string,
): Promise<{ items: FlashItem[] }> {
  const query: Record<string, unknown> = {}
  if (scope) query.scope = scope
  if (market) query.market = market
  return api.get<{ items: FlashItem[] }>('/mall/flash-sales', Object.keys(query).length ? query : undefined)
}

export async function fetchGroupbuys(skuId?: string): Promise<{ items: GroupbuyItem[] }> {
  return api.get<{ items: GroupbuyItem[] }>('/mall/groupbuys', skuId ? { skuId } : undefined)
}

export async function joinGroupbuy(input: {
  groupbuyId: string
  activityId?: string
  qty: number
  email: string
  address?: CheckoutAddress
}): Promise<JoinResult> {
  return api.post<JoinResult>('/mall/groupbuys/checkout', input)
}

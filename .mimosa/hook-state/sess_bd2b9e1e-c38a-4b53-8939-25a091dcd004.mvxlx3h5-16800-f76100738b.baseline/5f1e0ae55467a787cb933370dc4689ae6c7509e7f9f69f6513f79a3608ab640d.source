import { api } from './request'
import type {
  CouponCheck,
  FlashItem,
  GroupbuyItem,
  JoinResult,
  OrderAddress,
} from '@/types/mall'

export async function fetchFlashSales(): Promise<FlashItem[]> {
  const data = await api.get<{ items?: FlashItem[] }>('/mall/flash-sales')
  return Array.isArray(data?.items) ? data.items : []
}

export async function fetchGroupbuys(skuId?: string): Promise<GroupbuyItem[]> {
  const data = await api.get<{ items?: GroupbuyItem[] }>(
    '/mall/groupbuys',
    skuId ? { skuId } : undefined,
  )
  return Array.isArray(data?.items) ? data.items : []
}

export async function fetchGroupbuyActivity(id: string): Promise<GroupbuyItem> {
  return api.get<GroupbuyItem>(`/mall/groupbuys/activities/${encodeURIComponent(id)}`)
}

/** 公开券码校验：只读，不下单、不消耗次数。 */
export async function checkCoupon(input: {
  code: string
  subtotalMinor: number
}): Promise<CouponCheck> {
  const data = await api.post<CouponCheck>('/mall/coupon/check', input)
  return {
    valid: Boolean(data?.valid),
    discountMinor: Number(data?.discountMinor) || 0,
    reason: typeof data?.reason === 'string' ? data.reason : '',
  }
}

export async function joinGroupbuy(input: {
  groupbuyId: string
  activityId?: string
  qty: number
  email?: string
  address?: OrderAddress
}): Promise<JoinResult> {
  return api.post<JoinResult>('/mall/groupbuys/checkout', input, { auth: true })
}

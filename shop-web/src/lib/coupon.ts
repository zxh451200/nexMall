import { useQuery } from '@tanstack/react-query'

import { fetchAvailableCoupons } from '@/api/mall'
import type { PublicCoupon } from '@/types/mall'

/**
 * 当前小计下减免额最大的一张可用券（后端已按小计封顶，也过滤了门槛/有效期/库存）。
 * 小计为 0 时不发请求；金额口径与结算页一致，传进来的就是市场报价的小计。
 */
export function useBestCoupon(subtotalMinor: number): { best: PublicCoupon | null } {
  const amount = Math.max(0, Math.floor(subtotalMinor))
  const query = useQuery({
    queryKey: ['available-coupons', amount],
    queryFn: () => fetchAvailableCoupons(amount),
    enabled: amount > 0,
    staleTime: 60_000,
  })
  return { best: (query.data ?? [])[0] ?? null }
}

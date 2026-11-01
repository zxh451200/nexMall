import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export type CouponType = 'fixed' | 'percent'

export interface Coupon {
  id: string
  code: string
  name: string
  type: CouponType
  /** fixed 时为最小货币单位的减免额；percent 时为基点（500 = 5%，上限 10000）。 */
  value: number
  minSubtotalMinor: number
  startsAt?: string
  endsAt?: string | null
  totalQty: number
  usedQty: number
  perMember: number
  status: string
  createdAt: string
  updatedAt: string
}

export interface CouponForm {
  code: string
  name: string
  type: CouponType
  /** fixed：最小货币单位；percent：基点。 */
  value: number
  minSubtotalMinor: number
  startsAt?: string
  endsAt?: string
  totalQty: number
  perMember: number
  status: string
}

export type CouponQuery = PageQuery & { status?: string }

const KEY = ['promo'] as const

export function useCouponList(query: CouponQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<Coupon>>('/coupons', query),
    placeholderData: keepPreviousData,
  })
}

export function useSaveCoupon() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: CouponForm }) =>
      id ? api.put<Coupon>(`/coupons/${id}`, data) : api.post<Coupon>('/coupons', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** 后端只提供单个删除接口：多选删除逐个提交。 */
export function useDeleteCoupons() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (ids: string[]) => Promise.all(ids.map((id) => api.del(`/coupons/${id}`))),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

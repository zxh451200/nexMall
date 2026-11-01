import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

/**
 * 对接支付中心插件（/plugins/payment/*）。支付单/渠道/退款/回调都由插件负责，
 * 业务侧不落支付表，所以这里没有通用 CRUD。
 */

export interface PaymentOrder {
  id: string
  paymentNo: string
  bizType: string
  bizNo: string
  subject: string
  amountMinor: number
  refundedMinor: number
  currency: string
  channel: string
  channelTxnId?: string
  status: string
  failReason?: string
  paidAt?: string | null
  expireAt?: string | null
  createdAt: string
}

export interface PaymentChannel {
  id: string
  code: string
  name: string
  enabled: boolean
  sort: number
  hasConfig: boolean
  updatedAt: string
}

export interface PaymentChannelForm {
  code: string
  name: string
  enabled: boolean
  sort: number
  /** 渠道配置键值对（如 app_id / mch_id / 密钥）；留空表示清空。 */
  config: Record<string, string>
}

export interface PaymentRefund {
  id: string
  refundNo: string
  paymentNo: string
  bizType: string
  bizNo: string
  amountMinor: number
  currency: string
  reason?: string
  status: string
  channelRefundId?: string
  succeededAt?: string | null
  operator?: string
  createdAt: string
}

export interface PaymentCallback {
  id: string
  channel: string
  paymentNo: string
  ok: boolean
  result: string
  payload?: string
  createdAt: string
}

export type PaymentOrderQuery = PageQuery & { keyword?: string; status?: string; channel?: string }
export type PaymentCallbackQuery = PageQuery & { keyword?: string; channel?: string }
export type PaymentRefundQuery = PageQuery & { keyword?: string; status?: string }

const KEY = ['payment'] as const
const BASE = '/plugins/payment'

export function usePaymentOrders(query: PaymentOrderQuery) {
  return useQuery({
    queryKey: [...KEY, 'orders', query],
    queryFn: () => api.get<Page<PaymentOrder>>(`${BASE}/orders`, query),
    placeholderData: keepPreviousData,
  })
}

/** 关闭未支付支付单（渠道侧尽力关单，失败也关本地）。 */
export function useClosePaymentOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (paymentNo: string) => api.post<PaymentOrder>(`${BASE}/orders/${paymentNo}/close`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'orders'] }),
  })
}

export function usePaymentChannels() {
  return useQuery({
    queryKey: [...KEY, 'channels'],
    queryFn: () => api.get<PaymentChannel[]>(`${BASE}/channels`),
  })
}

export function usePaymentProviders() {
  return useQuery({
    queryKey: [...KEY, 'providers'],
    queryFn: () => api.get<string[]>(`${BASE}/providers`),
  })
}

export function useSavePaymentChannel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: PaymentChannelForm }) =>
      id ? api.put<PaymentChannel>(`${BASE}/channels/${id}`, data) : api.post<PaymentChannel>(`${BASE}/channels`, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'channels'] }),
  })
}

export function useDeletePaymentChannel() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.del(`${BASE}/channels/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'channels'] }),
  })
}

export function usePaymentRefunds(query: PaymentRefundQuery) {
  return useQuery({
    queryKey: [...KEY, 'refunds', query],
    queryFn: () => api.get<Page<PaymentRefund>>(`${BASE}/refunds`, query),
    placeholderData: keepPreviousData,
  })
}

export function usePaymentCallbacks(query: PaymentCallbackQuery) {
  return useQuery({
    queryKey: [...KEY, 'callbacks', query],
    queryFn: () => api.get<Page<PaymentCallback>>(`${BASE}/callbacks`, query),
    placeholderData: keepPreviousData,
  })
}

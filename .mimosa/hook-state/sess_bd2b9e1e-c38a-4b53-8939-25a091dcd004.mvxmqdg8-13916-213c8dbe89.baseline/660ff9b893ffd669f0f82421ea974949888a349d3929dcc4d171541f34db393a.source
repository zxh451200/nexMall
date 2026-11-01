import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, http, tokenStore, useMock } from '@/framework/request/http'
import type { Page, PageQuery } from '@/framework/request/types'

export interface OrderItem {
  skuId: string
  title: string
  qty: number
  unitMinor: number
  totalMinor: number
}

export interface Refund {
  id: string
  orderId?: string
  amountMinor: number
  reason: string
  status?: string
  /** 本次退款是否回补了库存；后端新增字段，旧数据可能缺省。 */
  restocked?: boolean
  createdAt: string
}

export interface Order {
  id: string
  orderNo: string
  groupId: string
  status: string
  totalMinor: number
  /** 已退金额（minor units）；详情接口返回。 */
  refundedMinor?: number
  refunds?: Refund[]
  currency: string
  currencyExpert: number
  items?: OrderItem[]
  createdAt: string
}

export interface RefundForm {
  /** 0 表示全额退剩余可退额。 */
  amountMinor: number
  reason: string
  /** 幂等键：同一次退款重试必须复用。 */
  idemKey: string
  /** 是否回补库存；缺省 false，后端按未回补处理。 */
  restock?: boolean
}

export interface Shipment {
  id: string
  orderId: string
  carrier: string
  trackingNo: string
  /** created / in_transit / delivered */
  status: string
  shippedAt: string
  deliveredAt?: string | null
  createdAt?: string
}

export interface ShipmentForm {
  carrier: string
  trackingNo: string
}

/** 归一化物流轨迹节点（最新在前由后端排序）。 */
export interface ShipmentEvent {
  id: string
  shipmentId: string
  carrier: string
  trackingNo: string
  status: string
  description: string
  location: string
  occurredAt: string
}

export type ShipmentTargetStatus = 'in_transit' | 'delivered'

export type OrderQuery = PageQuery & { status?: string }

/** 退货申请：requested 待审核，approved 已退款，rejected 驳回，cancelled 会员撤销。 */
export interface ReturnRequest {
  id: string
  orderId: string
  groupId: string
  orderNo: string
  memberId: string
  reason: string
  amountMinor: number
  currency: string
  currencyExpert: number
  status: string
  decisionNote: string
  refundId: string
  decidedAt?: string | null
  createdAt: string
}

export interface ReturnQuery extends PageQuery {
  status?: string
}

export interface DecideReturnInput {
  id: string
  action: 'approve' | 'reject'
  note?: string
  restock?: boolean
}

export function useReturnList(query: ReturnQuery, enabled = true) {
  return useQuery({
    queryKey: [...KEY, 'returns', query],
    queryFn: () => api.get<Page<ReturnRequest>>('/returns', query),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** 审核通过会复用后端退款（可选回补库存）；成功后订单、退款与列表一起刷新。 */
export function useDecideReturn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action, ...body }: DecideReturnInput) =>
      api.post<ReturnRequest>(`/returns/${id}/${action}`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

const KEY = ['trade'] as const

export function useOrderList(query: OrderQuery) {
  return useQuery({
    queryKey: [...KEY, 'list', query],
    queryFn: () => api.get<Page<Order>>('/orders', query),
    placeholderData: keepPreviousData,
  })
}

export function useOrder(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'detail', id],
    queryFn: () => api.get<Order>(`/orders/${id}`),
    enabled: !!id,
  })
}

/** 退款记录列表；详情接口也会带 refunds，这里单独取一份便于退款后刷新。 */
export function useRefundList(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'refunds', id],
    queryFn: () => api.get<Refund[]>(`/orders/${id}/refunds`),
    enabled: !!id,
  })
}

/** 改单：shipped / completed / cancelled；后端会校验状态机，非法流转返回 409。 */
export function useSetOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api.put(`/orders/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** 发起退款；成功后同时刷新详情、退款记录与列表。 */
export function useRefundOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & RefundForm) =>
      api.post<Order>(`/orders/${id}/refund`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** 订单的发货单列表（一单一发货单）。 */
export function useShipmentList(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'shipments', id],
    queryFn: () => api.get<Shipment[]>(`/orders/${id}/shipments`),
    enabled: !!id,
  })
}

/** 对已支付订单发货；成功后刷新详情、发货单与列表（后端会把订单推进为 shipped）。 */
export function useShipOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & ShipmentForm) =>
      api.post<Shipment>(`/orders/${id}/shipment`, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

export function useShipmentTracking(id: string | null) {
  return useQuery({
    queryKey: [...KEY, 'tracking', id],
    queryFn: () => api.get<ShipmentEvent[]>(`/shipments/${id}/tracking`),
    enabled: !!id,
  })
}

/** 同步承运商轨迹；未配置轨迹服务时后端返回 503。 */
export function useTrackShipment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.post<ShipmentEvent[]>(`/shipments/${id}/track`),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...KEY, 'tracking'] }),
  })
}

/** 推进发货单状态：created → in_transit → delivered。 */
export function useUpdateShipmentStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ShipmentTargetStatus }) =>
      api.put<Shipment>(`/shipments/${id}/status`, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  })
}

/** 新标签页被浏览器拦截；调用方据此提示「允许弹出窗口」，而不是丢一个无意义的错误。 */
export class PopupBlockedError extends Error {
  constructor() {
    super('popup blocked')
    this.name = 'PopupBlockedError'
  }
}

const API_BASE = import.meta.env.VITE_API_BASE || '/api/v1'

/**
 * 取面单 HTML。
 *
 * mock 模式没有后端，本地拼一张占位面单（只在 VITE_MOCK=true 时加载，不进生产包）。
 */
async function fetchShipmentLabelHtml(
  id: string,
  info?: Pick<Shipment, 'carrier' | 'trackingNo'>,
): Promise<string> {
  if (useMock) {
    const { mockShipmentLabelHtml } = await import('./trade.mock')
    return mockShipmentLabelHtml(id, info)
  }
  const token = tokenStore.access
  const res = await fetch(`${API_BASE}/shipments/${encodeURIComponent(id)}/label`, {
    headers: {
      Accept: 'text/html',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    credentials: 'omit',
  })
  if (!res.ok) {
    // 后端错误体是 JSON（code/message）：能解析就把 message 原样交给调用方 toast
    const text = await res.text().catch(() => '')
    let message = ''
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? ''
    } catch {
      message = ''
    }
    throw new Error(message || `HTTP ${res.status}`)
  }
  return res.text()
}

/**
 * 在新标签页打开可打印的面单。
 *
 * 不能用普通 `<a href>` / `window.open(url)` 直开：面单接口要求 `Authorization: Bearer`，
 * 浏览器只有对 Cookie 才会自动携带凭证，直链请求不带令牌，后端必然 401。
 * 这里按约定的第 ② 种做法：用 fetch 带令牌取回 HTML 文本，写进 `blob:` URL 后再交给新标签页，
 * 浏览器内置打印就能直接出纸。
 *
 * 注意：`window.open` 必须在任何 `await` 之前同步执行，否则会被弹出窗口拦截器当成
 * 非用户手势而拦下（返回 null）。
 */
export async function downloadShipmentLabel(
  id: string,
  info?: Pick<Shipment, 'carrier' | 'trackingNo'>,
): Promise<void> {
  const win = window.open('', '_blank')
  if (!win) throw new PopupBlockedError()
  try {
    // 新页签不继承 opener，避免同源页面互相操作
    win.opener = null
    const html = await fetchShipmentLabelHtml(id, info)
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
    win.location.replace(url)
    // 页面加载完成后再回收；过早 revoke 会让刚打开的页签变空白。
    // 打印是页面自己的事，已加载的文档不受 URL 失效影响。
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (error) {
    // 取面单失败时不要留一个空白页签
    win.close()
    throw error
  }
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 导出订单 CSV（带 Bearer 令牌取 blob，不能直接用 <a href>）。 */
export async function downloadOrdersCSV(params?: { status?: string }): Promise<void> {
  const res = await http.get<unknown>('/orders/export.csv', {
    params,
    responseType: 'blob',
    silent: true,
  })
  const blob =
    res.data instanceof Blob
      ? res.data
      : new Blob(['﻿', String(res.data)], { type: 'text/csv;charset=utf-8' })
  saveBlob('orders.csv', blob)
}

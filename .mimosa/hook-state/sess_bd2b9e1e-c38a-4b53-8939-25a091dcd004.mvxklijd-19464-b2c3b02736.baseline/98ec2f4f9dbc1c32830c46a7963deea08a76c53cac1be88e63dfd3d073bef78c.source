import { api } from './request'
import type {
  CheckoutGroup,
  MemberShipment,
  OrderLookup,
  Market,
  Order,
  OrderAddress,
  OrderGroup,
  PayResult,
  Quote,
  QuoteLine,
  ReturnRequest,
} from '@/types/mall'

const CURRENCY_FALLBACK = 'CNY'
const EXPERT_FALLBACK = 2

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function expert(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : EXPERT_FALLBACK
}

function normalizeOrder(order: Partial<Order> | null | undefined): Order {
  return {
    id: order?.id != null ? String(order.id) : '',
    orderNo: typeof order?.orderNo === 'string' ? order.orderNo : '',
    groupId: order?.groupId != null ? String(order.groupId) : '',
    couponCode: typeof order?.couponCode === 'string' ? order.couponCode : '',
    status: typeof order?.status === 'string' ? order.status : '',
    totalMinor: num(order?.totalMinor),
    discountMinor: num(order?.discountMinor),
    tierDiscountMinor: num(order?.tierDiscountMinor),
    taxMinor: num(order?.taxMinor),
    refundedMinor: num(order?.refundedMinor),
    currency: order?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(order?.currencyExpert),
    address: order?.address || null,
    items: Array.isArray(order?.items)
      ? order.items.map((item) => ({
          ...item,
          qty: num(item?.qty),
          unitMinor: num(item?.unitMinor),
          totalMinor: num(item?.totalMinor),
          taxMinor: num(item?.taxMinor),
        }))
      : [],
    refunds: Array.isArray(order?.refunds)
      ? order.refunds.map((refund) => ({
          ...refund,
          id: refund?.id != null ? String(refund.id) : '',
          orderId: refund?.orderId != null ? String(refund.orderId) : '',
          amountMinor: num(refund?.amountMinor),
          currency: refund?.currency || CURRENCY_FALLBACK,
          currencyExpert: expert(refund?.currencyExpert),
        }))
      : [],
    createdAt: typeof order?.createdAt === 'string' ? order.createdAt : '',
  }
}

function normalizeGroup(raw: Partial<OrderGroup> | null | undefined): OrderGroup {
  return {
    id: raw?.id != null ? String(raw.id) : '',
    groupNo: typeof raw?.groupNo === 'string' ? raw.groupNo : '',
    status: typeof raw?.status === 'string' ? raw.status : '',
    payStatus: typeof raw?.payStatus === 'string' ? raw.payStatus : '',
    totalMinor: num(raw?.totalMinor),
    discountMinor: num(raw?.discountMinor),
    tierDiscountMinor: num(raw?.tierDiscountMinor),
    taxMinor: num(raw?.taxMinor),
    currency: raw?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(raw?.currencyExpert),
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : '',
    orders: Array.isArray(raw?.orders) ? raw.orders.map(normalizeOrder) : [],
  }
}

export async function fetchQuote(input: {
  market: Market
  country: string
  items: Array<{ skuId: string; qty: number }>
}): Promise<Quote> {
  const data = await api.post<Quote>('/mall/quote', input)
  const lines: QuoteLine[] = Array.isArray(data?.lines)
    ? data.lines.map((line) => ({
        skuId: typeof line?.skuId === 'string' ? line.skuId : '',
        qty: num(line?.qty),
        unitMinor: num(line?.unitMinor),
        lineMinor: num(line?.lineMinor),
        taxMinor: num(line?.taxMinor),
        taxScheme: typeof line?.taxScheme === 'string' ? line.taxScheme : undefined,
      }))
    : []
  return {
    currency: data?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(data?.currencyExpert),
    priceDisplay: typeof data?.priceDisplay === 'string' ? data.priceDisplay : undefined,
    subtotalMinor: num(data?.subtotalMinor),
    taxMinor: num(data?.taxMinor),
    totalMinor: num(data?.totalMinor),
    fxRate: typeof data?.fxRate === 'number' && Number.isFinite(data.fxRate) ? data.fxRate : undefined,
    lines,
  }
}

export async function submitCheckout(input: {
  anonToken: string
  email?: string
  idemKey: string
  market: Market
  country: string
  couponCode?: string
  address?: OrderAddress
}): Promise<CheckoutGroup> {
  const body: Record<string, unknown> = {
    anonToken: input.anonToken,
    idemKey: input.idemKey,
    market: input.market,
    country: input.country,
  }
  if (input.email?.trim()) body.email = input.email.trim()
  if (input.couponCode?.trim()) body.couponCode = input.couponCode.trim()
  if (input.address) body.address = input.address

  const data = await api.post<CheckoutGroup>('/mall/checkout', body, { auth: true })
  return {
    groupId: data?.groupId != null ? String(data.groupId) : '',
    groupNo: typeof data?.groupNo === 'string' ? data.groupNo : '',
    totalMinor: num(data?.totalMinor),
    subtotalMinor: typeof data?.subtotalMinor === 'number' ? data.subtotalMinor : undefined,
    discountMinor: typeof data?.discountMinor === 'number' ? data.discountMinor : undefined,
    tierDiscountMinor: typeof data?.tierDiscountMinor === 'number' ? data.tierDiscountMinor : undefined,
    couponCode: typeof data?.couponCode === 'string' ? data.couponCode : undefined,
    taxMinor: typeof data?.taxMinor === 'number' ? data.taxMinor : undefined,
    currency: data?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(data?.currencyExpert),
    orders: Array.isArray(data?.orders) ? data.orders.map(normalizeOrder) : [],
  }
}

function normalizePayResult(data: Partial<PayResult> | null | undefined): PayResult {
  return {
    groupId: data?.groupId != null ? String(data.groupId) : '',
    status: typeof data?.status === 'string' ? data.status : '',
    payStatus: typeof data?.payStatus === 'string' ? data.payStatus : '',
    paymentNo: typeof data?.paymentNo === 'string' && data.paymentNo ? data.paymentNo : undefined,
    payUrl: typeof data?.payUrl === 'string' && data.payUrl ? data.payUrl : undefined,
    payParams: data?.payParams && typeof data.payParams === 'object' ? Object.fromEntries(Object.entries(data.payParams).filter(([, value]) => typeof value === 'string')) as Record<string, string> : undefined,
    provider: typeof data?.provider === 'string' ? data.provider : '',
    providerTxnId: typeof data?.providerTxnId === 'string' ? data.providerTxnId : '',
    totalMinor: num(data?.totalMinor),
    currency: data?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(data?.currencyExpert),
    pointsEarned: typeof data?.pointsEarned === 'number' ? Math.max(0, Math.floor(data.pointsEarned)) : undefined,
  }
}

export async function payGroup(groupId: string): Promise<PayResult> {
  const data = await api.post<PayResult>('/mall/pay', { groupId }, { auth: true })
  return normalizePayResult(data)
}

export async function fetchPayStatus(groupId: string): Promise<PayResult> {
  const data = await api.get<PayResult>('/mall/pay/status', { groupId })
  return normalizePayResult(data)
}

/**
 * P0 模拟支付：直接以 mock 渠道身份确认收银台。
 * 真实 JSAPI 支付接入后，这里替换为 `Taro.requestPayment`，业务页面不用改。
 */
export async function confirmMockPay(paymentNo: string, outcome: 'success' | 'fail'): Promise<void> {
  await api.post<{ paymentNo: string; status: string }>(
    '/plugins/payment/mock/cashier/confirm',
    { paymentNo, outcome },
  )
}

export async function fetchMemberOrders(page: number, pageSize: number): Promise<{
  list: OrderGroup[]
  total: number
}> {
  const data = await api.get<{ list: OrderGroup[]; total: number }>(
    '/mall/member/orders',
    { page, pageSize },
    { auth: true },
  )
  return {
    list: Array.isArray(data?.list) ? data.list.map(normalizeGroup) : [],
    total: num(data?.total),
  }
}

export async function fetchOrderShipments(groupId: string): Promise<MemberShipment[]> {
  const data = await api.get<MemberShipment[] | null>(
    `/mall/member/orders/${encodeURIComponent(groupId)}/shipments`,
    undefined,
    { auth: true },
  )
  return Array.isArray(data)
    ? data.map((item) => ({
        id: item?.id != null ? String(item.id) : '',
        orderId: item?.orderId != null ? String(item.orderId) : '',
        carrier: typeof item?.carrier === 'string' ? item.carrier : '',
        trackingNo: typeof item?.trackingNo === 'string' ? item.trackingNo : '',
        status: typeof item?.status === 'string' ? item.status : '',
        shippedAt: typeof item?.shippedAt === 'string' ? item.shippedAt : null,
        deliveredAt: typeof item?.deliveredAt === 'string' ? item.deliveredAt : null,
        createdAt: typeof item?.createdAt === 'string' ? item.createdAt : '',
        events: Array.isArray(item?.events)
          ? item.events.map((event) => ({
              id: event?.id != null ? String(event.id) : '',
              status: typeof event?.status === 'string' ? event.status : '',
              description: typeof event?.description === 'string' ? event.description : '',
              location: typeof event?.location === 'string' ? event.location : '',
              occurredAt: typeof event?.occurredAt === 'string' ? event.occurredAt : '',
            }))
          : [],
      }))
    : []
}

export async function lookupOrder(groupNo: string, email: string): Promise<OrderLookup> {
  const data = await api.get<OrderLookup>('/mall/orders/lookup', { groupNo, email })
  return {
    groupNo: typeof data?.groupNo === 'string' ? data.groupNo : '',
    status: typeof data?.status === 'string' ? data.status : '',
    payStatus: typeof data?.payStatus === 'string' ? data.payStatus : '',
    totalMinor: num(data?.totalMinor),
    currency: data?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(data?.currencyExpert),
    createdAt: typeof data?.createdAt === 'string' ? data.createdAt : '',
    orders: Array.isArray(data?.orders)
      ? data.orders.map((order) => ({
          orderNo: typeof order?.orderNo === 'string' ? order.orderNo : '',
          status: typeof order?.status === 'string' ? order.status : '',
          totalMinor: num(order?.totalMinor),
          items: Array.isArray(order?.items)
            ? order.items.map((item) => ({
                title: typeof item?.title === 'string' ? item.title : '',
                qty: num(item?.qty),
                totalMinor: num(item?.totalMinor),
              }))
            : [],
        }))
      : [],
  }
}

export async function fetchMemberOrder(id: string): Promise<OrderGroup> {
  const data = await api.get<OrderGroup>(
    `/mall/member/orders/${encodeURIComponent(id)}`,
    undefined,
    { auth: true },
  )
  return normalizeGroup(data)
}

function normalizeReturn(raw: Partial<ReturnRequest> | null | undefined): ReturnRequest {
  return {
    id: raw?.id != null ? String(raw.id) : '',
    orderId: raw?.orderId != null ? String(raw.orderId) : '',
    groupId: raw?.groupId != null ? String(raw.groupId) : '',
    orderNo: typeof raw?.orderNo === 'string' ? raw.orderNo : '',
    reason: typeof raw?.reason === 'string' ? raw.reason : '',
    amountMinor: num(raw?.amountMinor),
    currency: raw?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(raw?.currencyExpert),
    status: typeof raw?.status === 'string' ? raw.status : '',
    decisionNote: typeof raw?.decisionNote === 'string' ? raw.decisionNote : '',
    refundId: raw?.refundId != null ? String(raw.refundId) : '',
    decidedAt: typeof raw?.decidedAt === 'string' ? raw.decidedAt : null,
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : '',
  }
}

/** 会员申请退货；amountMinor=0 表示按当前剩余可退金额申请全额。 */
export async function createReturn(
  orderId: string,
  input: { reason: string; amountMinor: number },
): Promise<ReturnRequest> {
  const data = await api.post<ReturnRequest>(
    `/mall/member/orders/${encodeURIComponent(orderId)}/returns`,
    input,
    { auth: true },
  )
  return normalizeReturn(data)
}

export async function fetchOrderReturns(orderId: string): Promise<ReturnRequest[]> {
  const data = await api.get<ReturnRequest[] | null>(
    `/mall/member/orders/${encodeURIComponent(orderId)}/returns`,
    undefined,
    { auth: true },
  )
  return Array.isArray(data) ? data.map(normalizeReturn) : []
}

export async function cancelReturn(id: string): Promise<ReturnRequest> {
  const data = await api.post<ReturnRequest>(
    `/mall/member/returns/${encodeURIComponent(id)}/cancel`,
    undefined,
    { auth: true },
  )
  return normalizeReturn(data)
}

import { api } from '@/lib/api'
import type {
  Cart,
  CartItem,
  CheckoutAddress,
  CheckoutGroup,
  CouponCheck,
  FacetCategory,
  LookupItem,
  LookupOrder,
  Market,
  OrderLookup,
  PageResult,
  PayResult,
  Product,
  ProductDetail,
  ProductReview,
  ProductReviewList,
  PublicCoupon,
  Quote,
  QuoteLine,
  RankedProduct,
  Shipment,
  Sku,
} from '@/types/mall'

const CURRENCY_FALLBACK = 'CNY'
const EXPERT_FALLBACK = 2

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function expert(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : EXPERT_FALLBACK
}

function normalizeProduct(product: Product): Product {
  return {
    ...product,
    baseAmount: num(product.baseAmount),
    currency: product.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(product.currencyExpert),
    rating: typeof product.rating === 'number' ? product.rating : undefined,
    reviewCount: typeof product.reviewCount === 'number' ? product.reviewCount : undefined,
  }
}

function normalizeSku(sku: Sku): Sku {
  return {
    ...sku,
    baseAmount: num(sku.baseAmount),
    currency: sku.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(sku.currencyExpert),
    available: Boolean(sku.available),
  }
}

function normalizeCartItem(item: CartItem): CartItem {
  return {
    ...item,
    qty: num(item.qty),
    unitMinor: num(item.unitMinor),
    totalMinor: num(item.totalMinor),
    currency: item.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(item.currencyExpert),
  }
}

function normalizeReview(raw: ProductReview | null | undefined): ProductReview {
  return {
    id: raw?.id != null ? String(raw.id) : '',
    rating: Math.min(5, Math.max(0, num(raw?.rating))),
    content: typeof raw?.content === 'string' ? raw.content : '',
    authorName: typeof raw?.authorName === 'string' ? raw.authorName : '',
    createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : '',
  }
}

/** 商品评价与汇总；评价区只展示最新 20 条，count 是全量条数。 */
export async function fetchProductReviews(productId: string): Promise<ProductReviewList> {
  const data = await api.get<ProductReviewList>(
    `/mall/products/${encodeURIComponent(productId)}/reviews`,
  )
  return {
    average: Math.min(5, Math.max(0, num(data?.average))),
    count: Math.max(0, num(data?.count)),
    distribution: Array.isArray(data?.distribution)
      ? [0, 1, 2, 3, 4].map((i) => Math.max(0, num(data.distribution[i])))
      : [0, 0, 0, 0, 0],
    items: Array.isArray(data?.items) ? data.items.map(normalizeReview) : [],
  }
}

/** 发表评价：仅已验证购买的会员可用，后端会再校验一次订单。 */
export async function submitProductReview(
  productId: string,
  input: { rating: number; content: string },
): Promise<ProductReview> {
  const data = await api.post<ProductReview>(
    `/mall/products/${encodeURIComponent(productId)}/reviews`,
    input,
    { auth: true },
  )
  return normalizeReview(data)
}

function normalizeCart(raw: Cart | null | undefined, fallbackToken: string): Cart {
  const items = Array.isArray(raw?.items) ? raw.items.map(normalizeCartItem) : []
  return {
    anonToken: raw?.anonToken || fallbackToken,
    items,
    totalMinor: num(raw?.totalMinor),
    currency: raw?.currency || items[0]?.currency || CURRENCY_FALLBACK,
    currencyExpert: raw?.currencyExpert !== undefined
      ? expert(raw.currencyExpert)
      : (items[0]?.currencyExpert ?? EXPERT_FALLBACK),
  }
}

export async function fetchProducts(params: {
  page: number
  pageSize: number
  keyword?: string
  /** 传市场编码时列表价格按该市场换算（与详情页报价同口径），缺省显示基准价。 */
  market?: string
  categoryId?: string
  sort?: 'price_asc' | 'price_desc'
}): Promise<PageResult<Product>> {
  const query: Record<string, unknown> = {
    page: params.page,
    pageSize: params.pageSize,
  }
  if (params.keyword) query.keyword = params.keyword
  if (params.market) query.market = params.market
  if (params.categoryId) query.categoryId = params.categoryId
  if (params.sort) query.sort = params.sort

  const data = await api.get<PageResult<Product>>('/mall/products', query)
  return {
    list: Array.isArray(data?.list) ? data.list.map(normalizeProduct) : [],
    total: num(data?.total),
    page: num(data?.page, params.page),
    pageSize: num(data?.pageSize, params.pageSize),
  }
}

/** 热销榜：按已支付订单销量排序的在售商品（含销量与市场价换算）。 */
export async function fetchRanking(limit = 6, market?: string): Promise<RankedProduct[]> {
  const data = await api.get<{ list?: RankedProduct[] } | null>('/mall/products/ranking', {
    limit,
    market,
  })
  if (!Array.isArray(data?.list)) return []
  return data.list.map((item) => ({ ...normalizeProduct(item), soldQty: num(item?.soldQty) }))
}

/** 商品列表分面：分类与其在售商品数；keyword 传空时返回全量分面。 */
export async function fetchProductFacets(keyword?: string): Promise<FacetCategory[]> {
  const data = await api.get<{ total?: number; categories?: FacetCategory[] } | null>(
    '/mall/products/facets',
    keyword ? { keyword } : undefined,
  )
  return Array.isArray(data?.categories) ? data.categories : []
}

export async function fetchProduct(id: string): Promise<ProductDetail> {
  const data = await api.get<ProductDetail>(`/mall/products/${encodeURIComponent(id)}`)
  return {
    ...normalizeProduct(data),
    skus: Array.isArray(data?.skus) ? data.skus.map(normalizeSku) : [],
  }
}

export async function fetchCart(anonToken: string, market?: string): Promise<Cart> {
  const data = await api.get<Cart>('/mall/cart', { anonToken, market })
  return normalizeCart(data, anonToken)
}

export async function addCartItem(input: {
  anonToken?: string | null
  skuId: string
  qty: number
}): Promise<Cart> {
  const body: Record<string, unknown> = { skuId: input.skuId, qty: input.qty }
  if (input.anonToken) body.anonToken = input.anonToken

  const data = await api.post<Cart>('/mall/cart/items', body)
  return normalizeCart(data, input.anonToken ?? '')
}

/**
 * 登录 / 注册后把本设备游客车并入会员车。
 * 返回的 anonToken 可能是会员已有车的 token，调用方要写回本地存储。
 */
export async function mergeCart(anonToken: string): Promise<Cart> {
  const data = await api.post<Cart>('/mall/cart/merge', { anonToken }, { auth: true })
  return normalizeCart(data, anonToken)
}

export async function updateCartItem(skuId: string, qty: number, anonToken: string): Promise<Cart> {
  const data = await api.put<Cart>(`/mall/cart/items/${encodeURIComponent(skuId)}`, { anonToken, qty })
  return normalizeCart(data, anonToken)
}

export async function removeCartItem(skuId: string, anonToken: string): Promise<Cart> {
  const data = await api.delete<Cart>(`/mall/cart/items/${encodeURIComponent(skuId)}`, {
    anonToken,
  })
  return normalizeCart(data, anonToken)
}

export async function submitCheckout(input: {
  anonToken: string
  email: string
  idemKey: string
  market: Market
  country: string
  couponCode?: string
  /** 可选配送地址；不传时保持无地址下单，后端旧版本会忽略该字段。 */
  address?: CheckoutAddress
}): Promise<CheckoutGroup> {
  const body: Record<string, unknown> = {
    anonToken: input.anonToken,
    email: input.email,
    idemKey: input.idemKey,
    market: input.market,
    country: input.country,
  }
  if (input.couponCode) body.couponCode = input.couponCode
  if (input.address) body.address = input.address

  // 令牌可选：已登录时带上会员令牌，后端据此把订单绑定会员并在支付后发放积分。
  const data = await api.post<CheckoutGroup>('/mall/checkout', body, { auth: true })
  return {
    ...data,
    totalMinor: num(data?.totalMinor),
    subtotalMinor:
      typeof data?.subtotalMinor === 'number' && Number.isFinite(data.subtotalMinor)
        ? data.subtotalMinor
        : undefined,
    discountMinor:
      typeof data?.discountMinor === 'number' && Number.isFinite(data.discountMinor)
        ? data.discountMinor
        : undefined,
    // 等级折扣在券之前扣减；0 与缺失同样视为「无等级折扣」。
    tierDiscountMinor:
      typeof data?.tierDiscountMinor === 'number' && Number.isFinite(data.tierDiscountMinor)
        ? Math.max(0, data.tierDiscountMinor)
        : undefined,
    couponCode: typeof data?.couponCode === 'string' ? data.couponCode : undefined,
    taxMinor:
      typeof data?.taxMinor === 'number' && Number.isFinite(data.taxMinor)
        ? data.taxMinor
        : undefined,
    currency: data?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(data?.currencyExpert),
    orders: Array.isArray(data?.orders)
      ? data.orders.map((order) => ({
          ...order,
          totalMinor: num(order.totalMinor),
          currency: order.currency || CURRENCY_FALLBACK,
          currencyExpert: expert(order.currencyExpert),
        }))
      : [],
  }
}

export async function fetchQuote(input: {
  market: Market
  country: string
  items: Array<{ skuId: string; qty: number }>
}): Promise<Quote> {
  const data = await api.post<Quote>('/mall/quote', {
    market: input.market,
    country: input.country,
    items: input.items,
  })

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

export async function payGroup(groupId: string): Promise<PayResult> {
  // 令牌可选：已登录时带上会员令牌，支付成功后响应里才有 pointsEarned。
  const data = await api.post<PayResult>('/mall/pay', { groupId }, { auth: true })
  return normalizePayResult(data)
}

/** 支付状态查询：pending 时轮询，事件丢失时后端会向支付插件补查一次。 */
export async function fetchPayStatus(groupId: string): Promise<PayResult> {
  const data = await api.get<PayResult>('/mall/pay/status', { groupId })
  return normalizePayResult(data)
}

function normalizePayResult(data: PayResult | null | undefined): PayResult {
  return {
    groupId: typeof data?.groupId === 'string' ? data.groupId : '',
    status: typeof data?.status === 'string' ? data.status : '',
    payStatus: typeof data?.payStatus === 'string' ? data.payStatus : '',
    paymentNo: typeof data?.paymentNo === 'string' && data.paymentNo ? data.paymentNo : undefined,
    payUrl: typeof data?.payUrl === 'string' && data.payUrl ? data.payUrl : undefined,
    provider: typeof data?.provider === 'string' ? data.provider : '',
    providerTxnId: typeof data?.providerTxnId === 'string' ? data.providerTxnId : '',
    totalMinor: num(data?.totalMinor),
    currency: data?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(data?.currencyExpert),
    pointsEarned:
      typeof data?.pointsEarned === 'number' && Number.isFinite(data.pointsEarned)
        ? Math.max(0, Math.floor(data.pointsEarned))
        : undefined,
  }
}

/**
 * 公开可用券列表（按减免额从大到小）：前台券后价与迷你购物袋取第一张展示。
 * subtotal 用当前市场报价的小计，口径与结算页一致。
 */
export async function fetchAvailableCoupons(subtotalMinor: number): Promise<PublicCoupon[]> {
  const data = await api.get<{ list?: PublicCoupon[] } | null>('/mall/coupons/available', {
    subtotal: Math.max(0, Math.floor(subtotalMinor)),
  })
  if (!Array.isArray(data?.list)) return []
  return data.list.map((item) => ({
    code: str(item?.code),
    name: str(item?.name),
    type: str(item?.type),
    value: num(item?.value),
    minSubtotalMinor: num(item?.minSubtotalMinor),
    discountMinor: num(item?.discountMinor),
  }))
}

/** 公开券码校验：只读，不下单、不消耗次数。 */
export async function checkCoupon(input: {
  code: string
  subtotalMinor: number
}): Promise<CouponCheck> {
  const data = await api.post<CouponCheck>('/mall/coupon/check', input)
  return {
    valid: Boolean(data?.valid),
    discountMinor: num(data?.discountMinor),
    reason: typeof data?.reason === 'string' ? data.reason : '',
  }
}

function normalizeLookupItem(item: LookupItem): LookupItem {
  return {
    title: typeof item?.title === 'string' ? item.title : '',
    qty: num(item?.qty),
    totalMinor: num(item?.totalMinor),
  }
}

function normalizeLookupOrder(order: LookupOrder): LookupOrder {
  return {
    orderNo: typeof order?.orderNo === 'string' ? order.orderNo : '',
    status: typeof order?.status === 'string' ? order.status : '',
    totalMinor: num(order?.totalMinor),
    items: Array.isArray(order?.items) ? order.items.map(normalizeLookupItem) : [],
  }
}

function normalizeShipment(shipment: Shipment): Shipment {
  return {
    carrier: typeof shipment?.carrier === 'string' ? shipment.carrier : '',
    trackingNo: typeof shipment?.trackingNo === 'string' ? shipment.trackingNo : '',
    status: typeof shipment?.status === 'string' ? shipment.status : '',
    shippedAt:
      typeof shipment?.shippedAt === 'string' && shipment.shippedAt
        ? shipment.shippedAt
        : undefined,
    deliveredAt:
      typeof shipment?.deliveredAt === 'string' && shipment.deliveredAt
        ? shipment.deliveredAt
        : undefined,
  }
}

/**
 * 公开订单查询：订单号（groupNo）+ 下单邮箱，双因子匹配。
 * 不匹配时后端返回 404，由页面展示「未找到匹配的订单」。
 */
export async function fetchOrderLookup(input: {
  groupNo: string
  email: string
}): Promise<OrderLookup> {
  const data = await api.get<OrderLookup>('/mall/orders/lookup', {
    groupNo: input.groupNo,
    email: input.email,
  })

  return {
    groupNo:
      typeof data?.groupNo === 'string' && data.groupNo.trim() ? data.groupNo : input.groupNo,
    status: typeof data?.status === 'string' ? data.status : '',
    payStatus: typeof data?.payStatus === 'string' ? data.payStatus : '',
    totalMinor: num(data?.totalMinor),
    currency: data?.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(data?.currencyExpert),
    createdAt: typeof data?.createdAt === 'string' ? data.createdAt : '',
    orders: Array.isArray(data?.orders) ? data.orders.map(normalizeLookupOrder) : [],
  }
}

/**
 * 公开物流查询：按子订单号 + 下单邮箱。
 * 该单尚未产生物流记录时后端返回 404，调用方按「暂无物流」处理，不影响整单结果。
 */
export async function fetchOrderShipments(input: {
  orderNo: string
  email: string
}): Promise<Shipment[]> {
  const data = await api.get<Shipment[]>('/mall/shipments/lookup', {
    orderNo: input.orderNo,
    email: input.email,
  })
  return Array.isArray(data) ? data.map(normalizeShipment) : []
}

/* ------------------------------ Member orders ----------------------------- */

export interface MemberOrderItem {
  skuId?: string
  title?: string
  qty?: number
  unitMinor?: number
  totalMinor?: number
}

export interface MemberOrderView {
  id: string
  orderNo: string
  groupId: string
  status: string
  totalMinor: number
  taxMinor: number
  refundedMinor: number
  currency: string
  currencyExpert: number
  createdAt: string
  items: MemberOrderItem[]
}

export interface MemberOrderGroup {
  id: string
  groupNo: string
  status: string
  payStatus: string
  totalMinor: number
  taxMinor: number
  currency: string
  currencyExpert: number
  createdAt: string
  orders: MemberOrderView[]
}

function normalizeMemberOrderGroup(raw: MemberOrderGroup): MemberOrderGroup {
  return {
    ...raw,
    id: str(raw?.id),
    groupNo: str(raw?.groupNo),
    status: str(raw?.status),
    payStatus: str(raw?.payStatus),
    totalMinor: num(raw?.totalMinor),
    taxMinor: num(raw?.taxMinor),
    currency: str(raw?.currency) || CURRENCY_FALLBACK,
    currencyExpert: expert(raw?.currencyExpert),
    createdAt: str(raw?.createdAt),
    orders: Array.isArray(raw?.orders)
      ? raw.orders.map((order) => ({
          ...order,
          id: str(order?.id),
          orderNo: str(order?.orderNo),
          groupId: str(order?.groupId),
    status: str(order?.status),
    totalMinor: num(order?.totalMinor),
    refundedMinor: num(order?.refundedMinor),
    items: Array.isArray(order?.items) ? order.items : [],
        }))
      : [],
  }
}

/** 登录会员的父单列表（含子单与行）；未登录时后端 401。 */
export async function fetchMemberOrders(page = 1, pageSize = 10): Promise<{ list: MemberOrderGroup[]; total: number }> {
  const data = await api.get<{ list?: MemberOrderGroup[]; total?: number }>(
    '/mall/member/orders',
    { page, pageSize },
    { auth: true },
  )
  return {
    list: Array.isArray(data?.list) ? data.list.map(normalizeMemberOrderGroup) : [],
    total: num(data?.total),
  }
}

/* -------------------------------- Returns (RMA) --------------------------- */

export interface ReturnRequestView {
  id: string
  orderId: string
  groupNo: string
  orderNo: string
  reason: string
  amountMinor: number
  currency: string
  currencyExpert: number
  status: string
  decisionNote: string
  createdAt: string
}

function normalizeReturn(raw: ReturnRequestView): ReturnRequestView {
  return {
    ...raw,
    id: str(raw?.id),
    orderId: str(raw?.orderId),
    orderNo: str(raw?.orderNo),
    reason: str(raw?.reason),
    amountMinor: num(raw?.amountMinor),
    currency: str(raw?.currency) || CURRENCY_FALLBACK,
    currencyExpert: expert(raw?.currencyExpert),
    status: str(raw?.status),
    decisionNote: str(raw?.decisionNote),
    createdAt: str(raw?.createdAt),
  }
}

/** 我的退货申请列表；无申请返回空数组。 */
export async function fetchOrderReturns(orderId: string): Promise<ReturnRequestView[]> {
  const data = await api.get<ReturnRequestView[] | null>(
    `/mall/member/orders/${encodeURIComponent(orderId)}/returns`,
    undefined,
    { auth: true },
  )
  return Array.isArray(data) ? data.map(normalizeReturn) : []
}

/** 申请退货：reason 必填，amountMinor=0 表示按剩余可退金额全额申请。 */
export async function createReturn(
  orderId: string,
  input: { reason: string; amountMinor: number },
): Promise<ReturnRequestView> {
  const data = await api.post<ReturnRequestView>(
    `/mall/member/orders/${encodeURIComponent(orderId)}/returns`,
    input,
    { auth: true },
  )
  return normalizeReturn(data)
}

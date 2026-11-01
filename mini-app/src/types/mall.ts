export type Market = 'CN' | 'US' | 'EU' | 'SA'

export interface Cover {
  id?: string
  url?: string
  name?: string
  size?: number
  type?: string
}

export type CoverField = Cover[] | string | null

export interface Product {
  id: string
  shopTid: string
  title: string
  status: string
  categoryId?: string
  cover?: CoverField
  baseAmount: number
  currency: string
  currencyExpert: number
  description?: string
  shopName?: string
  shopHandle?: string
}

export interface Sku {
  id: string
  productId: string
  skuCode: string
  title: string
  baseAmount: number
  currency: string
  currencyExpert: number
  weightG?: number
  status?: string
  available: boolean
}

export interface ProductDetail extends Product {
  skus: Sku[]
}

export interface ProductReview {
  id: string
  rating: number
  content: string
  authorName: string
  createdAt: string
}

export interface ProductReviewList {
  average: number
  count: number
  items: ProductReview[]
}

export interface FacetCategory {
  id: string
  name: string
  count: number
}

export interface PublicFacets {
  total: number
  categories: FacetCategory[]
  minPriceMinor: number
  maxPriceMinor: number
}

export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

export interface CartItem {
  skuId: string
  shopTid: string
  title: string
  qty: number
  unitMinor: number
  totalMinor: number
  currency: string
  currencyExpert: number
  cover?: CoverField
}

export interface Cart {
  anonToken: string
  items: CartItem[]
  totalMinor: number
  currency: string
  currencyExpert: number
}

export interface OrderLine {
  skuId?: string
  title?: string
  qty?: number
  unitMinor?: number
  totalMinor?: number
  taxMinor?: number
}

export interface OrderAddress {
  recipientName: string
  phone: string
  country: string
  region1: string
  region2: string
  locality: string
  postalCode: string
  street1: string
  street2: string
  freeText: string
}

export interface Refund {
  id: string
  orderId: string
  amountMinor: number
  currency: string
  currencyExpert: number
  reason: string
  status: string
  restocked: boolean
  createdAt: string
}

export interface Order {
  id: string
  orderNo: string
  groupId: string
  couponCode: string
  status: string
  totalMinor: number
  discountMinor: number
  tierDiscountMinor: number
  taxMinor: number
  refundedMinor: number
  currency: string
  currencyExpert: number
  address: OrderAddress | null
  items?: OrderLine[]
  refunds: Refund[]
  createdAt: string
}

export interface OrderGroup {
  id: string
  groupNo: string
  status: string
  payStatus: string
  totalMinor: number
  discountMinor: number
  tierDiscountMinor: number
  taxMinor: number
  currency: string
  currencyExpert: number
  createdAt: string
  orders: Order[]
}

export interface CheckoutGroup {
  groupId: string
  groupNo: string
  totalMinor: number
  subtotalMinor?: number
  discountMinor?: number
  tierDiscountMinor?: number
  couponCode?: string
  taxMinor?: number
  currency: string
  currencyExpert: number
  orders: Order[]
}

export interface PayResult {
  groupId: string
  status: string
  payStatus: string
  paymentNo?: string
  payUrl?: string
  payParams?: Record<string, string>
  provider: string
  providerTxnId: string
  totalMinor: number
  currency: string
  currencyExpert: number
  pointsEarned?: number
}

/** 退货/退款申请：requested 待审核，approved 已退款，rejected 驳回，cancelled 会员撤销。 */
export interface ReturnRequest {
  id: string
  orderId: string
  groupId: string
  orderNo: string
  reason: string
  amountMinor: number
  currency: string
  currencyExpert: number
  status: 'requested' | 'approved' | 'rejected' | 'cancelled' | string
  decisionNote: string
  refundId: string
  decidedAt?: string | null
  createdAt: string
}

export interface QuoteLine {
  skuId: string
  qty: number
  unitMinor: number
  lineMinor: number
  taxMinor: number
  taxScheme?: string
}

export interface Quote {
  currency: string
  currencyExpert: number
  priceDisplay?: string
  subtotalMinor: number
  taxMinor: number
  totalMinor: number
  fxRate?: number
  lines: QuoteLine[]
}

export interface CouponCheck {
  valid: boolean
  discountMinor: number
  reason: string
}

export interface Member {
  id: string
  email: string
  nickname: string
  locale?: string | null
  phone?: string
  emailVerified: boolean
}

export interface AuthResult {
  accessToken: string
  refreshToken: string
  member: Member
}

export type AddressMode = 'structured' | 'free_text'

export interface Address {
  id: string
  country: string
  region1: string
  region2: string
  locality: string
  postalCode: string
  street1: string
  street2: string
  freeText: string
  phone: string
  nativeName: string
  isDefault: boolean
}

export type AddressInput = Omit<Address, 'id'>

export interface CountryConfig {
  country: string
  mode: AddressMode
  postalPattern?: string
  phonePattern?: string
  required?: string[]
  taxScheme?: string
  defaultLocale?: string
  rtl?: boolean
  codAllowed?: boolean
}

export type WalletCouponState = 'available' | 'used' | 'expired' | 'disabled' | 'not_started'

export interface WalletCoupon {
  couponId: string
  code: string
  name: string
  type: 'fixed' | 'percent'
  value: number
  minSubtotalMinor: number
  startsAt: string
  endsAt: string | null
  claimedQty: number
  usedQty: number
  availableQty: number
  state: WalletCouponState
  claimedAt: string
}

export interface PointsEntry {
  delta: number
  reason: string
  refType: string
  refId: string
  balanceAfter: number
  createdAt: string
}

export interface PointsSummary {
  balance: number
  earnedTotal: number
  usedTotal: number
  recent: PointsEntry[]
}

export interface PointsRedeemResult {
  code: string
  valueMinor: number
  balance: number
}

export interface MemberTier {
  code: string
  name: string
  discountBp: number
  spendMinor: number
  nextCode: string
  nextAtMinor: number
  currency?: string
  currencyExpert?: number
}

export interface Banner {
  id: string
  title: string
  image?: string
  link?: string
  sort: number
}

export interface ArticleSummary {
  id: string
  slug: string
  title: string
  summary?: string
  publishedAt?: string
}

export interface ArticleDetail extends ArticleSummary {
  bodyHtml: string
  lang?: string
}

export type LegalType = 'privacy' | 'terms' | 'returns' | 'shipping' | 'impressum'

export interface LegalDocument {
  type: LegalType
  market: string
  lang: string
  version?: string
  html: string
  effectiveAt?: string
}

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
  /** 商品封面（cover 列 JSON 原文），由公开接口填充；首页卡片出图用。 */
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
  /** 商品封面（cover 列 JSON 原文），由公开接口填充。 */
  cover?: CoverField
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

export interface ShipmentEvent {
  id: string
  status: string
  description: string
  location: string
  occurredAt: string
}

export interface MemberShipment {
  id: string
  orderId: string
  carrier: string
  trackingNo: string
  status: string
  shippedAt?: string | null
  deliveredAt?: string | null
  createdAt: string
  events: ShipmentEvent[]
}

export interface OrderLookup {
  groupNo: string
  status: string
  payStatus: string
  totalMinor: number
  currency: string
  currencyExpert: number
  createdAt: string
  orders: Array<{
    orderNo: string
    status: string
    totalMinor: number
    items: Array<{ title: string; qty: number; totalMinor: number }>
  }>
}

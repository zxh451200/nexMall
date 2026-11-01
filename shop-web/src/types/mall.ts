export interface Cover {
  id?: string
  url?: string
  name?: string
  size?: number
  type?: string
}

export type CoverField = Cover[] | string | null

/** 商品列表分面：分类与其在售商品数（/mall/products/facets）。一级分类带 children 二级列表。 */
export interface FacetCategory {
  id: string
  name: string
  count: number
  children?: FacetCategory[]
}

export interface Product {
  id: string
  shopTid: string
  title: string
  status: string
  categoryId?: string
  cover?: CoverField
  baseAmount: number
  /** 已发布评价聚合：无评价时后端不返回（列表卡片展示星级用）。 */
  rating?: number
  reviewCount?: number
  currency: string
  currencyExpert: number
  description?: string
  shopName?: string
  shopHandle?: string
  /** 快捷加购用的默认 SKU（在售且有余量里最便宜的一条）；无在售 SKU 时后端不返回。 */
  defaultSkuId?: string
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

/** 热销榜条目：商品卡片字段 + 已支付订单里的累计销量。 */
export interface RankedProduct extends Product {
  soldQty: number
}

/** 一条已验证购买的商品评价；authorName 是后端脱敏后的展示名。 */
export interface ProductReview {
  id: string
  rating: number
  content: string
  authorName: string
  createdAt: string
}

/** 评价汇总：average 保留 1 位小数，count 是全量条数。 */
export interface ProductReviewList {
  average: number
  count: number
  /** 1..5 星各自条数，下标 0 对应 1 星。 */
  distribution: number[]
  items: ProductReview[]
}

export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

/** 一张在当前小计下立即可用的券（公开接口，只给展示券后价所需字段）。 */
export interface PublicCoupon {
  code: string
  name: string
  /** fixed 为 minor units；percent 为基点（10000 = 100%）。 */
  type: string
  value: number
  minSubtotalMinor: number
  /** 后端已按小计封顶的实际可抵扣金额。 */
  discountMinor: number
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
  currency?: string
  currencyExpert?: number
}

export interface Order {
  id: string
  orderNo: string
  status: string
  totalMinor: number
  currency: string
  currencyExpert: number
  items?: OrderLine[]
}

/** 公开订单查询：子订单商品行（接口不返回币种，跟随订单组）。 */
export interface LookupItem {
  title: string
  qty: number
  totalMinor: number
}

/** 公开订单查询：子订单。 */
export interface LookupOrder {
  orderNo: string
  status: string
  totalMinor: number
  items: LookupItem[]
}

/** 公开订单查询：订单组（订单号 + 下单邮箱双因子查询结果）。 */
export interface OrderLookup {
  groupNo: string
  status: string
  payStatus: string
  totalMinor: number
  currency: string
  currencyExpert: number
  createdAt: string
  orders: LookupOrder[]
}

/** 物流轨迹；未发货 / 未签收时对应时间缺失。 */
export interface Shipment {
  carrier: string
  trackingNo: string
  status: string
  shippedAt?: string
  deliveredAt?: string
}

export interface CheckoutGroup {
  groupId: string
  groupNo: string
  totalMinor: number
  subtotalMinor?: number
  discountMinor?: number
  /** 会员等级折扣（在券之前扣减）；0 或缺失表示无等级折扣。 */
  tierDiscountMinor?: number
  couponCode?: string
  taxMinor?: number
  currency: string
  currencyExpert: number
  orders: Order[]
}

export type Market = 'US' | 'CN' | 'EU' | 'SA'

/** 公开券码校验结果；reason 为机器 key，可用时为空串。 */
export interface CouponCheck {
  valid: boolean
  discountMinor: number
  reason: string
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

export interface Member {
  id: string
  email: string
  nickname: string
  locale?: string | null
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

/** 结算提交的可选收货地址；字段名与后端 `POST /mall/checkout` 的 `address` 一致。 */
export interface CheckoutAddress {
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

export interface PayResult {
  groupId: string
  status: string
  payStatus: string
  /** 支付插件里的支付单号；异步支付流程必返回。 */
  paymentNo?: string
  /** 收银台跳转地址（相对路径）；pending 时返回，跳转后由收银台完成支付。 */
  payUrl?: string
  provider: string
  providerTxnId: string
  totalMinor: number
  currency: string
  currencyExpert: number
  /** 会员结算支付成功后发放的积分；游客订单或后端旧版本为空。 */
  pointsEarned?: number
}

/** 一条积分变动；reason 为机器 key（order_earn / redeem 等）。 */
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

/** 积分兑换券码结果；valueMinor 与商城默认币种一致。 */
export interface PointsRedeemResult {
  code: string
  valueMinor: number
  balance: number
}

/** 卡包状态：available 可用，used 已用完，其余为不可用原因。 */
export type WalletCouponState = 'available' | 'used' | 'expired' | 'disabled' | 'not_started'

/** 会员卡包里的一张券；价值按当前市场币种展示。 */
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

/**
 * 会员等级；nextCode 为空表示已是最高档，nextAtMinor 是升到下一档所需的累计实付。
 * 币种字段后端可不返回，缺省时按当前市场默认币种展示。
 */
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

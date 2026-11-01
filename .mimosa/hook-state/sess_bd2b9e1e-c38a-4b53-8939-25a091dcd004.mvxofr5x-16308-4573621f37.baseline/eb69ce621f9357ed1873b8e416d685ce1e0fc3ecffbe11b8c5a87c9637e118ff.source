import { API_BASE, api, deleteWithBody, downloadAttachment } from '@/lib/api'
import { getMemberRefresh } from '@/lib/session'
import type {
  Address,
  AddressInput,
  AuthResult,
  CountryConfig,
  Member,
  MemberTier,
  PointsEntry,
  PointsRedeemResult,
  PointsSummary,
  Product,
  WalletCoupon,
  WalletCouponState,
} from '@/types/mall'

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeMember(raw: Partial<Member> | null | undefined): Member {
  return {
    id: raw?.id != null ? String(raw.id) : '',
    email: str(raw?.email),
    nickname: str(raw?.nickname),
    locale: typeof raw?.locale === 'string' ? raw.locale : null,
    emailVerified: Boolean(raw?.emailVerified),
  }
}

function normalizeAuth(raw: AuthResult | null | undefined): AuthResult {
  return {
    accessToken: str(raw?.accessToken),
    refreshToken: str(raw?.refreshToken),
    member: normalizeMember(raw?.member),
  }
}

function normalizeAddress(raw: Address | null | undefined): Address {
  return {
    id: raw?.id != null ? String(raw.id) : '',
    country: str(raw?.country),
    region1: str(raw?.region1),
    region2: str(raw?.region2),
    locality: str(raw?.locality),
    postalCode: str(raw?.postalCode),
    street1: str(raw?.street1),
    street2: str(raw?.street2),
    freeText: str(raw?.freeText),
    phone: str(raw?.phone),
    nativeName: str(raw?.nativeName),
    isDefault: Boolean(raw?.isDefault),
  }
}

function normalizeCountry(raw: CountryConfig | null | undefined, index: number): CountryConfig {
  return {
    country: str(raw?.country) || `country-${index}`,
    mode: raw?.mode === 'free_text' ? 'free_text' : 'structured',
    postalPattern: typeof raw?.postalPattern === 'string' ? raw.postalPattern : undefined,
    phonePattern: typeof raw?.phonePattern === 'string' ? raw.phonePattern : undefined,
    required: Array.isArray(raw?.required)
      ? raw.required.filter((item): item is string => typeof item === 'string')
      : [],
    taxScheme: typeof raw?.taxScheme === 'string' ? raw.taxScheme : undefined,
    defaultLocale: typeof raw?.defaultLocale === 'string' ? raw.defaultLocale : undefined,
    rtl: typeof raw?.rtl === 'boolean' ? raw.rtl : undefined,
    codAllowed: typeof raw?.codAllowed === 'boolean' ? raw.codAllowed : undefined,
  }
}

function normalizePointsEntry(raw: PointsEntry | null | undefined): PointsEntry {
  return {
    delta: num(raw?.delta),
    reason: str(raw?.reason),
    refType: str(raw?.refType),
    refId: raw?.refId != null ? String(raw.refId) : '',
    balanceAfter: num(raw?.balanceAfter),
    createdAt: str(raw?.createdAt),
  }
}

const WALLET_STATES: readonly WalletCouponState[] = [
  'available',
  'used',
  'expired',
  'disabled',
  'not_started',
]

function walletState(value: unknown): WalletCouponState {
  const state = str(value)
  return (WALLET_STATES as readonly string[]).includes(state)
    ? (state as WalletCouponState)
    : 'expired'
}

function normalizeWalletCoupon(raw: WalletCoupon | null | undefined): WalletCoupon {
  return {
    couponId: raw?.couponId != null ? String(raw.couponId) : '',
    code: str(raw?.code),
    name: str(raw?.name),
    type: raw?.type === 'percent' ? 'percent' : 'fixed',
    value: num(raw?.value),
    minSubtotalMinor: num(raw?.minSubtotalMinor),
    startsAt: str(raw?.startsAt),
    endsAt: typeof raw?.endsAt === 'string' && raw.endsAt ? raw.endsAt : null,
    claimedQty: num(raw?.claimedQty),
    usedQty: num(raw?.usedQty),
    availableQty: num(raw?.availableQty),
    state: walletState(raw?.state),
    claimedAt: str(raw?.claimedAt),
  }
}

export async function registerMember(input: {
  email: string
  password: string
  nickname?: string
}): Promise<AuthResult> {
  const body: Record<string, string> = {
    email: input.email,
    password: input.password,
  }
  const nickname = input.nickname?.trim()
  if (nickname) body.nickname = nickname
  const data = await api.post<AuthResult>('/mall/member/register', body)
  return normalizeAuth(data)
}

/**
 * 账号密码登录：account 兼容邮箱与手机号（后端按是否含 '@' 分流）。
 */
export async function loginMember(input: {
  account: string
  password: string
}): Promise<AuthResult> {
  const data = await api.post<AuthResult>('/mall/member/login', {
    email: input.account,
    password: input.password,
  })
  return normalizeAuth(data)
}

/** 手机验证码登录：未注册号码返回 404（member.phone_not_registered），前端引导去注册。 */
export async function loginByPhoneCode(input: { phone: string; code: string }): Promise<AuthResult> {
  const data = await api.post<AuthResult>('/mall/member/phone/login', input)
  return normalizeAuth(data)
}

/** 发送登录/注册验证码；返回冷却秒数。 */
export async function sendPhoneLoginCode(phone: string): Promise<number> {
  const data = await api.post<{ cooldown?: number }>('/mall/member/phone/login/code', { phone })
  return num(data?.cooldown, 60)
}

/** 手机号注册：密码可选（不设密码就只能用验证码登录）。 */
export async function registerByPhone(input: {
  phone: string
  code: string
  password?: string
  nickname?: string
}): Promise<AuthResult> {
  const body: Record<string, string> = { phone: input.phone, code: input.code }
  if (input.password) body.password = input.password
  if (input.nickname?.trim()) body.nickname = input.nickname.trim()
  const data = await api.post<AuthResult>('/mall/member/register/phone', body)
  return normalizeAuth(data)
}

/** 已配置好凭据的第三方快捷登录渠道（google / wechat）。 */
export async function fetchOAuthProviders(): Promise<string[]> {
  const data = await api.get<{ providers?: string[] } | null>('/mall/member/oauth/providers')
  return Array.isArray(data?.providers) ? data.providers : []
}

/** 第三方快捷登录跳转地址（start 接口 302 到授权页；回调后带 fragment 回到 returnPath）。 */
export function oauthStartURL(provider: string, returnPath = '/account'): string {
  const redirectURI = `${window.location.origin}/account/oauth`
  return `${API_BASE}/mall/member/oauth/${encodeURIComponent(provider)}/start?redirect_uri=${encodeURIComponent(redirectURI)}&return=${encodeURIComponent(returnPath)}`
}

export async function fetchMe(): Promise<Member> {
  const data = await api.get<Member>('/mall/member/me', undefined, { auth: true })
  return normalizeMember(data)
}

export async function logoutMember(): Promise<null> {
  const refreshToken = getMemberRefresh()
  return api.post<null>('/mall/member/logout', refreshToken ? { refreshToken } : undefined, {
    auth: true,
  })
}

export async function fetchAddresses(): Promise<Address[]> {
  const data = await api.get<Address[] | null>('/mall/member/addresses', undefined, {
    auth: true,
  })
  return Array.isArray(data) ? data.map(normalizeAddress) : []
}

export async function createAddress(input: AddressInput): Promise<Address> {
  const data = await api.post<Address>('/mall/member/addresses', input, { auth: true })
  return normalizeAddress(data)
}

export async function updateAddress(id: string, input: AddressInput): Promise<Address> {
  const data = await api.put<Address>(
    `/mall/member/addresses/${encodeURIComponent(id)}`,
    input,
    { auth: true },
  )
  return normalizeAddress(data)
}

export async function deleteAddress(id: string): Promise<null> {
  return api.delete<null>(
    `/mall/member/addresses/${encodeURIComponent(id)}`,
    undefined,
    { auth: true },
  )
}

export async function fetchCountries(): Promise<CountryConfig[]> {
  const data = await api.get<CountryConfig[] | null>('/mall/countries')
  return Array.isArray(data)
    ? data
        .filter((item): item is CountryConfig => Boolean(item && item.country))
        .map(normalizeCountry)
    : []
}

export async function fetchPoints(): Promise<PointsSummary> {
  const data = await api.get<PointsSummary | null>('/mall/member/points', undefined, {
    auth: true,
  })
  return {
    balance: num(data?.balance),
    earnedTotal: num(data?.earnedTotal),
    usedTotal: num(data?.usedTotal),
    recent: Array.isArray(data?.recent) ? data.recent.map(normalizePointsEntry) : [],
  }
}

/** 积分兑换券码；积分不足时后端返回 409（points.insufficient）。 */
export async function redeemPoints(points: number): Promise<PointsRedeemResult> {
  const data = await api.post<PointsRedeemResult>(
    '/mall/member/points/redeem',
    { points },
    { auth: true },
  )
  return {
    code: str(data?.code),
    valueMinor: num(data?.valueMinor),
    balance: num(data?.balance),
  }
}

/** 我的卡包；未领取过返回空数组。 */
export async function fetchWallet(): Promise<WalletCoupon[]> {
  const data = await api.get<WalletCoupon[] | null>('/mall/member/coupons', undefined, {
    auth: true,
  })
  return Array.isArray(data) ? data.map(normalizeWalletCoupon) : []
}

/** 领取券码；达到每人限领时后端返回 409（promo.claim_limit）。 */
export async function claimCoupon(code: string): Promise<WalletCoupon> {
  const data = await api.post<WalletCoupon>(
    '/mall/member/coupons/claim',
    { code },
    { auth: true },
  )
  return normalizeWalletCoupon(data)
}

/** 用邮件里的一次性令牌验证邮箱；无需登录态。 */
export async function verifyEmail(token: string): Promise<null> {
  return api.post<null>('/mall/member/email/verify', { token })
}

/** 重新发送验证邮件；已验证账号后端直接返回成功且不发信。 */
export async function resendEmailVerification(): Promise<null> {
  return api.post<null>('/mall/member/email/resend', undefined, { auth: true })
}

/** 申请密码重置链接；无论邮箱是否存在都返回成功（防枚举）。 */
export async function requestPasswordReset(email: string): Promise<null> {
  return api.post<null>('/mall/member/password/forgot', { email })
}

/** 用一次性令牌设置新密码；成功后所有旧登录立即失效。 */
export async function resetPassword(token: string, password: string): Promise<null> {
  return api.post<null>('/mall/member/password/reset', { token, password })
}

/** 收藏列表：商品卡片（与列表页同构，含评分/封面）。 */
export async function fetchFavorites(): Promise<Product[]> {
  const data = await api.get<Product[] | null>('/mall/member/favorites', undefined, { auth: true })
  return Array.isArray(data) ? data : []
}

/** 收藏商品 ID 集合（轻量，心形按钮选中态用）。 */
export async function fetchFavoriteIds(): Promise<string[]> {
  const data = await api.get<string[] | null>('/mall/member/favorites/ids', undefined, { auth: true })
  return Array.isArray(data) ? data : []
}

/** 收藏商品；重复收藏幂等。商品不存在/下架返回 404。 */
export async function addFavorite(productId: string): Promise<null> {
  return api.post<null>('/mall/member/favorites', { productId }, { auth: true })
}

/** 取消收藏；不存在也算成功。 */
export async function removeFavorite(productId: string): Promise<null> {
  return api.delete<null>(`/mall/member/favorites/${encodeURIComponent(productId)}`, undefined, {
    auth: true,
  })
}

/** 会员等级；等级是增强信息，接口未上线（404）时调用方整块隐藏即可。 */
export async function fetchTier(): Promise<MemberTier> {
  const data = await api.get<MemberTier | null>('/mall/member/tier', undefined, {
    auth: true,
  })
  return {
    code: str(data?.code),
    name: str(data?.name),
    discountBp: Math.max(0, num(data?.discountBp)),
    spendMinor: Math.max(0, num(data?.spendMinor)),
    nextCode: str(data?.nextCode),
    nextAtMinor: Math.max(0, num(data?.nextAtMinor)),
    // 币种是可选增强字段：后端不返回时由页面按当前市场默认币种展示。
    currency:
      typeof data?.currency === 'string' && data.currency.trim()
        ? data.currency.trim().toUpperCase()
        : undefined,
    currencyExpert:
      typeof data?.currencyExpert === 'number' && Number.isFinite(data.currencyExpert)
        ? data.currencyExpert
        : undefined,
  }
}

/** 下载本人数据（GDPR 访问权）。 */
export async function exportMyData(): Promise<void> {
  await downloadAttachment('/mall/member/me/export', 'my-data.json')
}

/** 注销账号（不可恢复，需二次确认）。 */
export async function eraseMyAccount(): Promise<void> {
  await deleteWithBody('/mall/member/me', { confirm: true })
}

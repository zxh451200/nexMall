import { api } from './request'
import type {
  Address,
  AddressInput,
  CountryConfig,
  MemberTier,
  PointsRedeemResult,
  PointsSummary,
  WalletCoupon,
} from '@/types/mall'

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeAddress(raw: Partial<Address> | null | undefined): Address {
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

function normalizeCountry(raw: Partial<CountryConfig> | null | undefined, index: number): CountryConfig {
  return {
    country: str(raw?.country) || `country-${index}`,
    mode: raw?.mode === 'free_text' ? 'free_text' : 'structured',
    postalPattern: typeof raw?.postalPattern === 'string' ? raw.postalPattern : undefined,
    phonePattern: typeof raw?.phonePattern === 'string' ? raw.phonePattern : undefined,
    required: Array.isArray(raw?.required) ? raw.required.filter((item): item is string => typeof item === 'string') : [],
    taxScheme: typeof raw?.taxScheme === 'string' ? raw.taxScheme : undefined,
    defaultLocale: typeof raw?.defaultLocale === 'string' ? raw.defaultLocale : undefined,
    rtl: typeof raw?.rtl === 'boolean' ? raw.rtl : undefined,
    codAllowed: typeof raw?.codAllowed === 'boolean' ? raw.codAllowed : undefined,
  }
}

function normalizeWallet(raw: Partial<WalletCoupon> | null | undefined): WalletCoupon {
  const states: WalletCoupon['state'][] = ['available', 'used', 'expired', 'disabled', 'not_started']
  const state = states.includes(str(raw?.state) as WalletCoupon['state'])
    ? (str(raw?.state) as WalletCoupon['state'])
    : 'expired'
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
    state,
    claimedAt: str(raw?.claimedAt),
  }
}

export async function fetchAddresses(): Promise<Address[]> {
  const data = await api.get<Address[] | null>('/mall/member/addresses', undefined, { auth: true })
  return Array.isArray(data) ? data.map(normalizeAddress) : []
}

export async function createAddress(input: AddressInput): Promise<Address> {
  return normalizeAddress(await api.post<Address>('/mall/member/addresses', input, { auth: true }))
}

export async function updateAddress(id: string, input: AddressInput): Promise<Address> {
  return normalizeAddress(
    await api.put<Address>(`/mall/member/addresses/${encodeURIComponent(id)}`, input, { auth: true }),
  )
}

export async function deleteAddress(id: string): Promise<void> {
  await api.delete<null>(`/mall/member/addresses/${encodeURIComponent(id)}`, undefined, { auth: true })
}

export async function fetchCountries(): Promise<CountryConfig[]> {
  const data = await api.get<CountryConfig[] | null>('/mall/countries')
  return Array.isArray(data)
    ? data.filter((item): item is CountryConfig => Boolean(item && item.country)).map(normalizeCountry)
    : []
}

export async function fetchPoints(): Promise<PointsSummary> {
  const data = await api.get<PointsSummary | null>('/mall/member/points', undefined, { auth: true })
  return {
    balance: num(data?.balance),
    earnedTotal: num(data?.earnedTotal),
    usedTotal: num(data?.usedTotal),
    recent: Array.isArray(data?.recent)
      ? data.recent.map((item) => ({
          delta: num(item?.delta),
          reason: str(item?.reason),
          refType: str(item?.refType),
          refId: item?.refId != null ? String(item.refId) : '',
          balanceAfter: num(item?.balanceAfter),
          createdAt: str(item?.createdAt),
        }))
      : [],
  }
}

export async function redeemPoints(points: number): Promise<PointsRedeemResult> {
  const data = await api.post<PointsRedeemResult>('/mall/member/points/redeem', { points }, { auth: true })
  return {
    code: str(data?.code),
    valueMinor: num(data?.valueMinor),
    balance: num(data?.balance),
  }
}

export async function fetchWallet(): Promise<WalletCoupon[]> {
  const data = await api.get<WalletCoupon[] | null>('/mall/member/coupons', undefined, { auth: true })
  return Array.isArray(data) ? data.map(normalizeWallet) : []
}

export async function claimCoupon(code: string): Promise<WalletCoupon> {
  return normalizeWallet(
    await api.post<WalletCoupon>('/mall/member/coupons/claim', { code }, { auth: true }),
  )
}

export async function fetchTier(): Promise<MemberTier> {
  const data = await api.get<MemberTier | null>('/mall/member/tier', undefined, { auth: true })
  return {
    code: str(data?.code),
    name: str(data?.name),
    discountBp: Math.max(0, num(data?.discountBp)),
    spendMinor: Math.max(0, num(data?.spendMinor)),
    nextCode: str(data?.nextCode),
    nextAtMinor: Math.max(0, num(data?.nextAtMinor)),
    currency: typeof data?.currency === 'string' && data.currency.trim() ? data.currency.trim().toUpperCase() : undefined,
    currencyExpert: typeof data?.currencyExpert === 'number' ? data.currencyExpert : undefined,
  }
}

export async function sendPhoneCode(phone: string): Promise<number> {
  const data = await api.post<{ cooldown?: number }>('/mall/member/phone/code', { phone }, { auth: true })
  return Math.max(0, num(data?.cooldown, 60))
}

export async function verifyPhone(phone: string, code: string): Promise<void> {
  await api.post('/mall/member/phone/verify', { phone, code }, { auth: true })
}

export async function exportMyData(): Promise<unknown> {
  return api.get<unknown>('/mall/member/me/export', undefined, { auth: true })
}

export async function eraseMyAccount(): Promise<void> {
  await api.delete<null>('/mall/member/me', { confirm: true }, { auth: true })
}

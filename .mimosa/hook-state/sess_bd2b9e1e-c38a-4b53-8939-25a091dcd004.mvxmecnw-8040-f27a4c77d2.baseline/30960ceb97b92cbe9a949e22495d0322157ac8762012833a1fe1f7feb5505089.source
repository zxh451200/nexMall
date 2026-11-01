import { useQuery } from '@tanstack/react-query'

import { fetchAddresses, fetchCountries, fetchMe, fetchPoints, fetchTier, fetchWallet } from '@/api/member'
import type { Member } from '@/types/mall'

import { FALLBACK_COUNTRIES } from './countries'
import { useMemberToken } from './session'

export const memberKeys = {
  me: (token: string | null) => ['member', token] as const,
  addresses: (token: string | null) => ['member', token, 'addresses'] as const,
  points: (token: string | null) => ['member', token, 'points'] as const,
  wallet: (token: string | null) => ['member', token, 'wallet'] as const,
  tier: (token: string | null) => ['member', token, 'tier'] as const,
  countries: ['countries'] as const,
}

/** 当前会员资料；未登录不请求。401 时请求层会清 token，页面自动回退登录表单。 */
export function useMemberQuery() {
  const token = useMemberToken()
  return useQuery({
    queryKey: memberKeys.me(token),
    queryFn: fetchMe,
    enabled: Boolean(token),
    staleTime: 60_000,
    retry: false,
  })
}

export function useAddressesQuery() {
  const token = useMemberToken()
  return useQuery({
    queryKey: memberKeys.addresses(token),
    queryFn: fetchAddresses,
    enabled: Boolean(token),
    staleTime: 15_000,
    retry: false,
  })
}

/** 积分余额与明细；后端未上线时页面展示错误态并可重试。 */
export function usePointsQuery() {
  const token = useMemberToken()
  return useQuery({
    queryKey: memberKeys.points(token),
    queryFn: fetchPoints,
    enabled: Boolean(token),
    staleTime: 30_000,
    retry: false,
  })
}

/** 会员卡包；领取后 invalidate 这个 key 即可刷新。 */
export function useWalletQuery() {
  const token = useMemberToken()
  return useQuery({
    queryKey: memberKeys.wallet(token),
    queryFn: fetchWallet,
    enabled: Boolean(token),
    staleTime: 30_000,
    retry: false,
  })
}

/**
 * 会员等级；等级是增强信息，接口 404 / 失败时组件整块隐藏，
 * 因此关闭重试，避免每次进账户页都连打三次注定失败的请求。
 */
export function useTierQuery() {
  const token = useMemberToken()
  return useQuery({
    queryKey: memberKeys.tier(token),
    queryFn: fetchTier,
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
    retry: false,
  })
}

/** 国家配置；接口不可用时退回内置兜底，地址表单与结算仍能继续。 */
export function useCountriesQuery() {
  const query = useQuery({
    queryKey: memberKeys.countries,
    queryFn: fetchCountries,
    staleTime: 5 * 60_000,
    retry: 0,
  })
  const usingFallback =
    (query.isFetched || query.isError) && (!query.data || query.data.length === 0)
  return {
    ...query,
    countries: usingFallback ? FALLBACK_COUNTRIES : (query.data ?? FALLBACK_COUNTRIES),
    usingFallback,
  }
}

export function memberDisplayName(member?: Member | null): string {
  return member?.nickname?.trim() || member?.email?.trim() || ''
}

/** 头像用首字母；Array.from 兼容非 BMP 字符。 */
export function memberInitial(member?: Member | null): string {
  const name = memberDisplayName(member)
  if (!name) return ''
  return Array.from(name)[0]?.toUpperCase() ?? ''
}

import { useSyncExternalStore } from 'react'

const ANON_TOKEN_KEY = 'mall-anon-token'
const MEMBER_TOKEN_KEY = 'mall-member-token'
const MEMBER_REFRESH_KEY = 'mall-member-refresh'

function readStoredToken(key: string): string | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(key)
    return value && value.trim() ? value : null
  } catch {
    return null
  }
}

function persistToken(key: string, token: string | null): void {
  if (typeof window === 'undefined') return
  try {
    if (token === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, token)
  } catch {
    // localStorage 不可用时仅保留内存态
  }
}

interface TokenStore {
  get: () => string | null
  set: (token: string) => void
  clear: () => void
  subscribe: (listener: () => void) => () => void
}

/**
 * 匿名购物车 token 与会员登录 token 各自独立：
 * 清会员登录态不会丢购物袋，反之亦然。
 */
function createTokenStore(key: string): TokenStore {
  let current = readStoredToken(key)
  const listeners = new Set<() => void>()

  const emit = (): void => {
    listeners.forEach((listener) => listener())
  }

  return {
    get: () => current,
    set: (token) => {
      if (!token || token === current) return
      current = token
      persistToken(key, token)
      emit()
    },
    clear: () => {
      if (current === null) return
      current = null
      persistToken(key, null)
      emit()
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

const anonStore = createTokenStore(ANON_TOKEN_KEY)
const memberStore = createTokenStore(MEMBER_TOKEN_KEY)
const memberRefreshStore = createTokenStore(MEMBER_REFRESH_KEY)

export function getAnonToken(): string | null {
  return anonStore.get()
}

export function setAnonToken(token: string): void {
  anonStore.set(token)
}

export function clearAnonToken(): void {
  anonStore.clear()
}

export function useAnonToken(): string | null {
  return useSyncExternalStore(anonStore.subscribe, anonStore.get, () => null)
}

export function getMemberToken(): string | null {
  return memberStore.get()
}

export function setMemberToken(token: string): void {
  memberStore.set(token)
}

export function clearMemberToken(): void {
  memberStore.clear()
  memberRefreshStore.clear()
}

export function getMemberRefresh(): string | null {
  return memberRefreshStore.get()
}

export function setMemberRefresh(token: string): void {
  memberRefreshStore.set(token)
}

export function useMemberToken(): string | null {
  return useSyncExternalStore(memberStore.subscribe, memberStore.get, () => null)
}

/**
 * 消费第三方快捷登录回跳的令牌 fragment（#at=..&rt=..）。
 * fragment 不会进服务器日志；消费后立刻清掉地址栏，避免刷新重复落库。
 * 返回是否消费到了新登录态（调用方可据此刷新会员信息）。
 */
export function consumeOAuthTokens(): boolean {
  if (typeof window === 'undefined') return false
  const { hash, origin, pathname, search } = window.location
  if (!hash.startsWith('#at=')) return false
  const params = new URLSearchParams(hash.slice(1))
  const at = params.get('at')
  const rt = params.get('rt')
  history.replaceState(null, '', `${origin}${pathname}${search}`)
  if (!at) return false
  setMemberToken(at)
  if (rt) setMemberRefresh(rt)
  return true
}

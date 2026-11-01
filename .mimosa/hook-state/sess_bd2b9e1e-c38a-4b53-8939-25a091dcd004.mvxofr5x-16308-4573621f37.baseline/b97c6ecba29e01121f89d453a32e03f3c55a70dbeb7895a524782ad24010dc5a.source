import { create } from 'zustand'

import { emailLogin, emailRegister, fetchMe, logoutMember, wechatLogin } from '@/services/auth'
import { platformLoginCode } from '@/services/platform'
import { clearAnonToken, clearTokens, getAccessToken, getRefreshToken, subscribeAuth } from '@/lib/tokens'
import { mergeGuestCart, resetCart } from './cart'
import type { Member } from '@/types/mall'

interface SessionState {
  member: Member | null
  authenticated: boolean
  ready: boolean
  busy: boolean
}

export const useSession = create<SessionState>()(() => ({
  member: null,
  authenticated: Boolean(getAccessToken()),
  ready: false,
  busy: false,
}))

subscribeAuth(() => {
  const authenticated = Boolean(getAccessToken())
  useSession.setState((state) => ({
    authenticated,
    member: authenticated ? state.member : null,
  }))
})

function applyAuth(member: Member): void {
  useSession.setState({ member, authenticated: true })
}

/** 静默微信登录：失败不打扰用户，仍可按游客浏览。 */
export async function silentWechatLogin(): Promise<boolean> {
  const code = await platformLoginCode()
  if (!code) return false
  useSession.setState({ busy: true })
  try {
    const auth = await wechatLogin(code)
    applyAuth(auth.member)
    await mergeGuestCart()
    return true
  } catch {
    return false
  } finally {
    useSession.setState({ busy: false })
  }
}

export async function bootSession(): Promise<void> {
  if (useSession.getState().ready) return
  try {
    if (getAccessToken()) {
      try {
        const member = await fetchMe()
        applyAuth(member)
      } catch {
        clearTokens()
      }
    }
    if (!useSession.getState().authenticated) {
      await silentWechatLogin()
    }
  } finally {
    useSession.setState({ ready: true })
  }
}

export async function signInWithWechat(): Promise<boolean> {
  const ok = await silentWechatLogin()
  if (!ok) {
    useSession.setState({ busy: false })
  }
  return ok
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  useSession.setState({ busy: true })
  try {
    const auth = await emailLogin(email.trim(), password)
    applyAuth(auth.member)
    await mergeGuestCart()
  } finally {
    useSession.setState({ busy: false })
  }
}

export async function signUpWithEmail(input: {
  email: string
  password: string
  nickname?: string
}): Promise<void> {
  useSession.setState({ busy: true })
  try {
    const auth = await emailRegister(input)
    applyAuth(auth.member)
    await mergeGuestCart()
  } finally {
    useSession.setState({ busy: false })
  }
}

export async function signOut(): Promise<void> {
  const refresh = getRefreshToken()
  try {
    await logoutMember(refresh)
  } catch {
    // 令牌可能已过期，仍然清本地登录态
  }
  clearTokens()
  clearAnonToken()
  resetCart()
  useSession.setState({ member: null, authenticated: false })
}

export async function refreshMember(): Promise<void> {
  if (!getAccessToken()) return
  try {
    applyAuth(await fetchMe())
  } catch {
    // 页面展示上次的会员信息即可
  }
}

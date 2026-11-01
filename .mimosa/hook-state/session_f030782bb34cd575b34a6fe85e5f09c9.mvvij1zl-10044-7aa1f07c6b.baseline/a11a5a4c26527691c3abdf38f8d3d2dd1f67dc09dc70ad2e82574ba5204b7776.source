import { api } from './request'
import { setTokens } from '@/lib/tokens'
import type { AuthResult, Member } from '@/types/mall'

function normalizeMember(raw: Partial<Member> | null | undefined): Member {
  return {
    id: raw?.id != null ? String(raw.id) : '',
    email: typeof raw?.email === 'string' ? raw.email : '',
    nickname: typeof raw?.nickname === 'string' ? raw.nickname : '',
    locale: typeof raw?.locale === 'string' ? raw.locale : null,
    phone: typeof raw?.phone === 'string' ? raw.phone : '',
    emailVerified: Boolean(raw?.emailVerified),
  }
}

function normalizeAuth(raw: Partial<AuthResult> | null | undefined): AuthResult {
  return {
    accessToken: typeof raw?.accessToken === 'string' ? raw.accessToken : '',
    refreshToken: typeof raw?.refreshToken === 'string' ? raw.refreshToken : '',
    member: normalizeMember(raw?.member),
  }
}

export async function wechatLogin(code: string): Promise<AuthResult> {
  const data = await api.post<AuthResult>('/mall/member/wechat/login', { code })
  const auth = normalizeAuth(data)
  setTokens(auth.accessToken, auth.refreshToken)
  return auth
}

export async function emailLogin(email: string, password: string): Promise<AuthResult> {
  const data = await api.post<AuthResult>('/mall/member/login', { email, password })
  const auth = normalizeAuth(data)
  setTokens(auth.accessToken, auth.refreshToken)
  return auth
}

export async function emailRegister(input: {
  email: string
  password: string
  nickname?: string
}): Promise<AuthResult> {
  const body: Record<string, string> = {
    email: input.email.trim(),
    password: input.password,
    locale: 'zh-CN',
  }
  const nickname = input.nickname?.trim()
  if (nickname) body.nickname = nickname
  const data = await api.post<AuthResult>('/mall/member/register', body)
  const auth = normalizeAuth(data)
  setTokens(auth.accessToken, auth.refreshToken)
  return auth
}

export async function fetchMe(): Promise<Member> {
  const data = await api.get<Member>('/mall/member/me', undefined, { auth: true })
  return normalizeMember(data)
}

export async function logoutMember(refreshToken: string | null): Promise<void> {
  await api.post<null>('/mall/member/logout', refreshToken ? { refreshToken } : undefined, { auth: true })
}

export async function resendEmailVerification(): Promise<void> {
  await api.post<null>('/mall/member/email/resend', undefined, { auth: true })
}

export async function requestPasswordReset(email: string): Promise<void> {
  await api.post<null>('/mall/member/password/forgot', { email })
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await api.post<null>('/mall/member/password/reset', { token, password })
}

export async function verifyEmail(token: string): Promise<void> {
  await api.post<null>('/mall/member/email/verify', { token })
}

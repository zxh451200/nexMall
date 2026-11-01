import Taro from '@tarojs/taro'

import { API_BASE } from '@/config'

const ACCESS_KEY = 'mall-member-token'
const REFRESH_KEY = 'mall-member-refresh'
const ANON_KEY = 'mall-anon-token'

type Listener = () => void
const listeners = new Set<Listener>()

function read(key: string): string | null {
  try {
    const value = Taro.getStorageSync<string>(key)
    return typeof value === 'string' && value.trim() ? value : null
  } catch {
    return null
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) Taro.removeStorageSync(key)
    else Taro.setStorageSync(key, value)
  } catch {
    // 存储不可用时仅保留内存态（例如隐私模式）
  }
}

function emit(): void {
  listeners.forEach((listener) => listener())
}

export function subscribeAuth(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getAccessToken(): string | null {
  return read(ACCESS_KEY)
}

export function getRefreshToken(): string | null {
  return read(REFRESH_KEY)
}

export function setTokens(accessToken: string, refreshToken: string): void {
  write(ACCESS_KEY, accessToken)
  write(REFRESH_KEY, refreshToken)
  emit()
}

export function clearTokens(): void {
  write(ACCESS_KEY, null)
  write(REFRESH_KEY, null)
  emit()
}

export function getAnonToken(): string | null {
  return read(ANON_KEY)
}

export function setAnonToken(token: string): void {
  if (!token) return
  write(ANON_KEY, token)
}

export function clearAnonToken(): void {
  write(ANON_KEY, null)
}

interface RefreshBody {
  code: number
  data?: { accessToken?: string; refreshToken?: string }
}

let refreshing: Promise<string | null> | null = null

/** 401 时单飞刷新；失败即清空登录态，避免并发请求反复打刷新接口。 */
export function refreshAccessToken(): Promise<string | null> {
  if (refreshing) return refreshing

  refreshing = (async () => {
    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      clearTokens()
      return null
    }
    try {
      const res = await Taro.request<RefreshBody>({
        url: `${API_BASE}/mall/member/refresh`,
        method: 'POST',
        timeout: 15000,
        header: { 'Content-Type': 'application/json' },
        data: { refreshToken },
      })
      if (res.statusCode === 200 && res.data?.code === 0 && res.data.data?.accessToken) {
        setTokens(res.data.data.accessToken, res.data.data.refreshToken || refreshToken)
        return res.data.data.accessToken
      }
    } catch {
      // 网络失败也按刷新失败处理，下一次请求会重新尝试
    }
    clearTokens()
    return null
  })().finally(() => {
    refreshing = null
  })

  return refreshing
}

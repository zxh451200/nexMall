import Taro from '@tarojs/taro'

import { API_BASE, LOCALE } from '@/config'
import { getAccessToken, refreshAccessToken } from '@/lib/tokens'

interface Envelope<T> {
  code: number
  message?: string
  data: T
}

export class ApiError extends Error {
  readonly code?: number
  readonly status?: number

  constructor(message: string, code?: number, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

export interface RequestOptions {
  method?: Method
  data?: unknown
  auth?: boolean
  timeout?: number
}

function headerFor(token: string | null): Record<string, string> {
  const header: Record<string, string> = {
    'Accept-Language': LOCALE,
    'Content-Type': 'application/json',
  }
  if (token) header.Authorization = `Bearer ${token}`
  return header
}

function failFrom(statusCode: number, body: Partial<Envelope<unknown>> | undefined): ApiError {
  const message = typeof body?.message === 'string' && body.message.trim()
    ? body.message.trim()
    : `请求失败（${statusCode}）`
  return new ApiError(message, typeof body?.code === 'number' ? body.code : undefined, statusCode)
}

async function send<T>(
  url: string,
  method: Method,
  data: unknown,
  token: string | null,
  timeout: number,
): Promise<Taro.request.SuccessCallbackResult<Envelope<T>>> {
  try {
    return await Taro.request<Envelope<T>>({
      url,
      method,
      data,
      timeout,
      header: headerFor(token),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    if (/timeout/i.test(message)) {
      throw new ApiError('请求超时，请重试')
    }
    throw new ApiError('网络异常，请检查网络后重试')
  }
}

/** 统一信封、鉴权与 401 单飞刷新；页面只关心 data。 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = /^https?:\/\//i.test(path) ? path : `${API_BASE}${path}`
  const method = options.method || 'GET'
  const timeout = options.timeout ?? 20000

  let token = options.auth ? getAccessToken() : null
  let res = await send<T>(url, method, options.data, token, timeout)

  if (res.statusCode === 401 && options.auth) {
    const next = await refreshAccessToken()
    if (next) {
      token = next
      res = await send<T>(url, method, options.data, token, timeout)
    }
  }

  const body = res.data
  if (res.statusCode >= 400 || !body || typeof body.code !== 'number') {
    throw failFrom(res.statusCode, body)
  }
  if (body.code !== 0) {
    throw new ApiError(body.message?.trim() || '请求失败', body.code, res.statusCode)
  }
  return body.data
}

export const api = {
  get<T>(path: string, data?: unknown, options: Omit<RequestOptions, 'method' | 'data'> = {}) {
    return request<T>(path, { ...options, method: 'GET', data })
  },
  post<T>(path: string, data?: unknown, options: Omit<RequestOptions, 'method' | 'data'> = {}) {
    return request<T>(path, { ...options, method: 'POST', data })
  },
  put<T>(path: string, data?: unknown, options: Omit<RequestOptions, 'method' | 'data'> = {}) {
    return request<T>(path, { ...options, method: 'PUT', data })
  },
  delete<T>(path: string, data?: unknown, options: Omit<RequestOptions, 'method' | 'data'> = {}) {
    return request<T>(path, { ...options, method: 'DELETE', data })
  },
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return '操作失败，请稍后重试'
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.code === 404)
}

export function isRateLimited(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 429 || error.code === 429)
}

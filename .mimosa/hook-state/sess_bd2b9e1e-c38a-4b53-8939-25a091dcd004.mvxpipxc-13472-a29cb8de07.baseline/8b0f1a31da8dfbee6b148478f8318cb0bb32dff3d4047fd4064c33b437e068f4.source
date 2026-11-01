import axios, { type AxiosRequestConfig } from 'axios'

import { getLocale, t } from '@/i18n'

import { clearMemberToken, getMemberToken } from './session'

const baseURL = (import.meta.env.VITE_API_BASE?.trim() || '/api/v1').replace(/\/+$/, '')

/** 后端 API 根地址（相对路径）；构造需要整页跳转的 OAuth start 链接时使用。 */
export const API_BASE = baseURL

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

interface Envelope<T> {
  code: number
  message?: string
  data: T
}

function unwrap<T>(body: Envelope<T>): T {
  if (!body || typeof body.code !== 'number') {
    throw new ApiError(t('api.badResponse'))
  }
  if (body.code !== 0) {
    throw new ApiError(body.message?.trim() || t('api.requestFailed'), body.code)
  }
  return body.data
}

const http = axios.create({
  baseURL,
  timeout: 20000,
  headers: { Accept: 'application/json' },
})

interface RequestOptions {
  /** 附带会员 Bearer token；收到 401 时清掉本地登录态并回退为未登录。 */
  auth?: boolean
}

async function request<T>(config: AxiosRequestConfig, options: RequestOptions = {}): Promise<T> {
  const headers: AxiosRequestConfig['headers'] = { ...config.headers }
  // 让后端错误文案跟随当前界面语言（core/middleware 的 I18n 读取该头）。
  headers['Accept-Language'] = getLocale()
  if (options.auth) {
    const token = getMemberToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  try {
    const response = await http.request<Envelope<T>>({ ...config, headers })
    return unwrap(response.data)
  } catch (error) {
    const unauthorized = (status?: number, code?: number): boolean =>
      status === 401 || code === 401

    if (error instanceof ApiError) {
      if (options.auth && unauthorized(error.status, error.code)) clearMemberToken()
      throw error
    }
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      if (options.auth && status === 401) clearMemberToken()
      const body = error.response?.data as Partial<Envelope<unknown>> | undefined
      if (body && typeof body.message === 'string' && body.message.trim()) {
        throw new ApiError(
          body.message,
          typeof body.code === 'number' ? body.code : undefined,
          status,
        )
      }
      if (error.code === 'ECONNABORTED') {
        throw new ApiError(t('api.timeout'))
      }
      throw new ApiError(t('api.network'), undefined, status)
    }
    throw new ApiError(error instanceof Error ? error.message : t('api.unknown'))
  }
}

export const api = {
  get<T>(url: string, params?: Record<string, unknown>, options?: RequestOptions): Promise<T> {
    return request<T>({ method: 'GET', url, params }, options)
  },
  post<T>(url: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>({ method: 'POST', url, data }, options)
  },
  put<T>(url: string, data?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>({ method: 'PUT', url, data }, options)
  },
  delete<T>(url: string, params?: Record<string, unknown>, options?: RequestOptions): Promise<T> {
    return request<T>({ method: 'DELETE', url, params }, options)
  },
}

function saveBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 带会员令牌下载附件（数据导出等）。 */
export async function downloadAttachment(url: string, fallbackName: string): Promise<void> {
  const headers: Record<string, string> = { 'Accept-Language': getLocale() }
  const token = getMemberToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await http.get<unknown>(url, { responseType: 'blob', headers })
  const blob =
    res.data instanceof Blob ? res.data : new Blob([String(res.data)])
  const disposition = String(res.headers?.['content-disposition'] ?? '')
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)
  saveBlob(match?.[1]?.trim() || fallbackName, blob)
}

/** DELETE 需要 JSON body（axios 的 delete 不带 data），用于注销等动作。 */
export async function deleteWithBody(url: string, body: unknown): Promise<void> {
  const headers: Record<string, string> = { 'Accept-Language': getLocale() }
  const token = getMemberToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await http.delete<Envelope<null>>(url, { data: body, headers })
  unwrap(res.data)
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return t('api.unknown')
}

/** 404 常见于“内容未配置”，页面据此展示占位而不是错误态。 */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.code === 404)
}

/** 429 为公开查询接口的限流拒绝，页面据此展示「请求过于频繁」。 */
export function isRateLimited(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 429 || error.code === 429)
}

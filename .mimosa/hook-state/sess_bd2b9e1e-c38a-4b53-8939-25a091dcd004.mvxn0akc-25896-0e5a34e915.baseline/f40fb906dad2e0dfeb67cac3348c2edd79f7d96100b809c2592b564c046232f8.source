import Taro from '@tarojs/taro'

import { API_BASE } from '@/config'
import { getAccessToken } from '@/lib/tokens'

const ANON_KEY = 'mall-mini-anon-id'
const MAX_BATCH = 10
const FLUSH_AFTER_MS = 1500

export type AnalyticsEventName =
  | 'page_view'
  | 'product_view'
  | 'add_to_cart'
  | 'begin_checkout'
  | 'purchase'
  | 'search'

interface TrackPayload {
  path?: string
  productId?: string
  skuId?: string
  groupId?: string
  props?: Record<string, unknown>
}

const ALLOWED: ReadonlySet<string> = new Set([
  'page_view',
  'product_view',
  'add_to_cart',
  'begin_checkout',
  'purchase',
  'search',
])

let queue: Array<Record<string, unknown>> = []
let timer: ReturnType<typeof setTimeout> | undefined

function anonId(): string {
  try {
    const existing = Taro.getStorageSync<string>(ANON_KEY)
    if (typeof existing === 'string' && existing) return existing
    const value = `mini-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    Taro.setStorageSync(ANON_KEY, value)
    return value
  } catch {
    return ''
  }
}

export function flushAnalytics(): void {
  if (queue.length === 0) return
  const events = queue.splice(0, MAX_BATCH).map((event) => ({ ...event, anonId: anonId() }))
  const token = getAccessToken()
  void Taro.request({
    url: `${API_BASE}/mall/events`,
    method: 'POST',
    data: { events },
    header: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).catch(() => undefined)
}

/** 唯一埋点入口：白名单事件、失败不打扰用户；会员令牌可选。 */
export function track(name: AnalyticsEventName, payload: TrackPayload = {}): void {
  if (!ALLOWED.has(name)) return
  queue.push({
    name,
    path: payload.path ?? '',
    ...(payload.productId ? { productId: payload.productId } : {}),
    ...(payload.skuId ? { skuId: payload.skuId } : {}),
    ...(payload.groupId ? { groupId: payload.groupId } : {}),
    ...(payload.props ? { props: payload.props } : {}),
  })
  if (queue.length >= MAX_BATCH) {
    if (timer) clearTimeout(timer)
    timer = undefined
    flushAnalytics()
    return
  }
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = undefined
    flushAnalytics()
  }, FLUSH_AFTER_MS)
}

export function trackPageView(path: string): void {
  track('page_view', { path })
}

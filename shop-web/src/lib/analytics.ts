import { hasAnalyticsConsent } from './consent'

const ENDPOINT = '/api/v1/mall/events'
const ANON_KEY = 'mall-anon-id'
const MAX_PROPS = 4096
const FLUSH_AFTER_MS = 1500
const MAX_BATCH = 10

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
let timer: number | undefined

function anonId(): string {
  try {
    const existing = window.localStorage.getItem(ANON_KEY)
    if (existing) return existing
    const value =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `anon-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    window.localStorage.setItem(ANON_KEY, value)
    return value
  } catch {
    return 'anon-unknown'
  }
}

function serializeProps(props: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!props) return undefined
  const text = JSON.stringify(props)
  if (text.length > MAX_PROPS) return undefined
  return props
}

/**
 * 发送队列。未同意分析 Cookie 时清空队列，绝不上报。
 * 使用 keepalive + sendBeacon 兜底，避免页面跳转丢事件。
 */
export function flushAnalytics(useBeacon = false): void {
  if (typeof window === 'undefined') return
  if (!hasAnalyticsConsent()) {
    queue = []
    return
  }
  if (queue.length === 0) return
  const events = queue.splice(0, MAX_BATCH).map((event) => ({
    ...event,
    anonId: anonId(),
  }))
  const body = JSON.stringify({ events })
  if (useBeacon && typeof navigator.sendBeacon === 'function') {
    navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }))
    return
  }
  void fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => undefined)
}

/** 唯一埋点入口：只接受白名单事件，且用户必须已同意分析 Cookie。 */
export function track(name: AnalyticsEventName, payload: TrackPayload = {}): void {
  if (typeof window === 'undefined') return
  if (!hasAnalyticsConsent() || !ALLOWED.has(name)) return
  queue.push({
    name,
    path: payload.path ?? window.location.pathname,
    ...(payload.productId ? { productId: payload.productId } : {}),
    ...(payload.skuId ? { skuId: payload.skuId } : {}),
    ...(payload.groupId ? { groupId: payload.groupId } : {}),
    ...(payload.props ? { props: serializeProps(payload.props) } : {}),
  })
  if (queue.length >= MAX_BATCH) {
    if (timer) window.clearTimeout(timer)
    flushAnalytics()
    return
  }
  if (timer) window.clearTimeout(timer)
  timer = window.setTimeout(() => flushAnalytics(), FLUSH_AFTER_MS)
}

export function trackPageView(): void {
  track('page_view')
}

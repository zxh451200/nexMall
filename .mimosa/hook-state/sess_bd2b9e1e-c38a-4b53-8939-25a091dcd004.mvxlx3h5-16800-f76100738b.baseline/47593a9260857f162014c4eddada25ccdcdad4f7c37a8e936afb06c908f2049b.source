import { useMemo, useSyncExternalStore } from 'react'

import arSA from './ar-SA'
import enUS from './en-US'
import zhCN, { type MessageKey } from './zh-CN'

export type Locale = 'zh-CN' | 'en-US' | 'ar-SA'
export type Direction = 'ltr' | 'rtl'

const DEFAULT_LOCALE: Locale = 'zh-CN'
const STORAGE_KEY = 'mall-locale'

const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = {
  'zh-CN': zhCN,
  'en-US': enUS,
  'ar-SA': arSA,
}

export const LOCALES: ReadonlyArray<{ value: Locale; labelKey: MessageKey }> = [
  { value: 'zh-CN', labelKey: 'locale.zh-CN' },
  { value: 'en-US', labelKey: 'locale.en-US' },
  { value: 'ar-SA', labelKey: 'locale.ar-SA' },
]

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((item) => item.value === value)
}

/** 把任意 BCP 47 标签按前缀匹配到受支持语言（zh-Hans → zh-CN，ar-EG → ar-SA）。 */
function matchLocale(tag: string | null | undefined): Locale | null {
  if (!tag) return null
  const normalized = tag.trim().replace(/_/g, '-').toLowerCase()
  if (!normalized) return null
  const exact = LOCALES.find((item) => item.value.toLowerCase() === normalized)
  if (exact) return exact.value
  const prefix = normalized.split('-')[0]
  if (prefix === 'zh') return 'zh-CN'
  if (prefix === 'en') return 'en-US'
  if (prefix === 'ar') return 'ar-SA'
  return null
}

function readUrlLocale(): Locale | null {
  if (typeof window === 'undefined') return null
  try {
    return matchLocale(new URLSearchParams(window.location.search).get('lang'))
  } catch {
    return null
  }
}

function readStoredLocale(): Locale | null {
  if (typeof window === 'undefined') return null
  try {
    return matchLocale(window.localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

function persistLocale(locale: Locale): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // localStorage 不可用时仅保留内存态
  }
}

function readBrowserLocale(): Locale | null {
  if (typeof navigator === 'undefined') return null
  const primary = matchLocale(navigator.language)
  if (primary) return primary
  const preferred = Array.isArray(navigator.languages) ? navigator.languages : []
  for (const item of preferred) {
    const matched = matchLocale(item)
    if (matched) return matched
  }
  return null
}

/** 优先级：URL ?lang= > localStorage > navigator.language 前缀 > zh-CN。 */
function detectLocale(): Locale {
  return readUrlLocale() ?? readStoredLocale() ?? readBrowserLocale() ?? DEFAULT_LOCALE
}

export function getLocale(): Locale {
  return current
}

export function getDir(locale: Locale = current): Direction {
  return locale === 'ar-SA' ? 'rtl' : 'ltr'
}

function applyDocument(locale: Locale): void {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale
  document.documentElement.dir = getDir(locale)
}

/** 如果地址栏已经带 ?lang=，切换语言时同步改写它，避免刷新后又被旧参数拉回去。 */
function syncUrlLocale(locale: Locale): void {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('lang')) return
    if (url.searchParams.get('lang') === locale) return
    url.searchParams.set('lang', locale)
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    )
  } catch {
    // 地址不可写时只保留内存态
  }
}

let current: Locale = detectLocale()
const listeners = new Set<() => void>()

// 从 ?lang= 进入时顺手落盘：站内跳转会丢掉查询串，刷新后仍能保持该语言。
if (readUrlLocale()) persistLocale(current)

applyDocument(current)

export function setLocale(locale: Locale): void {
  if (!isLocale(locale)) return
  const changed = locale !== current
  current = locale
  persistLocale(locale)
  applyDocument(locale)
  syncUrlLocale(locale)
  if (changed) listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * 取当前语言的文案。`{name}` 占位符由 vars 替换，缺失时原样保留。
 * 非 React 代码（请求层、格式化函数）直接调用即可；组件里用 useI18n() 以获得重渲染。
 */
export function t(key: MessageKey, vars?: Record<string, string | number>): string {
  const template = DICTIONARIES[current][key] ?? zhCN[key] ?? key
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match,
  )
}

export interface I18n {
  locale: Locale
  dir: Direction
  setLocale: (locale: Locale) => void
  t: typeof t
}

export function useI18n(): I18n {
  const locale = useSyncExternalStore(subscribe, getLocale, () => DEFAULT_LOCALE)
  return useMemo(
    () => ({ locale, dir: getDir(locale), setLocale, t }),
    [locale],
  )
}

export type { MessageKey }

const CONSENT_KEY = 'mall-cookie-consent'

export type ConsentChoice = 'all' | 'necessary'

/** 读取本站同意记录；null 表示尚未选择（需要展示横幅）。 */
export function readConsent(): ConsentChoice | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(CONSENT_KEY)
    return value === 'all' || value === 'necessary' ? value : null
  } catch {
    return null
  }
}

export function writeConsent(choice: ConsentChoice): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CONSENT_KEY, choice)
  } catch {
    // 隐私模式下无法持久化：本次会话按选择生效
  }
  window.dispatchEvent(new CustomEvent('mall:cookie-consent', { detail: choice }))
}

/**
 * 分析类埋点的唯一闸门：只有用户选择「接受全部」才允许上报。
 * 新增埋点组件时不要绕过这个函数。
 */
export function hasAnalyticsConsent(): boolean {
  return readConsent() === 'all'
}

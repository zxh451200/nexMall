import { getLocale, type Locale } from '@/i18n'

function expertOf(currencyExpert: number): number {
  return Number.isFinite(currencyExpert)
    ? Math.min(Math.max(Math.trunc(currencyExpert), 0), 4)
    : 2
}

/**
 * 金额从最小货币单位（int64 minor units）换算为展示字符串。
 * 例：1200 / 10^2，按当前语言输出 ¥12.00 / $12.00。
 * 不传 locale 时读取 i18n 当前语言，避免每个调用点各拿一份状态。
 */
export function formatMoney(
  minor: number,
  currency: string,
  currencyExpert: number,
  locale: Locale = getLocale(),
): string {
  const expert = expertOf(currencyExpert)
  const amount = (Number(minor) || 0) / 10 ** expert
  const code = (currency || 'CNY').toUpperCase()

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
    }).format(amount)
  } catch {
    return `${code} ${amount.toFixed(expert)}`
  }
}

/** 数量、页码等普通数字，跟随当前语言（ar-SA 默认使用阿拉伯-印度数字）。 */
export function formatNumber(value: number, locale: Locale = getLocale()): string {
  const safe = Number.isFinite(value) ? value : 0
  try {
    return new Intl.NumberFormat(locale).format(safe)
  } catch {
    return String(safe)
  }
}

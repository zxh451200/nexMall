import { getLocale, type Locale } from '@/i18n'

const DEFAULT_OPTIONS: Intl.DateTimeFormatOptions = {
  dateStyle: 'medium',
  timeStyle: 'short',
  // 固定公历：不同引擎对 ar-SA 的默认历法（伊斯兰历/公历）不一致，
  // 订单时间需要跨语言可对照；要伊斯兰历可显式传 { calendar: 'islamic-umalqura' }。
  calendar: 'gregory',
}

/** 日期时间按当前语言格式化（月名、数字随语言，历法固定公历）。 */
export function formatDateTime(
  value: Date | string | number,
  locale: Locale = getLocale(),
  options: Intl.DateTimeFormatOptions = DEFAULT_OPTIONS,
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat(locale, options).format(date)
  } catch {
    return date.toISOString()
  }
}

const SYMBOLS: Record<string, string> = {
  CNY: '¥',
  USD: '$',
  EUR: '€',
  SAR: '﷼',
  AED: 'د.إ',
  GBP: '£',
  JPY: '¥',
  KRW: '₩',
}

function exponentOf(value: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(Math.trunc(value), 0), 4) : 2
}

function groupDigits(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** minor units → 展示金额；不依赖 Intl（部分安卓小程序 JSCore 没有完整 Intl）。 */
export function formatMoney(minor: number, currency: string, currencyExpert: number): string {
  const expert = exponentOf(currencyExpert)
  const code = (currency || 'CNY').toUpperCase()
  const symbol = SYMBOLS[code] || `${code} `
  const safe = Number.isFinite(minor) ? Math.trunc(minor) : 0
  const abs = Math.abs(safe)
  const base = 10 ** expert
  const whole = Math.floor(abs / base)
  const frac = abs % base
  const fracText = expert > 0 ? `.${String(frac).padStart(expert, '0')}` : ''
  return `${safe < 0 ? '-' : ''}${symbol}${groupDigits(whole)}${fracText}`
}

/** 券面额：fixed 是 minor，percent 是百分比（如 12 表示 12%）。 */
export function formatCouponValue(
  type: 'fixed' | 'percent',
  value: number,
  currency: string,
  currencyExpert: number,
): string {
  if (type === 'percent') return `${value}%`
  return formatMoney(value, currency, currencyExpert)
}

/** 等级折扣（basis points，1000bp = 10%）。 */
export function formatDiscountBp(bp: number): string {
  const value = Number.isFinite(bp) ? Math.max(0, bp) / 100 : 0
  return Number.isInteger(value) ? `${value}%` : `${value.toFixed(1)}%`
}

export function percentOf(part: number, total: number): number {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0
  return Math.min(100, Math.max(0, Math.round((part / total) * 100)))
}

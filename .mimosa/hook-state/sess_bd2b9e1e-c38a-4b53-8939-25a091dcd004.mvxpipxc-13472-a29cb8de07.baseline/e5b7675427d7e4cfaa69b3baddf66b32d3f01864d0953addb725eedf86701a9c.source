/** 结算页共用格式化工具：金额一律按最小货币单位 + currencyExpert 换算，日期用 Intl。 */

export function formatMoney(
  minor: number | null | undefined,
  currency: string | null | undefined,
  expert: number | null | undefined,
  lang?: string,
) {
  const raw =
    typeof expert === 'number' && Number.isFinite(expert) && expert >= 0 ? Math.trunc(expert) : 2
  // Intl 最多支持 20 位小数；后端字段异常时也不要让整页崩溃。
  const exp = Math.min(20, raw)
  const value = (minor ?? 0) / 10 ** exp
  const code = (currency || 'USD').toUpperCase()
  try {
    return new Intl.NumberFormat(lang, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: exp,
      maximumFractionDigits: exp,
    }).format(value)
  } catch {
    return `${value.toFixed(exp)} ${code}`
  }
}

/** 佣金规则不返回 currencyExpert：按币种默认小数位推导（JPY 0、USD 2、KWD 3）。 */
export function currencyExpertOf(currency: string | null | undefined) {
  const code = (currency || 'USD').toUpperCase()
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions()
      .maximumFractionDigits
  } catch {
    return 2
  }
}

/** 基点 → 百分比文本（500 → 5%）。 */
export function formatBp(bp: number | null | undefined, lang?: string) {
  return new Intl.NumberFormat(lang, { style: 'percent', maximumFractionDigits: 2 }).format(
    (bp ?? 0) / 10000,
  )
}

/** 百分比输入 → 基点；非法输入返回 null。 */
export function parsePercentToBp(input: string): number | null {
  const raw = input.trim()
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(raw)) return null
  const percent = Number(raw)
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) return null
  return Math.round(percent * 100)
}

/** 基点 → 百分比输入框值（1250 → '12.5'）。 */
export function bpToPercentInput(bp: number | null | undefined) {
  if (bp === null || bp === undefined || !Number.isFinite(bp)) return '0'
  return String(bp / 100)
}

/** 'YYYY-MM-DD' 按本地日历展示，避免 UTC 解析导致跨天。 */
export function formatDateOnly(value: string | null | undefined, lang?: string) {
  if (!value) return '-'
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  if (!match) return value
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium' }).format(date)
}

export function formatDateTime(value: string | null | undefined, lang?: string) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

/** 'YYYY-MM-DD' → 自 1970-01-01 起的天数；非法返回 null（用于跨度校验）。 */
export function dayNumber(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return Number.isNaN(utc) ? null : Math.round(utc / 86400000)
}

export type SettlementBadgeVariant = 'secondary' | 'info' | 'success' | 'outline'

export function settlementStatusVariant(status: string): SettlementBadgeVariant {
  if (status === 'draft') return 'secondary'
  if (status === 'confirmed') return 'info'
  if (status === 'paid') return 'success'
  return 'outline'
}

export function canConfirmSettlement(status: string) {
  return status !== 'confirmed' && status !== 'paid'
}

export function canPaySettlement(status: string) {
  return status === 'confirmed'
}

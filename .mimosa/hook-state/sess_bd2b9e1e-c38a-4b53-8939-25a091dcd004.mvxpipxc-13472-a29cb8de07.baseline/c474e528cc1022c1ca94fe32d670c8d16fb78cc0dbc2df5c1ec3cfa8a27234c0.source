import type { CountryConfig } from '@/types/mall'

/**
 * `/mall/countries` 不可用时的兜底；只放常见国家，不填不确定的校验正则，
 * 避免用前端规则误拦用户输入。结构与后端 CountryConfig 一致。
 */
export const FALLBACK_COUNTRIES: CountryConfig[] = [
  { country: 'CN', mode: 'structured', required: ['country', 'locality', 'street1', 'phone'], taxScheme: 'vat', defaultLocale: 'zh-CN', rtl: false, codAllowed: true },
  { country: 'US', mode: 'structured', postalPattern: '^\\d{5}(-\\d{4})?$', required: ['country', 'region1', 'locality', 'postalCode', 'street1', 'phone'], taxScheme: 'sales_tax', defaultLocale: 'en-US', rtl: false, codAllowed: true },
  { country: 'DE', mode: 'structured', postalPattern: '^\\d{5}$', required: ['country', 'postalCode', 'locality', 'street1', 'phone'], taxScheme: 'vat', defaultLocale: 'de-DE', rtl: false, codAllowed: true },
  { country: 'FR', mode: 'structured', postalPattern: '^\\d{5}$', required: ['country', 'postalCode', 'locality', 'street1', 'phone'], taxScheme: 'vat', defaultLocale: 'fr-FR', rtl: false, codAllowed: true },
  { country: 'GB', mode: 'structured', required: ['country', 'postalCode', 'locality', 'street1', 'phone'], taxScheme: 'vat', defaultLocale: 'en-GB', rtl: false, codAllowed: true },
  { country: 'SA', mode: 'free_text', required: ['country', 'freeText', 'phone'], taxScheme: 'vat', defaultLocale: 'ar-SA', rtl: true, codAllowed: true },
  { country: 'AE', mode: 'free_text', required: ['country', 'freeText', 'phone'], taxScheme: 'vat', defaultLocale: 'ar-AE', rtl: true, codAllowed: true },
]

const NAMES: Record<string, string> = {
  CN: '中国',
  US: '美国',
  DE: '德国',
  FR: '法国',
  GB: '英国',
  SA: '沙特阿拉伯',
  AE: '阿联酋',
  JP: '日本',
  KR: '韩国',
  SG: '新加坡',
  AU: '澳大利亚',
  CA: '加拿大',
  IT: '意大利',
  ES: '西班牙',
  NL: '荷兰',
}

export function countryLabel(code: string): string {
  const normalized = (code || '').trim().toUpperCase()
  if (!normalized) return ''
  const name = NAMES[normalized]
  return name ? `${name} (${normalized})` : normalized
}

export function findCountry(list: CountryConfig[], code: string): CountryConfig | undefined {
  const normalized = (code || '').trim().toUpperCase()
  return list.find((item) => item.country.trim().toUpperCase() === normalized)
}

export function ensureCountry(list: CountryConfig[], code: string): CountryConfig[] {
  const normalized = (code || '').trim().toUpperCase()
  if (!normalized || findCountry(list, normalized)) return list
  return [...list, { country: normalized, mode: 'structured', required: [] }]
}

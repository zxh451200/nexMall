import type { Locale } from '@/i18n'
import type { CountryConfig, Market } from '@/types/mall'

export const MARKETS: readonly Market[] = ['US', 'CN', 'EU', 'SA']

/** 切换市场时的默认国家；EU 取德国作为代表，用户可再改。 */
export const MARKET_DEFAULT_COUNTRY: Record<Market, string> = {
  US: 'US',
  CN: 'CN',
  EU: 'DE',
  SA: 'SA',
}

/**
 * 各市场的基准币种，与后端 pricing 种子的 `BaseCurrency` 一致。
 * 仅用于接口没带币种的展示兜底（如会员等级的累计消费）。
 */
export const MARKET_CURRENCY: Record<Market, string> = {
  US: 'USD',
  CN: 'CNY',
  EU: 'EUR',
  SA: 'SAR',
}

/**
 * `/mall/countries` 不可用时的兜底配置。
 * 只放三档市场最常用的国家，且不填不确定的校验正则，避免误拦用户输入。
 */
export const FALLBACK_COUNTRIES: CountryConfig[] = [
  {
    country: 'US',
    mode: 'structured',
    postalPattern: '^\\d{5}(-\\d{4})?$',
    required: ['country', 'region1', 'locality', 'postalCode', 'street1', 'phone'],
    taxScheme: 'sales_tax',
    defaultLocale: 'en-US',
    rtl: false,
    codAllowed: true,
  },
  {
    country: 'SA',
    mode: 'free_text',
    required: ['country', 'freeText', 'phone'],
    taxScheme: 'vat',
    defaultLocale: 'ar-SA',
    rtl: true,
    codAllowed: true,
  },
  {
    country: 'DE',
    mode: 'structured',
    postalPattern: '^\\d{5}$',
    required: ['country', 'postalCode', 'locality', 'street1', 'phone'],
    taxScheme: 'vat',
    defaultLocale: 'de-DE',
    rtl: false,
    codAllowed: true,
  },
  {
    country: 'FR',
    mode: 'structured',
    postalPattern: '^\\d{5}$',
    required: ['country', 'postalCode', 'locality', 'street1', 'phone'],
    taxScheme: 'vat',
    defaultLocale: 'fr-FR',
    rtl: false,
    codAllowed: true,
  },
  {
    country: 'GB',
    mode: 'structured',
    required: ['country', 'postalCode', 'locality', 'street1', 'phone'],
    taxScheme: 'vat',
    defaultLocale: 'en-GB',
    rtl: false,
    codAllowed: true,
  },
]

const displayNamesCache = new Map<string, Intl.DisplayNames | null>()

function displayNames(locale: Locale): Intl.DisplayNames | null {
  try {
    const cached = displayNamesCache.get(locale)
    if (cached !== undefined) return cached
    const names = new Intl.DisplayNames([locale], { type: 'region' })
    displayNamesCache.set(locale, names)
    return names
  } catch {
    displayNamesCache.set(locale, null)
    return null
  }
}

/** 国家代码 → 当前语言的国家名；Intl 不支持时退回代码本身。 */
export function countryName(code: string, locale: Locale): string {
  const normalized = (code || '').trim().toUpperCase()
  if (!normalized) return ''
  const names = displayNames(locale)
  if (!names) return normalized
  try {
    return names.of(normalized) || normalized
  } catch {
    return normalized
  }
}

export function countryOptionLabel(code: string, locale: Locale): string {
  const name = countryName(code, locale)
  return name === code ? code : `${name} (${code})`
}

export function findCountry(
  countries: readonly CountryConfig[],
  code: string,
): CountryConfig | undefined {
  const normalized = (code || '').trim().toUpperCase()
  return countries.find((item) => item.country.trim().toUpperCase() === normalized)
}

/** 保证当前选中的国家在选项里，避免后端列表缺项时 select 显示空白。 */
export function ensureCountryOption(
  countries: readonly CountryConfig[],
  code: string,
): CountryConfig[] {
  const list = [...countries]
  if (!code || findCountry(list, code)) return list
  return [...list, { country: code, mode: 'structured', required: [] }]
}

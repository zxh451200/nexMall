import Taro from '@tarojs/taro'
import { create } from 'zustand'

const MARKET_KEY = 'mall-market'

export type Market = 'CN' | 'US' | 'EU' | 'SA'

export interface MarketOption {
  code: Market
  label: string
  currency: string
  country: string
}

export const MARKETS: MarketOption[] = [
  { code: 'CN', label: '中国大陆', currency: 'CNY', country: 'CN' },
  { code: 'US', label: '美国', currency: 'USD', country: 'US' },
  { code: 'EU', label: '欧盟', currency: 'EUR', country: 'DE' },
  { code: 'SA', label: '沙特', currency: 'SAR', country: 'SA' },
]

export function marketOption(code: Market): MarketOption {
  return MARKETS.find((item) => item.code === code) ?? MARKETS[0]
}

export function isMarket(value: unknown): value is Market {
  return typeof value === 'string' && MARKETS.some((item) => item.code === value)
}

function readMarket(): Market {
  try {
    const value = Taro.getStorageSync<string>(MARKET_KEY)
    return isMarket(value) ? value : 'CN'
  } catch {
    return 'CN'
  }
}

let current: Market = readMarket()

export function getMarket(): Market {
  return current
}

export function setMarket(market: Market): void {
  if (!isMarket(market) || market === current) return
  current = market
  try {
    Taro.setStorageSync(MARKET_KEY, market)
  } catch {
    // 存储不可用时只保留内存态
  }
  usePrefs.setState({ market })
}

export const usePrefs = create<{ market: Market }>()(() => ({ market: current }))

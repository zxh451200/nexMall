import { useSyncExternalStore } from 'react'

import type { Market } from '@/types/mall'

const MARKET_KEY = 'mall-market'
const DEFAULT_MARKET: Market = 'US'
const SUPPORTED: readonly Market[] = ['US', 'CN', 'EU', 'SA']

function isMarket(value: unknown): value is Market {
  return typeof value === 'string' && SUPPORTED.includes(value as Market)
}

function readStoredMarket(): Market {
  if (typeof window === 'undefined') return DEFAULT_MARKET
  try {
    const value = window.localStorage.getItem(MARKET_KEY)
    return isMarket(value) ? value : DEFAULT_MARKET
  } catch {
    return DEFAULT_MARKET
  }
}

function persistMarket(market: Market): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(MARKET_KEY, market)
  } catch {
    // localStorage 不可用时仅保留内存态
  }
}

let current: Market = readStoredMarket()
const listeners = new Set<() => void>()

function emit(): void {
  listeners.forEach((listener) => listener())
}

/** 当前市场：结算页选择后落盘，首页 Banner 等无状态区块共用。 */
export function getMarket(): Market {
  return current
}

export function setMarket(market: Market): void {
  if (!isMarket(market) || market === current) return
  current = market
  persistMarket(market)
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useMarket(): Market {
  return useSyncExternalStore(subscribe, getMarket, () => DEFAULT_MARKET)
}

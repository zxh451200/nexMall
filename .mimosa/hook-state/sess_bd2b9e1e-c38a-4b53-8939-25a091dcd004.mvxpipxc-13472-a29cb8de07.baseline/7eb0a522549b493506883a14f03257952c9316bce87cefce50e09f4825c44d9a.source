import { useSyncExternalStore } from 'react'

import type { Product } from '@/types/mall'

const KEY = 'mall-recently-viewed'
const MAX = 8

type Snapshot = Product[]

let cache: Snapshot | null = null
const listeners = new Set<() => void>()

function read(): Snapshot {
  if (cache) return cache
  if (typeof window === 'undefined') return []
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    cache = Array.isArray(raw)
      ? raw.filter((item): item is Product => Boolean(item?.id && item?.title)).slice(0, MAX)
      : []
  } catch {
    cache = []
  }
  return cache
}

function emit(): void {
  cache = null
  listeners.forEach((listener) => listener())
}

export function recordRecentlyViewed(product: Product): void {
  if (typeof window === 'undefined' || !product?.id) return
  const snapshot: Product = {
    id: product.id,
    shopTid: product.shopTid,
    title: product.title,
    status: product.status,
    categoryId: product.categoryId,
    cover: product.cover,
    baseAmount: product.baseAmount,
    currency: product.currency,
    currencyExpert: product.currencyExpert,
    shopName: product.shopName,
    rating: product.rating,
    reviewCount: product.reviewCount,
  }
  const next = [snapshot, ...read().filter((item) => item.id !== product.id)].slice(0, MAX)
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // 存储不可用时只影响本页
  }
  emit()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useRecentlyViewed(): Snapshot {
  return useSyncExternalStore(subscribe, read, () => [])
}

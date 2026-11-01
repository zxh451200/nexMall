import Taro from '@tarojs/taro'

import type { Product } from '@/types/mall'

const KEY = 'mall-recently-viewed'
const MAX = 8

function snapshot(product: Product): Product {
  return {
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
    shopHandle: product.shopHandle,
  }
}

export function loadRecentlyViewed(): Product[] {
  try {
    const raw = Taro.getStorageSync(KEY)
    const list = Array.isArray(raw) ? raw : []
    return list.filter((item): item is Product => Boolean(item?.id && item?.title)).slice(0, MAX)
  } catch {
    return []
  }
}

export function recordRecentlyViewed(product: Product): void {
  if (!product?.id) return
  const next = [snapshot(product), ...loadRecentlyViewed().filter((item) => item.id !== product.id)].slice(0, MAX)
  try {
    Taro.setStorageSync(KEY, next)
  } catch {
    // 存储不可用时只影响本页
  }
}

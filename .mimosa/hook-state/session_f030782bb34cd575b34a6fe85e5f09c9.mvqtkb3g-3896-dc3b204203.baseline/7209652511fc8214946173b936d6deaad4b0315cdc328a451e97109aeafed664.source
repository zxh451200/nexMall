export interface SkuArt {
  url?: string
  productId?: string
}

const STORAGE_KEY = 'mall-sku-art'
const MAX_ENTRIES = 120

function readAll(): Record<string, SkuArt> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, SkuArt>)
      : {}
  } catch {
    return {}
  }
}

function writeAll(map: Record<string, SkuArt>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map))
  } catch {
    // 忽略写入失败
  }
}

/**
 * 购物车接口只回 skuId/title，加入购物袋时顺手记下封面与商品 ID，
 * 用于购物袋缩略图和回跳详情。换设备或清缓存时降级为占位图。
 */
export function rememberSkuArt(skuId: string, art: SkuArt): void {
  if (!skuId) return
  const all = readAll()
  all[skuId] = { ...all[skuId], ...art }
  const keys = Object.keys(all)
  if (keys.length > MAX_ENTRIES) {
    for (const key of keys.slice(0, keys.length - MAX_ENTRIES)) delete all[key]
  }
  writeAll(all)
}

export function getSkuArt(skuId: string): SkuArt | undefined {
  return readAll()[skuId]
}

export function forgetSkuArt(skuId: string): void {
  const all = readAll()
  if (skuId in all) {
    delete all[skuId]
    writeAll(all)
  }
}

export function clearSkuArt(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 忽略
  }
}

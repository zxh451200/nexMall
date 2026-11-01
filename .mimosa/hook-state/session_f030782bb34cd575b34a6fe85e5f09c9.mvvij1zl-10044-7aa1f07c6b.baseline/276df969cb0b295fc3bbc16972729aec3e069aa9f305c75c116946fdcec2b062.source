import { api } from './request'
import type { Cart, CartItem } from '@/types/mall'

const CURRENCY_FALLBACK = 'CNY'
const EXPERT_FALLBACK = 2

function num(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function expert(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : EXPERT_FALLBACK
}

function normalizeItem(item: CartItem): CartItem {
  return {
    ...item,
    qty: num(item.qty),
    unitMinor: num(item.unitMinor),
    totalMinor: num(item.totalMinor),
    currency: item.currency || CURRENCY_FALLBACK,
    currencyExpert: expert(item.currencyExpert),
  }
}

function normalizeCart(raw: Cart | null | undefined, fallbackToken: string): Cart {
  const items = Array.isArray(raw?.items) ? raw.items.map(normalizeItem) : []
  return {
    anonToken: raw?.anonToken || fallbackToken,
    items,
    totalMinor: num(raw?.totalMinor),
    currency: raw?.currency || items[0]?.currency || CURRENCY_FALLBACK,
    currencyExpert: raw?.currencyExpert !== undefined
      ? expert(raw.currencyExpert)
      : (items[0]?.currencyExpert ?? EXPERT_FALLBACK),
  }
}

export async function fetchCart(anonToken: string, market?: string): Promise<Cart> {
  const params: Record<string, string> = {}
  if (anonToken) params.anonToken = anonToken
  if (market) params.market = market
  const data = await api.get<Cart>('/mall/cart', Object.keys(params).length ? params : undefined)
  return normalizeCart(data, anonToken)
}

export async function addCartItem(input: {
  anonToken?: string | null
  skuId: string
  qty: number
}): Promise<Cart> {
  const body: Record<string, unknown> = { skuId: input.skuId, qty: input.qty }
  if (input.anonToken) body.anonToken = input.anonToken
  const data = await api.post<Cart>('/mall/cart/items', body)
  return normalizeCart(data, input.anonToken || '')
}

export async function updateCartItem(skuId: string, qty: number, anonToken: string): Promise<Cart> {
  const data = await api.put<Cart>(`/mall/cart/items/${encodeURIComponent(skuId)}`, { anonToken, qty })
  return normalizeCart(data, anonToken)
}

export async function removeCartItem(skuId: string, anonToken: string): Promise<Cart> {
  const data = await api.delete<Cart>(`/mall/cart/items/${encodeURIComponent(skuId)}`, {
    anonToken,
  })
  return normalizeCart(data, anonToken)
}

/** 登录后把游客车并入会员车；返回的 anonToken 要写回本地。 */
export async function mergeCart(anonToken: string): Promise<Cart> {
  const data = await api.post<Cart>('/mall/cart/merge', { anonToken }, { auth: true })
  return normalizeCart(data, anonToken)
}

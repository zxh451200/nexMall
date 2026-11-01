import Taro from '@tarojs/taro'
import { create } from 'zustand'

import { addCartItem, fetchCart, mergeCart, removeCartItem, updateCartItem } from '@/services/cart'
import { getAnonToken, setAnonToken } from '@/lib/tokens'
import { usePrefs } from './prefs'
import type { Cart } from '@/types/mall'

interface CartState {
  cart: Cart | null
  loading: boolean
}

export const useCartStore = create<CartState>()(() => ({
  cart: null,
  loading: false,
}))

export function emptyCart(token = ''): Cart {
  return {
    anonToken: token,
    items: [],
    totalMinor: 0,
    currency: 'CNY',
    currencyExpert: 2,
  }
}

function applyCart(cart: Cart): void {
  if (cart.anonToken) setAnonToken(cart.anonToken)
  useCartStore.setState({ cart, loading: false })
  syncBadge(cart.items.length)
}

function syncBadge(count: number): void {
  if (process.env.TARO_ENV !== 'weapp') return
  const text = count > 99 ? '99+' : String(count)
  if (count <= 0) {
    void Taro.removeTabBarBadge({ index: 2 }).catch(() => undefined)
    return
  }
  void Taro.setTabBarBadge({ index: 2, text }).catch(() => undefined)
}

export async function refreshCart(): Promise<Cart> {
  useCartStore.setState({ loading: true })
  try {
    const cart = await fetchCart(getAnonToken() || '', usePrefs.getState().market)
    applyCart(cart)
    return cart
  } catch (error) {
    useCartStore.setState({ loading: false })
    throw error
  }
}

export async function addToCart(skuId: string, qty = 1): Promise<Cart> {
  const cart = await addCartItem({ anonToken: getAnonToken(), skuId, qty })
  applyCart(cart)
  return cart
}

/** 改数量走后端覆盖接口，再按当前市场刷新价格（接口响应是基准币种）。 */
export async function setCartQty(skuId: string, qty: number): Promise<Cart> {
  const current = useCartStore.getState().cart
  const item = current?.items.find((it) => it.skuId === skuId)
  if (!item) return current ?? emptyCart(getAnonToken() || '')

  const target = Math.max(0, Math.min(99, Math.trunc(qty)))
  if (target === item.qty) return current as Cart
  if (target === 0) return removeFromCart(skuId)
  await updateCartItem(skuId, target, getAnonToken() || '')
  return refreshCart()
}

export async function removeFromCart(skuId: string): Promise<Cart> {
  await removeCartItem(skuId, getAnonToken() || '')
  return refreshCart()
}

/** 登录成功后把本机游客车并入会员车；失败只影响购物袋合并，不阻塞登录。 */
export async function mergeGuestCart(): Promise<void> {
  const token = getAnonToken()
  if (!token) return
  try {
    const cart = await mergeCart(token)
    applyCart(cart)
  } catch {
    // 游客车保留，用户可稍后重试合并
  }
}

export function resetCart(): void {
  useCartStore.setState({ cart: null, loading: false })
  syncBadge(0)
}

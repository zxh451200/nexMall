import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { addCartItem, fetchCart, removeCartItem, updateCartItem } from '@/api/mall'
import { addFavorite, fetchFavoriteIds, removeFavorite } from '@/api/member'
import { t } from '@/i18n'

import { track } from './analytics'
import { useMarket } from './market'
import { getAnonToken, setAnonToken, useAnonToken } from './session'
import { forgetSkuArt } from './sku-art'
import type { Cart } from '@/types/mall'

export function emptyCart(anonToken = ''): Cart {
  return {
    anonToken,
    items: [],
    totalMinor: 0,
    currency: 'CNY',
    currencyExpert: 2,
  }
}

export const queryKeys = {
  products: (page: number, keyword: string, market?: string, category?: string, sort?: string) =>
    ['products', page, keyword, market ?? '', category ?? '', sort ?? ''] as const,
  product: (id: string) => ['product', id] as const,
  cart: (token: string | null, market?: string) => ['cart', token, market ?? ''] as const,
  favoriteIds: ['favorites', 'ids'] as const,
  favorites: ['favorites', 'list'] as const,
}

/**
 * 收藏 ID 集合（心形按钮选中态）。enabled=已登录；未登录时为空集合，
 * 点击心形由调用方引导去登录。
 */
export function useFavoriteIds(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.favoriteIds,
    queryFn: fetchFavoriteIds,
    enabled,
    staleTime: 30_000,
  })
}

/** 收藏 / 取消收藏（乐观更新 ID 集合与收藏列表）。 */
export function useToggleFavorite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ productId, favorite }: { productId: string; favorite: boolean }) => {
      if (favorite) await addFavorite(productId)
      else await removeFavorite(productId)
      return { productId, favorite }
    },
    onMutate: async ({ productId, favorite }) => {
      const previous = queryClient.getQueryData<string[]>(queryKeys.favoriteIds)
      queryClient.setQueryData<string[]>(queryKeys.favoriteIds, (current) => {
        const base = current ?? []
        return favorite ? [productId, ...base.filter((id) => id !== productId)] : base.filter((id) => id !== productId)
      })
      return { previous }
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.favoriteIds, context.previous)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.favoriteIds })
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites })
    },
  })
}

export function useCartQuery() {
  const token = useAnonToken()
  const market = useMarket()
  return useQuery({
    queryKey: queryKeys.cart(token, market),
    queryFn: () => (token ? fetchCart(token, market) : Promise.resolve(emptyCart())),
    staleTime: 5_000,
  })
}

export function useAddToCart() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { skuId: string; qty: number }) =>
      addCartItem({ anonToken: getAnonToken(), skuId: input.skuId, qty: input.qty }),
    onSuccess: (cart, input) => {
      if (cart.anonToken) setAnonToken(cart.anonToken)
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
      track('add_to_cart', { skuId: input.skuId, props: { qty: input.qty } })
    },
  })
}

export function useUpdateCartItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { skuId: string; qty: number }) => {
      const token = getAnonToken()
      if (!token) throw new Error(t('cart.expired'))
      return updateCartItem(input.skuId, input.qty, token)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (skuId: string) => {
      const token = getAnonToken()
      if (!token) throw new Error(t('cart.expired'))
      return removeCartItem(skuId, token)
    },
    onSuccess: (cart, skuId) => {
      forgetSkuArt(skuId)
      if (cart.anonToken) setAnonToken(cart.anonToken)
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })
}

export function cartCount(cart: Cart | undefined): number {
  return cart ? cart.items.reduce((total, item) => total + item.qty, 0) : 0
}

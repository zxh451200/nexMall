import { Loader2, ShoppingBag, Trash2, X } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Money } from '@/components/money'
import { QuantityStepper } from '@/components/quantity-stepper'
import { SmartImage } from '@/components/smart-image'
import { CouponAfter } from '@/components/coupon-price'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { coverUrl } from '@/lib/cover'
import { closeMiniCart, useMiniCartOpen } from '@/lib/mini-cart'
import { THUMB_IMAGE_WIDTHS, variantSrcSet } from '@/lib/image-variant'
import { formatNumber } from '@/lib/money'
import { cartCount, useCartQuery, useRemoveCartItem, useUpdateCartItem } from '@/lib/queries'
import { getSkuArt } from '@/lib/sku-art'

/**
 * 迷你购物袋抽屉：顶栏购物袋图标随时可开，加购成功后自动弹出。
 * 手机端是底部抽屉，桌面端是右侧面板；改数量 / 删除直接复用购物袋的接口。
 */
export function MiniCart() {
  const { t, locale } = useI18n()
  const open = useMiniCartOpen()
  const { pathname } = useLocation()
  const cartQuery = useCartQuery()
  const updateItem = useUpdateCartItem()
  const removeItem = useRemoveCartItem()
  const cart = cartQuery.data
  const items = cart?.items ?? []
  const count = cartCount(cart)

  useEffect(() => {
    closeMiniCart()
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMiniCart()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={t('cart.title')}>
      <button
        type="button"
        onClick={closeMiniCart}
        aria-label={t('miniCart.close')}
        className="absolute inset-0 bg-foreground/45"
      />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[82vh] flex-col border-t border-border bg-card md:inset-x-auto md:inset-y-0 md:end-0 md:h-full md:max-h-none md:w-[380px] md:border-s md:border-t-0">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex min-w-0 items-baseline gap-2">
            <ShoppingBag className="h-4 w-4 shrink-0 self-center text-primary" aria-hidden="true" />
            <p className="truncate text-sm font-semibold">{t('cart.title')}</p>
            <p className="shrink-0 text-[11px] text-muted-foreground">
              {t('cart.count', { count: formatNumber(count, locale) })}
            </p>
          </div>
          <button
            type="button"
            onClick={closeMiniCart}
            aria-label={t('miniCart.close')}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground transition hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {cartQuery.isLoading ? (
          <div className="space-y-3 px-5 py-4">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="flex gap-3">
                <div className="h-16 w-16 shrink-0 animate-pulse bg-muted" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 w-3/4 animate-pulse bg-muted" />
                  <div className="h-3 w-1/3 animate-pulse bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 pb-10 text-center">
            <ShoppingBag className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-semibold">{t('cart.emptyTitle')}</p>
            <p className="max-w-[240px] text-xs leading-5 text-muted-foreground">{t('cart.emptyBody')}</p>
            <Link
              to="/shop"
              onClick={closeMiniCart}
              className="mt-1 inline-flex h-10 items-center bg-primary px-5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              {t('cart.browse')}
            </Link>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
              {items.map((item) => {
                const art = getSkuArt(item.skuId)
                const image = coverUrl(item.cover) ?? art?.url
                const changing = updateItem.isPending && updateItem.variables?.skuId === item.skuId
                const removing = removeItem.isPending && removeItem.variables === item.skuId
                return (
                  <div key={item.skuId} className="flex gap-3 p-4">
                    <div className="h-16 w-16 shrink-0 overflow-hidden border border-border bg-muted">
                      <SmartImage
                        src={image}
                        srcSet={variantSrcSet(image, THUMB_IMAGE_WIDTHS)}
                        sizes="64px"
                        alt={item.title}
                        seed={item.skuId}
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        {art?.productId ? (
                          <Link
                            to={`/p/${art.productId}`}
                            onClick={closeMiniCart}
                            className="line-clamp-2 min-w-0 flex-1 text-xs font-medium leading-snug text-foreground transition hover:text-primary"
                          >
                            {item.title}
                          </Link>
                        ) : (
                          <p className="line-clamp-2 min-w-0 flex-1 text-xs font-medium leading-snug text-foreground">
                            {item.title}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => removeItem.mutate(item.skuId)}
                          disabled={removing}
                          aria-label={t('cart.remove', { title: item.title })}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground transition hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {removing ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                        <QuantityStepper
                          value={item.qty}
                          disabled={changing}
                          onChange={(next) => updateItem.mutate({ skuId: item.skuId, qty: next })}
                        />
                        <Money
                          minor={item.totalMinor}
                          currency={item.currency}
                          expert={item.currencyExpert}
                          className="text-sm font-semibold tabular-nums text-primary"
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {updateItem.isError || removeItem.isError ? (
              <p className="shrink-0 bg-destructive/10 px-5 py-2 text-[11px] text-destructive" role="alert">
                {errorMessage(updateItem.error ?? removeItem.error)}
              </p>
            ) : null}

            <div className="shrink-0 border-t border-border px-5 py-4">
              <CouponAfter
                className="mb-2"
                subtotalMinor={cart?.totalMinor ?? 0}
                currency={cart?.currency ?? 'CNY'}
                expert={cart?.currencyExpert ?? 2}
              />
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">
                  {t('cart.subtotal', { count: formatNumber(count, locale) })}
                </span>
                <Money
                  minor={cart?.totalMinor ?? 0}
                  currency={cart?.currency ?? 'CNY'}
                  expert={cart?.currencyExpert ?? 2}
                  className="text-base font-semibold text-primary"
                />
              </div>
              <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{t('cart.hint')}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link
                  to="/cart"
                  onClick={closeMiniCart}
                  className="inline-flex h-11 items-center justify-center border border-border text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary"
                >
                  {t('miniCart.viewCart')}
                </Link>
                <Link
                  to="/checkout"
                  onClick={closeMiniCart}
                  className="inline-flex h-11 items-center justify-center bg-primary text-xs font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  {t('cart.checkout')}
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

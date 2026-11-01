import { ArrowRight, Loader2, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Money } from '@/components/money'
import { SmartImage } from '@/components/smart-image'
import { EmptyState, ErrorState } from '@/components/states'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { coverUrl } from '@/lib/cover'
import { THUMB_IMAGE_WIDTHS, variantSrcSet } from '@/lib/image-variant'
import { formatNumber } from '@/lib/money'
import { cartCount, useCartQuery, useRemoveCartItem, useUpdateCartItem } from '@/lib/queries'
import { getSkuArt } from '@/lib/sku-art'
import { usePageTitle } from '@/lib/use-page-title'

export function CartPage() {
  usePageTitle('cart.pageTitle')
  const { t, locale } = useI18n()
  const cartQuery = useCartQuery()
  const removeItem = useRemoveCartItem()
  const updateItem = useUpdateCartItem()
  const cart = cartQuery.data
  const items = cart?.items ?? []
  const count = cartCount(cart)

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pb-24 pt-8 md:px-8 md:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="editorial-label">{t('cart.eyebrow')}</p>
          <h1 className="font-display mt-3 text-4xl tracking-[-0.04em] md:text-6xl">
            {t('cart.title')}
          </h1>
        </div>
        {cart ? (
          <p className="text-sm text-muted-foreground">
            {t('cart.count', { count: formatNumber(count, locale) })}
          </p>
        ) : null}
      </div>

      {cartQuery.isLoading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="flex gap-4 rounded-2xl border border-border bg-card p-4">
              <div className="h-24 w-20 animate-pulse rounded-xl bg-muted" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                <div className="h-4 w-1/4 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : cartQuery.isError ? (
        <div className="mt-6">
          <ErrorState
            message={errorMessage(cartQuery.error)}
            onRetry={() => void cartQuery.refetch()}
          />
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
            title={t('cart.emptyTitle')}
            description={t('cart.emptyBody')}
            action={
              <Link
                to="/"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                {t('cart.browse')}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div>
            <div className="divide-y divide-border overflow-hidden border border-border bg-card">
              {items.map((item) => {
                const art = getSkuArt(item.skuId)
                const image = coverUrl(item.cover) ?? art?.url
                const removing = removeItem.isPending && removeItem.variables === item.skuId
                const changing = updateItem.isPending && updateItem.variables?.skuId === item.skuId
                return (
                  <div key={item.skuId} className="flex gap-3 p-4 md:gap-4 md:p-5">
                    <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-muted md:h-28 md:w-24">
                      <SmartImage
                        src={image}
                        srcSet={variantSrcSet(image, THUMB_IMAGE_WIDTHS)}
                        sizes="96px"
                        alt={item.title}
                        seed={item.skuId}
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          {art?.productId ? (
                            <Link
                              to={`/p/${art.productId}`}
                              className="line-clamp-2 text-sm font-medium leading-snug text-foreground transition hover:text-primary md:text-base"
                            >
                              {item.title}
                            </Link>
                          ) : (
                            <p className="line-clamp-2 text-sm font-medium leading-snug text-foreground md:text-base">
                              {item.title}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-muted-foreground">
                            {t('cart.unitPrice')}{' '}
                            <Money
                              minor={item.unitMinor}
                              currency={item.currency}
                              expert={item.currencyExpert}
                            />
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem.mutate(item.skuId)}
                          disabled={removing}
                          aria-label={t('cart.remove', { title: item.title })}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {removing ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                        <div className="inline-flex h-11 items-center rounded-full border border-border">
                          <button
                            type="button"
                            onClick={() => updateItem.mutate({ skuId: item.skuId, qty: item.qty - 1 })}
                            disabled={changing || item.qty <= 1}
                            aria-label={t('cart.decrease')}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <span className="min-w-8 text-center text-sm tabular-nums" aria-live="polite">
                            {formatNumber(item.qty, locale)}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItem.mutate({ skuId: item.skuId, qty: item.qty + 1 })}
                            disabled={changing || item.qty >= 99}
                            aria-label={t('cart.increase')}
                            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <Money
                          minor={item.totalMinor}
                          currency={item.currency}
                          expert={item.currencyExpert}
                          className="text-sm font-semibold text-primary md:text-base"
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {removeItem.isError || updateItem.isError ? (
              <p
                className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
                role="alert"
              >
                {errorMessage(removeItem.error ?? updateItem.error)}
              </p>
            ) : null}

            <Link
              to="/"
              className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-full pe-2 text-sm font-medium text-muted-foreground transition hover:text-primary"
            >
              {t('cart.continue')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <aside className="md:sticky md:top-24 md:self-start">
            <div className="rounded-3xl border border-border bg-card p-5 md:p-6">
              <h2 className="text-base font-semibold">{t('cart.summary')}</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3 text-muted-foreground">
                  <dt>{t('cart.subtotal', { count: formatNumber(count, locale) })}</dt>
                  <dd>
                    <Money
                      minor={cart?.totalMinor ?? 0}
                      currency={cart?.currency ?? 'CNY'}
                      expert={cart?.currencyExpert ?? 2}
                    />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-base font-semibold">
                  <dt>{t('cart.total')}</dt>
                  <dd className="text-primary">
                    <Money
                      minor={cart?.totalMinor ?? 0}
                      currency={cart?.currency ?? 'CNY'}
                      expert={cart?.currencyExpert ?? 2}
                    />
                  </dd>
                </div>
              </dl>
              <Link
                to="/checkout"
                className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                {t('cart.checkout')}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
              <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
                {t('cart.hint')}
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}

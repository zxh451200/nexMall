import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  ChevronDown,
  CreditCard,
  Heart,
  Loader2,
  Package,
  ShoppingBag,
  Store,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { fetchProduct, fetchProducts, fetchQuote } from '@/api/mall'
import {
  fetchFlashSales,
  fetchGroupbuys,
  type FlashItem,
  type GroupbuyActivity,
  type GroupbuyItem,
} from '@/api/marketing'
import { GroupbuyJoinDialog } from '@/components/groupbuy-join-dialog'
import { CouponAfter } from '@/components/coupon-price'
import { Money } from '@/components/money'
import { ProductCard } from '@/components/product-card'
import { QuantityStepper } from '@/components/quantity-stepper'
import { ReviewsCard } from '@/components/reviews-card'
import { SmartImage } from '@/components/smart-image'
import { ErrorState, SkeletonLine } from '@/components/states'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { track } from '@/lib/analytics'
import { cn } from '@/lib/cn'
import { coverUrls } from '@/lib/cover'
import { MARKET_DEFAULT_COUNTRY } from '@/lib/countries'
import { flyToCart } from '@/lib/fly-to-cart'
import { openMiniCart } from '@/lib/mini-cart'
import { useMarket } from '@/lib/market'
import { formatNumber } from '@/lib/money'
import { PRODUCT_IMAGE_WIDTHS, THUMB_IMAGE_WIDTHS, variantSrcSet } from '@/lib/image-variant'
import { queryKeys, useAddToCart, useFavoriteIds, useToggleFavorite } from '@/lib/queries'
import { recordRecentlyViewed } from '@/lib/recently-viewed'
import { useMemberToken } from '@/lib/session'
import { applyProductSeo } from '@/lib/seo'
import { rememberSkuArt } from '@/lib/sku-art'
import { usePageTitle } from '@/lib/use-page-title'

export function ProductPage() {
  const { id } = useParams<{ id: string }>()
  const productId = id ?? ''
  const { t, locale } = useI18n()
  const navigate = useNavigate()
  const addToCart = useAddToCart()
  const galleryRef = useRef<HTMLDivElement | null>(null)
  const memberToken = useMemberToken()
  const favoritesQuery = useFavoriteIds(Boolean(memberToken))
  const isFavorite = Boolean(memberToken && favoritesQuery.data?.includes(productId))
  const toggleFavorite = useToggleFavorite()
  const [activeImage, setActiveImage] = useState(0)
  const [selectedSkuId, setSelectedSkuId] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [joinRule, setJoinRule] = useState<GroupbuyItem | null>(null)
  const [joinActivity, setJoinActivity] = useState<GroupbuyActivity | null>(null)

  const productQuery = useQuery({
    queryKey: queryKeys.product(productId),
    queryFn: () => fetchProduct(productId),
    enabled: Boolean(productId),
  })

  const product = productQuery.data
  const market = useMarket()
  const flashQuery = useQuery({ queryKey: ['deals', 'flash'], queryFn: () => fetchFlashSales() })
  const relatedQuery = useQuery({
    queryKey: ['related-products', product?.categoryId, product?.id, market],
    queryFn: () =>
      fetchProducts({
        page: 1,
        pageSize: 4,
        market,
        categoryId: product?.categoryId || undefined,
      }),
    enabled: Boolean(product?.categoryId),
  })
  const related = (relatedQuery.data?.list ?? []).filter((item) => item.id !== productId).slice(0, 4)

  const quoteQuery = useQuery({
    queryKey: ['product-quote', selectedSkuId, market],
    queryFn: () =>
      fetchQuote({
        market,
        country: MARKET_DEFAULT_COUNTRY[market],
        items: [{ skuId: selectedSkuId ?? '', qty: 1 }],
      }),
    enabled: Boolean(selectedSkuId),
  })
  const groupQuery = useQuery({
    queryKey: ['deals', 'groupbuy', selectedSkuId],
    queryFn: () => fetchGroupbuys(selectedSkuId ?? undefined),
    enabled: Boolean(selectedSkuId),
  })
  usePageTitle(product?.title || t('product.pageTitle'), 'text')

  const images = useMemo(() => coverUrls(product?.cover), [product?.cover])
  const selectedSku = useMemo(
    () => product?.skus.find((sku) => sku.id === selectedSkuId) ?? null,
    [product, selectedSkuId],
  )

  useEffect(() => {
    if (!product) return
    return applyProductSeo({
      productId: product.id,
      title: product.title,
      description: product.description,
      imageUrls: images,
      priceMinor: selectedSku?.baseAmount ?? product.baseAmount,
      currency: selectedSku?.currency ?? product.currency,
      currencyExpert: selectedSku?.currencyExpert ?? product.currencyExpert,
      available: selectedSku ? selectedSku.available : product.skus.some((sku) => sku.available),
      shopName: product.shopName,
      skuCode: selectedSku?.skuCode,
    })
  }, [product, images, selectedSku])

  useEffect(() => {
    if (!product) return
    track('product_view', { productId: product.id, skuId: selectedSku?.id })
    const line = quoteQuery.data?.lines.find((item) => item.skuId === selectedSku?.id)
    recordRecentlyViewed({
      ...product,
      baseAmount: line?.unitMinor ?? product.baseAmount,
      currency: quoteQuery.data?.currency ?? product.currency,
      currencyExpert: quoteQuery.data?.currencyExpert ?? product.currencyExpert,
    })
  }, [product, selectedSku?.id, quoteQuery.data])

  useEffect(() => {
    setActiveImage(0)
  }, [product?.id])

  useEffect(() => {
    if (!product) return
    setSelectedSkuId((current) => {
      if (current && product.skus.some((sku) => sku.id === current)) return current
      return product.skus.find((sku) => sku.available)?.id ?? product.skus[0]?.id ?? null
    })
  }, [product])

  const handleAdd = (then: 'toast' | 'checkout' = 'toast') => {
    if (!product || !selectedSku || !selectedSku.available) return
    addToCart.mutate(
      { skuId: selectedSku.id, qty },
      {
        onSuccess: () => {
          rememberSkuArt(selectedSku.id, { productId: product.id, url: images[0] })
          if (then === 'checkout') {
            navigate('/checkout')
            return
          }
          flyToCart(galleryRef.current, images[activeImage] ?? images[0])
          openMiniCart()
        },
      },
    )
  }

  if (productQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-6 md:px-6 md:py-10">
        <div className="grid gap-6 md:grid-cols-2 md:gap-10">
          <div className="aspect-square animate-pulse bg-muted" />
          <div className="space-y-4">
            <SkeletonLine className="w-1/3" />
            <SkeletonLine className="h-8 w-4/5" />
            <SkeletonLine className="h-8 w-1/3" />
            <SkeletonLine className="h-24 w-full" />
            <SkeletonLine className="h-12 w-2/3" />
          </div>
        </div>
      </div>
    )
  }

  if (productQuery.isError || !product) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
        <ErrorState
          title={t('product.errorTitle')}
          message={
            productQuery.error ? errorMessage(productQuery.error) : t('product.errorBody')
          }
          onRetry={() => void productQuery.refetch()}
        />
        <div className="mt-4 text-center">
          <Link
            to="/"
            className="inline-flex h-11 items-center rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            {t('product.backHome')}
          </Link>
        </div>
      </div>
    )
  }

  const priceSource = selectedSku ?? product
  const flash: FlashItem | undefined = flashQuery.data?.items.find(
    (item) => item.skuId === selectedSku?.id && (item.remaining === -1 || item.remaining > 0),
  )
  const groupRules = (groupQuery.data?.items ?? []).filter((rule) => rule.skuId === selectedSku?.id)
  const quoteLine = quoteQuery.data?.lines.find((line) => line.skuId === selectedSkuId)
  const shown = quoteLine
    ? {
        minor: quoteLine.unitMinor,
        currency: quoteQuery.data?.currency ?? priceSource.currency,
        expert: quoteQuery.data?.currencyExpert ?? priceSource.currencyExpert,
      }
    : {
        minor: priceSource.baseAmount,
        currency: priceSource.currency,
        expert: priceSource.currencyExpert,
      }
  const strike =
    shown.minor !== priceSource.baseAmount && shown.currency === priceSource.currency
  const skuCount = product.skus.length
  const canAdd = Boolean(selectedSku?.available) && !addToCart.isPending
  const ctaLabel = addToCart.isPending
    ? t('product.adding')
    : skuCount === 0
      ? t('product.noSkuCta')
      : selectedSku && !selectedSku.available
        ? t('product.unavailableCta')
        : t('product.add')
  const shopHandle = product.shopHandle?.replace(/^@+/, '')

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pb-32 pt-6 md:px-8 md:pt-9 lg:pb-24">
      <nav
        className="flex min-w-0 items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
        aria-label={t('common.breadcrumb')}
      >
        <Link
          to="/"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 pe-2 transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          {t('product.allProducts')}
        </Link>
        <span aria-hidden="true" className="text-border">
          /
        </span>
        <span className="min-w-0 flex-1 truncate text-foreground">{product.title}</span>
      </nav>

      <div className="mt-6 grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:gap-10 lg:gap-16">
        <div>
          <div ref={galleryRef} className="relative aspect-square overflow-hidden bg-muted">
            <SmartImage
              src={images[activeImage]}
              srcSet={variantSrcSet(images[activeImage], PRODUCT_IMAGE_WIDTHS)}
              sizes="(min-width: 1024px) 50vw, 100vw"
              alt={product.title}
              seed={product.id}
              loading="eager"
            />
          </div>
          {images.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {images.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={t('product.imageAria', {
                    index: formatNumber(index + 1, locale),
                  })}
                  aria-pressed={index === activeImage}
                  className={cn(
                    'h-16 w-16 shrink-0 overflow-hidden border transition md:h-20 md:w-20',
                    index === activeImage
                      ? 'border-primary'
                      : 'border-transparent opacity-70 hover:opacity-100',
                  )}
                >
                  <SmartImage
                    src={url}
                    srcSet={variantSrcSet(url, THUMB_IMAGE_WIDTHS)}
                    sizes="80px"
                    alt=""
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-col lg:sticky lg:top-32 lg:self-start">
          <div className="eyebrow flex flex-wrap items-center gap-2 text-xs font-medium tracking-[0.16em] text-muted-foreground">
            <Store className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>{product.shopName || t('product.shopFallback')}</span>
            {shopHandle ? (
              <bdi className="normal-case tracking-normal text-muted-foreground">
                @{shopHandle}
              </bdi>
            ) : null}
          </div>

          <h1 className="font-display mt-4 text-4xl leading-[1.02] tracking-[-0.04em] text-foreground md:text-5xl">
            {product.title}
          </h1>

          <div className="mt-4">
            <div className="flex flex-wrap items-end gap-2">
              <Money
                minor={shown.minor}
                currency={shown.currency}
                expert={shown.expert}
                className="text-3xl font-medium tabular-nums tracking-tight text-foreground md:text-4xl"
              />
              {strike ? (
                <span className="text-sm text-muted-foreground line-through">
                  <Money
                    minor={priceSource.baseAmount}
                    currency={priceSource.currency}
                    expert={priceSource.currencyExpert}
                  />
                </span>
              ) : null}
              {flash ? (
                <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                  {t('product.flashBadge')}
                </span>
              ) : null}
            </div>
            <CouponAfter
              className="mt-2"
              subtotalMinor={shown.minor * qty}
              currency={shown.currency}
              expert={shown.expert}
            />
            {flash ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {t('product.flashEnds')}: <bdi>{new Date(flash.endAt).toLocaleString(locale)}</bdi>
              </p>
            ) : null}
            {shown.currency !== priceSource.currency ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {t('product.marketPrice')} · {market}
              </p>
            ) : null}
          </div>

          {product.description ? (
            <p className="mt-5 whitespace-pre-line text-sm leading-7 text-muted-foreground">
              {product.description}
            </p>
          ) : (
            <p className="mt-5 text-sm leading-7 text-muted-foreground">
              {t('product.noDescription')}
            </p>
          )}

          {groupRules.length > 0 ? (
            <section className="mt-8 border border-primary/25 bg-primary/5 p-4">
              <h2 className="text-sm font-semibold text-foreground">{t('product.groupbuyHeading')}</h2>
              <ul className="mt-3 grid gap-3">
                {groupRules.map((rule) => {
                  const forming = (rule.activities ?? []).filter((a) => a.status === 'forming')
                  return (
                    <li key={rule.id} className="border border-border bg-card p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-primary">
                          <Money minor={rule.priceMinor} currency={rule.currency} expert={rule.currencyExpert} />
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {t('product.groupMembers')}: {rule.minMembers}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setJoinRule(rule)
                            setJoinActivity(null)
                          }}
                          className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
                        >
                          {t('product.startGroup')}
                        </button>
                        {forming.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              setJoinRule(rule)
                              setJoinActivity(a)
                            }}
                            className="inline-flex min-h-11 items-center rounded-xl border border-primary/40 px-4 text-sm font-medium text-primary"
                          >
                            {t('product.joinGroup')} {a.joined}/{a.target}
                          </button>
                        ))}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}

          <div className="mt-6 border-t border-border pt-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground">{t('product.skuHeading')}</h2>
              {selectedSku ? (
                <span className="truncate text-xs text-muted-foreground">
                  <bdi>SKU {selectedSku.skuCode}</bdi>
                </span>
              ) : null}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {product.skus.map((sku) => {
                const active = sku.id === selectedSkuId
                return (
                  <button
                    key={sku.id}
                    type="button"
                    disabled={!sku.available}
                    onClick={() => setSelectedSkuId(sku.id)}
                    aria-pressed={active}
                    className={cn(
                      'flex min-h-11 flex-col items-start border px-3 py-2 text-start text-sm transition',
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-card text-foreground hover:border-primary/40',
                      !sku.available && 'cursor-not-allowed opacity-45',
                    )}
                  >
                    <span className={cn('line-clamp-1 font-medium', !sku.available && 'line-through')}>
                      {sku.title || sku.skuCode}
                    </span>
                    {!sku.available ? (
                      <span className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                        {t('product.outOfStock')}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
            {skuCount === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">{t('product.noSkus')}</p>
            ) : null}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-foreground">{t('product.quantity')}</span>
            <QuantityStepper
              value={qty}
              onChange={setQty}
              max={99}
              disabled={!selectedSku?.available}
            />
            <span className="text-xs text-muted-foreground">{t('product.quantityHint')}</span>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => handleAdd('toast')}
              disabled={!canAdd}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-foreground bg-card px-4 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {addToCart.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="truncate">{ctaLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => handleAdd('checkout')}
              disabled={!canAdd}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-foreground px-4 text-sm font-semibold text-background shadow-lg shadow-foreground/15 transition hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" />
              <span className="truncate">{t('product.buyNow')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!memberToken) {
                  navigate('/account')
                  return
                }
                if (toggleFavorite.isPending) return
                toggleFavorite.mutate({ productId: product.id, favorite: !isFavorite })
              }}
              aria-label={isFavorite ? t('account.removeFromFavorites') : t('account.addToFavorites')}
              aria-pressed={isFavorite}
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground/70 transition hover:border-primary hover:text-primary"
            >
              <Heart
                className={cn('h-4 w-4 transition', isFavorite && 'fill-primary text-primary')}
                aria-hidden="true"
              />
            </button>
          </div>
          {addToCart.isError ? (
            <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
              {errorMessage(addToCart.error)}
            </p>
          ) : null}

          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-border pt-5 text-center text-[11px] text-muted-foreground">
            <div>
              <Package className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
              <p className="mt-1.5">{t('product.featureShip')}</p>
            </div>
            <div>
              <ShoppingBag className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
              <p className="mt-1.5">{t('product.featureGroup')}</p>
            </div>
            <div>
              <CreditCard className="mx-auto h-4 w-4 text-primary" aria-hidden="true" />
              <p className="mt-1.5">{t('product.featureMockPay')}</p>
            </div>
          </div>

          <div className="mt-6 divide-y divide-border border-t border-border">
            {[
              { title: t('product.infoShippingTitle'), body: t('product.infoShippingBody') },
              { title: t('product.infoCareTitle'), body: t('product.infoCareBody') },
              { title: t('product.infoSecureTitle'), body: t('product.infoSecureBody') },
            ].map((item) => (
              <details key={item.title} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-foreground marker:content-none">
                  {item.title}
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </details>
            ))}
          </div>
        </div>
      </div>

      <ReviewsCard productId={product.id} />

      {related.length > 0 ? (
        <section className="mt-16 border-t border-border pt-10 md:mt-24 md:pt-14">
          <div className="flex items-end justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="editorial-label">{t('product.relatedEyebrow')}</p>
              <h2 className="font-display mt-2 text-3xl tracking-[-0.03em] md:text-4xl">
                {t('product.relatedTitle')}
              </h2>
            </div>
            <Link
              to={product.categoryId ? `/shop?cat=${encodeURIComponent(product.categoryId)}` : '/shop'}
              className="link-arrow shrink-0"
            >
              {t('home.viewAll')} →
            </Link>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-4 md:gap-x-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}

      <div
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-4 pt-3 backdrop-blur lg:hidden"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
      >
        <div className="mx-auto flex max-w-[1440px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] text-muted-foreground">
              {selectedSku?.title || product.title}
            </p>
            <Money
              minor={shown.minor}
              currency={shown.currency}
              expert={shown.expert}
              className="text-lg font-semibold tracking-tight text-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => handleAdd('toast')}
            disabled={!canAdd}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-foreground px-4 text-xs font-semibold text-foreground disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {ctaLabel}
          </button>
          <button
            type="button"
            onClick={() => handleAdd('checkout')}
            disabled={!canAdd}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-semibold text-background disabled:opacity-50"
          >
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            {t('product.buyNow')}
          </button>
        </div>
      </div>

      <GroupbuyJoinDialog
        open={Boolean(joinRule)}
        rule={joinRule}
        activity={joinActivity}
        onClose={() => {
          setJoinRule(null)
          setJoinActivity(null)
        }}
      />
    </div>
  )
}

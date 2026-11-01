import { Heart, ShoppingBag } from 'lucide-react'
import { useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'
import { coverUrl } from '@/lib/cover'
import { flyToCart } from '@/lib/fly-to-cart'
import { PRODUCT_IMAGE_WIDTHS, variantSrcSet } from '@/lib/image-variant'
import { formatNumber } from '@/lib/money'
import { openMiniCart } from '@/lib/mini-cart'
import { useAddToCart, useFavoriteIds, useToggleFavorite } from '@/lib/queries'
import { rememberSkuArt } from '@/lib/sku-art'
import { useMemberToken } from '@/lib/session'
import type { Product } from '@/types/mall'
import { Money } from './money'
import { SmartImage } from './smart-image'

export function ProductCard({ product }: { product: Product }) {
  const { t, locale } = useI18n()
  const navigate = useNavigate()
  const memberToken = useMemberToken()
  const shopName = product.shopName || product.shopHandle || t('product.shopFallback')
  const cover = coverUrl(product.cover)
  const roundedRating = Math.round(product.rating ?? 0)
  const favoritesQuery = useFavoriteIds(Boolean(memberToken))
  const favoriteIds = favoritesQuery.data
  const isFavorite = Boolean(memberToken && favoriteIds?.includes(product.id))
  const toggleFavorite = useToggleFavorite()
  const addToCart = useAddToCart()
  const imageRef = useRef<HTMLDivElement | null>(null)

  const handleQuickAdd = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const skuId = product.defaultSkuId
    if (!skuId || addToCart.isPending) return
    addToCart.mutate(
      { skuId, qty: 1 },
      {
        onSuccess: () => {
          rememberSkuArt(skuId, { productId: product.id, url: cover })
          flyToCart(imageRef.current, cover ?? undefined)
          openMiniCart()
        },
      },
    )
  }

  const handleFavorite = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!memberToken) {
      navigate('/account')
      return
    }
    if (toggleFavorite.isPending) return
    toggleFavorite.mutate({ productId: product.id, favorite: !isFavorite })
  }

  return (
    <Link
      to={`/p/${product.id}`}
      className="group flex min-w-0 flex-col border border-border bg-card p-2.5 transition duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_18px_40px_-24px_rgba(28,22,16,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div ref={imageRef} className="relative aspect-square overflow-hidden bg-muted">
        <SmartImage
          src={cover}
          srcSet={variantSrcSet(cover, PRODUCT_IMAGE_WIDTHS)}
          sizes="(min-width: 1280px) 20vw, (min-width: 768px) 33vw, 50vw"
          alt={product.title}
          seed={product.id}
          imgClassName="transition duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute end-2 top-2 z-10 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={isFavorite ? t('account.removeFromFavorites') : t('account.addToFavorites')}
            aria-pressed={isFavorite}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-card/90 text-foreground/65 shadow-sm backdrop-blur transition hover:text-primary"
          >
            <Heart className={cn('h-4 w-4 transition', isFavorite && 'fill-primary text-primary')} aria-hidden="true" />
          </button>
          {product.defaultSkuId ? (
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={addToCart.isPending}
              aria-label={t('product.add')}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-card/90 text-foreground/65 shadow-sm backdrop-blur transition hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShoppingBag className={cn('h-4 w-4 transition', addToCart.isPending && 'animate-pulse')} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col pt-3">
        <h3 className="line-clamp-2 text-[13px] leading-snug text-foreground transition group-hover:text-primary md:text-sm">
          {product.title}
        </h3>
        <div className="mt-2 flex items-baseline gap-2">
          <Money
            minor={product.baseAmount}
            currency={product.currency}
            expert={product.currencyExpert}
            className="text-base font-semibold tabular-nums text-primary md:text-lg"
          />
        </div>
        {product.reviewCount ? (
          <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
            <span className="text-primary" aria-hidden="true">
              {'★'.repeat(roundedRating)}
              {'☆'.repeat(5 - roundedRating)}
            </span>
            <span className="tabular-nums">{(product.rating ?? 0).toFixed(1)}</span>
            <span aria-hidden="true">·</span>
            <span>{t('product.reviewCount', { count: formatNumber(product.reviewCount, locale) })}</span>
          </p>
        ) : null}
        <p className="mt-auto truncate pt-2 text-[10px] text-muted-foreground">{shopName}</p>
      </div>
    </Link>
  )
}

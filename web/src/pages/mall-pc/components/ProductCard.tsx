/**
 * ProductCard：商品卡。hover 上浮 + 阴影 + 图片放大；收藏心形实时联动；快速加购。
 * 点击卡片打开商品详情弹层。
 */
import { useTranslation } from 'react-i18next'
import { Star } from 'lucide-react'
import { reviewCount, SHOP_MAP, type Product } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'

export function formatSales(n: number): string {
  return n >= 10000 ? `${(n / 10000).toFixed(1)}w+` : n.toLocaleString()
}

export function ProductCard({ product }: { product: Product }) {
  const { t } = useTranslation()
  const store = useStore()
  const fav = store.favorites.includes(product.id)
  const shop = SHOP_MAP[product.shop]
  const rCount = reviewCount(product.id)
  const showPlus = store.isPlus && product.plusPrice !== undefined
  const mainPrice = showPlus ? product.plusPrice! : product.price

  return (
    <div
      className="mpc-card group flex cursor-pointer flex-col rounded-lg bg-background shadow-sm"
      onClick={() => store.openDetail(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') store.openDetail(product)
      }}
    >
      <div className="relative">
        <ArtImage product={product} className="aspect-square w-full rounded-t-lg" />
        {product.flash && (
          <span className="absolute start-2 top-2 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">
            {t('mallPc.card.flashTag')}
          </span>
        )}
        <button
          type="button"
          aria-label={fav ? t('mallPc.card.favRemove') : t('mallPc.card.favAdd')}
          onClick={(e) => {
            e.stopPropagation()
            store.toggleFavorite(product.id)
          }}
          className="absolute end-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur transition hover:scale-110"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill={fav ? 'var(--mpc-red)' : 'none'} stroke={fav ? 'var(--mpc-red)' : 'currentColor'} strokeWidth="2" aria-hidden="true">
            <path d="M12 20.5s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.6a5.2 5.2 0 0 1 9.3 4.9c-1.8 4.3-9.3 9-9.3 9Z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="line-clamp-2 min-h-[2.5em] text-sm leading-snug">{t(product.nameKey)}</p>
        <p className="flex flex-wrap items-baseline gap-1.5">
          {showPlus && <span className="mpc-plus-red self-center">PLUS</span>}
          <span className="text-lg font-bold text-[var(--mpc-red)]">
            <span className="text-xs">¥</span>
            {mainPrice}
          </span>
          <span className="text-xs text-muted-foreground line-through">¥{showPlus ? product.price : product.original}</span>
        </p>
        <p className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-0.5 text-[var(--mpc-gold)]">
            <Star className="size-3 fill-current" aria-hidden="true" />
            {product.rating}
          </span>
          <span>{t('mallPc.card.sold', { sold: formatSales(product.sales) })}</span>
        </p>
        <p className="flex items-center gap-2 text-[11px]">
          {shop && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                store.openShop(shop.id)
              }}
              className="flex min-w-0 max-w-[60%] items-center gap-1 text-muted-foreground transition hover:text-[var(--mpc-red)]"
              aria-label={`${t('mallPc.shop.visit')} · ${t(shop.nameKey)}`}
            >
              <svg viewBox="0 0 24 24" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 9h18M4 9V7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2m-1 0v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9m6 5h2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="truncate">{t(shop.nameKey)}</span>
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              store.openDetail(product, 'reviews')
            }}
            className="ms-auto shrink-0 text-muted-foreground transition hover:text-[var(--mpc-red)]"
          >
            {t('mallPc.card.reviews', { count: rCount })}
          </button>
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            store.addToCart(product.id, 'mallPc.spec.optA', 1)
            store.showToast('mallPc.cart.addSuccess')
          }}
          className="mt-auto flex min-h-9 items-center justify-center gap-1.5 rounded-sm border border-[var(--mpc-red)] text-xs font-medium text-[var(--mpc-red)] transition group-hover:bg-[var(--mpc-red)] group-hover:text-white"
        >
          {t('mallPc.card.buy')}
        </button>
      </div>
    </div>
  )
}

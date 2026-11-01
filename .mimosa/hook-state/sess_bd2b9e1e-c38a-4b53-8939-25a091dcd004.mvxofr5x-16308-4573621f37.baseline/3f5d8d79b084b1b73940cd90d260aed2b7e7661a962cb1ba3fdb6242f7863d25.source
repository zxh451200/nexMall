// 通用瀑布流商品卡（首页与搜索结果共用）
import { Crown, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { fmt, pick, plusPriceOf, reviewStats, type Product } from './data'
import { useMall, useZh } from './store'

export function ProductCard({ product, onOpen }: { product: Product; onOpen?: () => void }) {
  const { t } = useTranslation()
  const zh = useZh()
  const openDetail = useMall((s) => s.openDetail)
  const isPlus = useMall((s) => s.isPlus)
  const stats = reviewStats(product.id)
  const plusPrice = plusPriceOf(product)
  return (
    <button
      type="button"
      onClick={() => (onOpen ? onOpen() : openDetail(product.id.split('#')[0]))}
      className="mpm-press-sm block w-full overflow-hidden rounded-xl bg-card text-start shadow-sm"
    >
      <div
        className={`relative w-full bg-gradient-to-br ${product.gradient}`}
        style={{ height: product.imgH }}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-40" aria-hidden>
          <circle cx="82" cy="16" r="26" fill="white" fillOpacity="0.35" />
          <circle cx="12" cy="88" r="20" fill="white" fillOpacity="0.3" />
          <circle cx="70" cy="80" r="12" fill="white" fillOpacity="0.25" />
        </svg>
        <span className="absolute bottom-1.5 start-2 rounded-full bg-black/20 px-2 py-0.5 text-[10px] text-white">
          {t('mallMp.card.brandTag')}
        </span>
        {/* 评分角标 */}
        <span className="absolute bottom-1.5 end-2 flex items-center gap-0.5 rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-sm">
          <Star className="h-2.5 w-2.5 fill-[var(--mpm-gold)] text-[var(--mpm-gold)]" />
          {stats.rating}
        </span>
      </div>
      <div className="space-y-1 p-2">
        <p className="line-clamp-2 min-h-[32px] text-xs leading-4 text-foreground">{pick(product.name, zh)}</p>
        {/* 价格：PLUS 生效且商品有会员价时显示会员价 + 划线原价 */}
        <div className="flex items-baseline gap-1">
          {isPlus && plusPrice != null ? (
            <>
              <span className="flex items-center gap-0.5 text-sm font-bold text-[var(--mpm-red)]">
                ¥{fmt(plusPrice)}
                <span className="flex items-center rounded-sm bg-gradient-to-r from-amber-500 to-yellow-400 px-0.5 text-[8px] font-black text-amber-950">
                  <Crown className="h-2 w-2" />
                  PLUS
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground line-through">¥{fmt(product.origin)}</span>
            </>
          ) : (
            <>
              <span className="text-sm font-bold text-[var(--mpm-red)]">¥{fmt(product.price)}</span>
              <span className="text-[10px] text-muted-foreground line-through">¥{fmt(product.origin)}</span>
            </>
          )}
        </div>
        <p className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <span>{t('mallMp.card.sold', { n: product.sales.toLocaleString() })}</span>
          <span aria-hidden>·</span>
          <span>{t('mallMp.card.reviews', { n: stats.count })}</span>
        </p>
      </div>
    </button>
  )
}

export function CardSkeleton({ h }: { h: number }) {
  return (
    <div className="overflow-hidden rounded-xl bg-card shadow-sm">
      <div className="mpm-skeleton" style={{ height: h }} />
      <div className="space-y-2 p-2">
        <div className="mpm-skeleton h-3 w-full rounded" />
        <div className="mpm-skeleton h-3 w-2/3 rounded" />
        <div className="mpm-skeleton h-3 w-1/3 rounded" />
      </div>
    </div>
  )
}

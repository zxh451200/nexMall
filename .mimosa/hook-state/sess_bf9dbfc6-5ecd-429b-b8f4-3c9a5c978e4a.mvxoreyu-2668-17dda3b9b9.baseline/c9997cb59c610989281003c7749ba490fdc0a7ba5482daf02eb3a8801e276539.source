/**
 * ProductCard：京东式商品卡（信息流用）。
 * 平时只有图 + 信息；hover 时整卡出现 1px 红描边，右下角浮现 36px 红色圆形 ⊕ 加购按钮
 * （点击直接加购 + toast），底部滑出浅红「查看到手价」条；收藏心形 hover 显示。
 * 信息区：标题 12px 两行截断 → 彩色小 tag 行（自营/包邮/星选严选）→ 价格行（红色粗体 +
 * 删除线原价 + 右侧灰色已售）。
 */
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { type Product } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'
import { flyToCart, productPhoto } from './flyToCart'

export function formatSales(n: number): string {
  return n >= 10000 ? `${(n / 10000).toFixed(1)}w+` : n.toLocaleString()
}

export function ProductCard({ product }: { product: Product }) {
  const { t } = useTranslation()
  const store = useStore()
  const fav = store.favorites.includes(product.id)
  const showPlus = store.isPlus && product.plusPrice !== undefined
  const mainPrice = showPlus ? product.plusPrice! : product.price

  return (
    <div
      className="mpc-card group relative flex cursor-pointer flex-col overflow-hidden rounded-sm border border-transparent bg-white transition-[border-color,box-shadow,transform] hover:border-[var(--mpc-red)] hover:shadow-[0_4px_14px_rgba(0,0,0,0.1)]"
      onClick={() => store.openDetail(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') store.openDetail(product)
      }}
    >
      <div className="relative">
        <ArtImage product={product} className="aspect-square w-full" />
        {product.flash && (
          <span className="absolute start-2 top-2 bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">
            {t('mallPc.card.flashTag')}
          </span>
        )}
        {/* 收藏心形：hover 卡片时显示（联动收藏列表） */}
        <button
          type="button"
          aria-label={fav ? t('mallPc.card.favRemove') : t('mallPc.card.favAdd')}
          onClick={(e) => {
            e.stopPropagation()
            store.toggleFavorite(product.id)
          }}
          className={`absolute end-2 top-2 flex size-8 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur transition-all hover:scale-110 ${
            fav ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill={fav ? 'var(--mpc-red)' : 'none'} stroke={fav ? 'var(--mpc-red)' : 'currentColor'} strokeWidth="2" aria-hidden="true">
            <path d="M12 20.5s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.6a5.2 5.2 0 0 1 9.3 4.9c-1.8 4.3-9.3 9-9.3 9Z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* hover 右下角：36px 红色圆形 ⊕ 加购按钮（同样飞入购物车 + 顶部成功提示条） */}
        <button
          type="button"
          aria-label={t('mallPc.card.buy')}
          onClick={(e) => {
            e.stopPropagation()
            const btn = e.currentTarget
            store.showAddBanner({ productId: product.id, qty: 1 })
            flyToCart({ photo: productPhoto(product), fromEl: btn }, () => {
              store.addToCart(product.id, 'mallPc.spec.optA', 1)
              store.pulseCart()
            })
          }}
          className="absolute bottom-9 end-2.5 flex size-9 items-center justify-center rounded-full bg-[var(--mpc-red)] text-white opacity-0 shadow-md transition-all hover:bg-[var(--mpc-red-dark)] group-hover:opacity-100"
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-2.5 pb-8">
        <p className="line-clamp-2 min-h-[2.5em] text-xs leading-5 text-foreground/85">{t(product.nameKey)}</p>
        {/* tag 行：自营 / 包邮 / 星选严选 */}
        <p className="flex flex-wrap items-center gap-1">
          <span className="border border-[var(--mpc-red)] px-1 text-[10px] leading-[14px] text-[var(--mpc-red)]">{t('mallPc.card.tagSelf')}</span>
          <span className="bg-muted px-1 text-[10px] leading-[14px] text-muted-foreground">🚚 {t('mallPc.card.tagShip')}</span>
          <span className="bg-slate-100 px-1 text-[10px] leading-[14px] text-slate-500">{t('mallPc.card.tagSelect')}</span>
        </p>
        {/* 价格行 */}
        <p className="flex items-baseline gap-1.5">
          {showPlus && <span className="mpc-plus-red self-center">PLUS</span>}
          <span className="text-lg font-bold leading-none text-[var(--mpc-red)]">
            <span className="text-xs">¥</span>
            {mainPrice}
          </span>
          <span className="text-[11px] text-muted-foreground line-through">¥{showPlus ? product.price : product.original}</span>
          <span className="ms-auto text-[11px] text-muted-foreground">{t('mallPc.card.sold', { sold: formatSales(product.sales) })}</span>
        </p>
      </div>

      {/* hover 底部滑出：查看到手价 */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          store.openDetail(product)
        }}
        className="absolute inset-x-0 bottom-0 flex h-7 translate-y-full items-center justify-center bg-[var(--mpc-red-soft)] text-xs text-[var(--mpc-red)] transition-transform duration-150 group-hover:translate-y-0"
      >
        {t('mallPc.card.priceStrip')} ›
      </button>
    </div>
  )
}

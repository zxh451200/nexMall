import { useState } from 'react'
import { Check, Crown, Heart, Minus, Plus, ShoppingCart, Star, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { fmt, pick, plusPriceOf, productById, reviewStats, unitPriceOf } from './data'
import { QaSection } from './qa'
import { ReviewSection } from './review'
import { useMall, useZh } from './store'

export function ProductSheet({ productId }: { productId: string }) {
  const { t } = useTranslation()
  const zh = useZh()
  const product = productById(productId)
  const closeDetail = useMall((s) => s.closeDetail)
  const openSettle = useMall((s) => s.openSettle)
  const openPlus = useMall((s) => s.openPlus)
  const isPlus = useMall((s) => s.isPlus)
  const favorites = useMall((s) => s.favorites)
  const toggleFavorite = useMall((s) => s.toggleFavorite)
  const [skuId, setSkuId] = useState(product?.skus[0]?.id ?? '')
  const [qty, setQty] = useState(1)
  const [imgIdx, setImgIdx] = useState(0)
  const [heartPop, setHeartPop] = useState(0)
  const [tab, setTab] = useState<'goods' | 'reviews' | 'qa'>('goods')
  const stats = product ? reviewStats(product.id) : { rating: 5, count: 0 }

  if (!product) return null
  const sku = product.skus.find((s) => s.id === skuId) ?? product.skus[0]
  const unitPrice = unitPriceOf(product, sku, isPlus)
  const plusPrice = plusPriceOf(product, sku)
  const showPlusPrice = isPlus && plusPrice != null
  const fav = favorites.includes(product.id)

  const onFav = () => {
    const r = toggleFavorite(product.id)
    setHeartPop((h) => h + 1)
    toast.success(r === 'add' ? t('mallMp.detail.favAdded') : t('mallMp.detail.favRemoved'))
  }

  const onAddCart = () => {
    useMall.getState().addToCart(product.id, sku.id, qty)
    toast.success(t('mallMp.detail.addedToast'))
    closeDetail()
  }

  const onBuyNow = () => {
    openSettle([{ productId: product.id, skuId: sku.id, qty }])
  }

  return (
    <div className="absolute inset-0 z-40">
      <button
        type="button"
        aria-label={t('mallMp.common.close')}
        onClick={closeDetail}
        className="mpm-fade-in absolute inset-0 bg-black/50"
      />
      <div className="mpm-sheet-up absolute inset-x-0 bottom-0 max-h-[86%] overflow-hidden rounded-t-2xl bg-background shadow-2xl">
        <div className="flex max-h-[80vh] flex-col">
          <div className="mpm-no-scrollbar relative flex-1 overflow-y-auto overscroll-contain">
            {/* 关闭按钮 */}
            <button
              type="button"
              aria-label={t('mallMp.common.close')}
              onClick={closeDetail}
              className="absolute end-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-black/30 text-white backdrop-blur transition-transform active:scale-90"
            >
              <X className="h-4 w-4" />
            </button>

            {/* 多图轮播 */}
            <div
              className="mpm-snap flex w-full overflow-x-auto"
              style={{ scrollbarWidth: 'none' }}
              onScroll={(e) => {
                const el = e.currentTarget
                setImgIdx(Math.round(el.scrollLeft / el.clientWidth))
              }}
            >
              {product.images.map((g, i) => (
                <div key={i} className={`relative h-64 w-full bg-gradient-to-br ${g}`}>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-40" aria-hidden>
                    <circle cx="78" cy="22" r="30" fill="white" fillOpacity="0.35" />
                    <circle cx="18" cy="82" r="24" fill="white" fillOpacity="0.3" />
                    <circle cx="70" cy="78" r="13" fill="white" fillOpacity="0.28" />
                  </svg>
                  <span className="absolute bottom-2 start-4 rounded-full bg-black/20 px-2 py-0.5 text-[10px] text-white">
                    {i + 1} / {product.images.length}
                  </span>
                </div>
              ))}
            </div>
            <div className="absolute bottom-3 start-1/2 flex -translate-x-1/2 gap-1.5">
              {product.images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === imgIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>

            {/* 商品 / 评价 / 问大家 标签切换 */}
            <div className="sticky top-0 z-[5] flex border-b bg-background">
              {([
                { key: 'goods', label: t('mallMp.detail.tabGoods') },
                { key: 'reviews', label: t('mallMp.detail.tabReviews', { n: stats.count }) },
                { key: 'qa', label: t('mallMp.qa.tab') },
              ] as const).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`relative min-h-[44px] flex-1 text-sm transition-colors ${
                    tab === key ? 'font-bold text-[var(--mpm-red)]' : 'text-muted-foreground'
                  }`}
                >
                  {label}
                  {tab === key && (
                    <span className="absolute inset-x-8 bottom-0 h-0.5 rounded-full bg-[var(--mpm-red)]" />
                  )}
                </button>
              ))}
            </div>

            {tab === 'reviews' ? (
              <div className="p-4">
                <ReviewSection productId={product.id} />
              </div>
            ) : tab === 'qa' ? (
              <div className="p-4 pb-0">
                <QaSection productId={product.id} />
              </div>
            ) : (
            <div className="space-y-3 p-4">
              {/* 价格（切换 SKU 时弹出动画）：PLUS 生效时显示会员价 + 划线原价 */}
              <div key={sku.id} className="mpm-pop flex items-end justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-[var(--mpm-red)]">¥{fmt(unitPrice)}</span>
                  {showPlusPrice && (
                    <span className="flex items-center gap-0.5 rounded-sm bg-gradient-to-r from-amber-500 to-yellow-400 px-1 py-px text-[9px] font-black text-amber-950">
                      <Crown className="h-2.5 w-2.5" />
                      PLUS
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground line-through">
                    ¥{fmt(product.origin + sku.delta)}
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {t('mallMp.detail.sales', { n: product.sales.toLocaleString() })}
                </span>
              </div>

              {/* 未开通 PLUS 但商品有会员价：开通引导 */}
              {!isPlus && plusPrice != null && (
                <button
                  type="button"
                  onClick={openPlus}
                  className="flex min-h-[36px] w-full items-center gap-1.5 rounded-lg bg-gradient-to-r from-zinc-900 to-amber-950 px-2.5 text-start text-[11px] text-amber-200"
                >
                  <Crown className="h-3.5 w-3.5 shrink-0 text-[var(--mpm-gold)]" />
                  {t('mallMp.plus.priceHint', { n: fmt(plusPrice) })}
                  <span className="ms-auto font-semibold">{t('mallMp.plus.priceHintGo')}</span>
                </button>
              )}

              <p className="text-sm font-semibold leading-5 text-foreground">{pick(product.name, zh)}</p>
              <p className="text-xs text-muted-foreground">{pick(product.desc, zh)}</p>

              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((tag) => (
                  <span key={tag.zh} className="rounded bg-[var(--mpm-red)]/10 px-2 py-0.5 text-[10px] text-[var(--mpm-red)]">
                    {pick(tag, zh)}
                  </span>
                ))}
              </div>

              {/* SKU 选择 */}
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">{t('mallMp.detail.skuLabel')}</p>
                <div className="flex flex-wrap gap-2">
                  {product.skus.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSkuId(s.id)}
                      className={`mpm-press-sm flex min-h-[40px] items-center gap-1 rounded-full border px-4 text-xs transition-colors ${
                        s.id === sku.id
                          ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)]/10 font-semibold text-[var(--mpm-red)]'
                          : 'border-border text-foreground'
                      }`}
                    >
                      {s.id === sku.id && <Check className="h-3 w-3" />}
                      {pick(s.label, zh)}
                      {s.delta > 0 && <span className="opacity-70">+{s.delta}</span>}
                    </button>
                  ))}
                </div>
              </div>

              {/* 数量 */}
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">{t('mallMp.detail.qty')}</p>
                <div className="flex items-center overflow-hidden rounded-full border">
                  <button
                    type="button"
                    aria-label={t('mallMp.cart.decrease')}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="grid h-9 w-9 place-items-center text-muted-foreground transition-transform active:scale-75 active:bg-muted"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span key={qty} className="mpm-pop w-10 text-center text-sm font-semibold tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    aria-label={t('mallMp.cart.increase')}
                    onClick={() => setQty((q) => Math.min(99, q + 1))}
                    className="grid h-9 w-9 place-items-center text-[var(--mpm-red)] transition-transform active:scale-75 active:bg-muted"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* 服务承诺（装饰行） */}
              <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-2.5 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Star className="h-3 w-3 text-[var(--mpm-gold)]" /> {t('mallMp.detail.svc1')}
                </span>
                <span className="flex items-center gap-1">
                  <Check className="h-3 w-3 text-[var(--mpm-red)]" /> {t('mallMp.detail.svc2')}
                </span>
              </div>
            </div>
            )}
          </div>

          {/* 底部操作栏 */}
          <div className="flex shrink-0 items-center gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={onFav}
              aria-label={t('mallMp.detail.fav')}
              className="mpm-press flex h-12 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl text-muted-foreground"
            >
              <Heart
                key={heartPop}
                className={`mpm-heart h-5 w-5 ${fav ? 'fill-[var(--mpm-pink)] text-[var(--mpm-pink)]' : ''}`}
              />
              <span className="text-[9px]">{t('mallMp.detail.fav')}</span>
            </button>
            <button
              type="button"
              onClick={onAddCart}
              className="mpm-press flex h-12 flex-1 items-center justify-center gap-1.5 rounded-full border-2 border-[var(--mpm-red)] bg-background text-sm font-bold text-[var(--mpm-red)]"
            >
              <ShoppingCart className="h-4 w-4" />
              {t('mallMp.detail.addCart')}
            </button>
            <button
              type="button"
              onClick={onBuyNow}
              className="mpm-press h-12 flex-1 rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-sm font-bold text-white shadow"
            >
              {t('mallMp.detail.buyNow')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

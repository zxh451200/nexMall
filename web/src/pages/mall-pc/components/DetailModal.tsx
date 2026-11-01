/**
 * 商品详情弹层：「商品详情 / 用户评价」双页签。
 * 详情页签：多图切换、店铺名入口、规格选择、数量步进、加入购物车、规格参数表、图文描述（SVG 占位）。
 * 评价页签：评分总览、标签筛选、评价列表（见 ReviewsPanel）。
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore, type DetailTab } from '../store'
import { reviewCount, SHOP_MAP, SPEC_LABEL_KEY, SPEC_OPTIONS, SPEC_TABLE } from '../data'
import { ArtImage } from './ArtImage'
import { formatSales } from './ProductCard'
import { ReviewsPanel } from './ReviewsPanel'
import { QaPanel } from './QaPanel'

export function DetailModal() {
  const { t } = useTranslation()
  const store = useStore()
  const product = store.detail
  const tab = store.detailTab
  const [spec, setSpec] = useState(SPEC_OPTIONS[0])
  const [qty, setQtyLocal] = useState(1)
  const [imgIdx, setImgIdx] = useState(0)

  useEffect(() => {
    if (product) {
      setSpec(SPEC_OPTIONS[0])
      setQtyLocal(1)
      setImgIdx(0)
    }
  }, [product])

  useEffect(() => {
    if (!product) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.closeDetail()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [product, store])

  if (!product) return null
  const fav = store.favorites.includes(product.id)
  const showPlus = store.isPlus && product.plusPrice !== undefined
  const price = showPlus ? product.plusPrice! : product.flash ? product.flash.price : product.price
  const strikePrice = showPlus ? product.price : product.original
  const shop = SHOP_MAP[product.shop]
  const rCount = reviewCount(product.id)

  const tabs: { key: DetailTab; label: string }[] = [
    { key: 'info', label: t('mallPc.detail.tabInfo') },
    { key: 'reviews', label: `${t('mallPc.detail.tabReviews')} (${rCount})` },
    { key: 'qa', label: t('mallPc.detail.tabQa') },
  ]

  return (
    <div className="mpc-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4" onClick={store.closeDetail} role="dialog" aria-modal="true" aria-label={t(product.nameKey)}>
      <div className="mpc-modal flex w-full max-w-3xl max-h-[88vh] flex-col overflow-y-auto rounded-xl bg-background shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* 标题 + 页签 */}
        <div className="sticky top-0 z-10 border-b bg-background px-4 pt-4 md:px-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="text-base font-semibold leading-snug md:text-lg">{t(product.nameKey)}</h3>
            <button
              type="button"
              onClick={store.closeDetail}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label={t('mallPc.detail.close')}
            >
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <div className="mt-2 flex gap-6" role="tablist">
            {tabs.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                data-active={tab === key}
                onClick={() => store.setDetailTab(key)}
                className={`mpc-tab min-h-9 px-1 text-sm font-medium transition ${
                  tab === key ? 'text-[var(--mpc-red)]' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 md:p-5">
          {tab === 'reviews' ? (
            <ReviewsPanel key={product.id} product={product} />
          ) : tab === 'qa' ? (
            <QaPanel key={product.id} product={product} />
          ) : (
            <>
              <div className="flex flex-col gap-5 md:flex-row">
                {/* 左：多图切换 */}
                <div className="shrink-0 md:w-[300px]">
                  <ArtImage product={product} variant={imgIdx} className="aspect-square w-full rounded-lg" />
                  <div className="mt-2 flex gap-2">
                    {[0, 1, 2].map((i) => (
                      <button
                        key={i}
                        type="button"
                        aria-label={`${t('mallPc.detail.image')} ${i + 1}`}
                        onClick={() => setImgIdx(i)}
                        className={`overflow-hidden rounded border-2 transition ${i === imgIdx ? 'border-[var(--mpc-red)]' : 'border-transparent opacity-70 hover:opacity-100'}`}
                      >
                        <ArtImage product={product} variant={i} className="h-14 w-14" />
                      </button>
                    ))}
                  </div>

                  {/* 店铺入口 */}
                  {shop && (
                    <button
                      type="button"
                      onClick={() => store.openShop(shop.id)}
                      className="mt-3 flex w-full items-center gap-2 rounded-md border border-border p-2.5 text-start transition hover:border-[var(--mpc-red)]"
                    >
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ background: `linear-gradient(135deg, var(--mpc-art-${shop.art}a), var(--mpc-art-${shop.art}b))` }}
                      >
                        <shop.icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{t(shop.nameKey)}</span>
                        <span className="block text-xs text-muted-foreground">{t('mallPc.shop.visitHint')}</span>
                      </span>
                      <span className="shrink-0 rounded-full border border-[var(--mpc-red)] px-2.5 py-0.5 text-xs text-[var(--mpc-red)]">
                        {t('mallPc.shop.visit')}
                      </span>
                    </button>
                  )}
                </div>

                {/* 右：信息与操作 */}
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="rounded-md bg-[var(--mpc-red-soft)] p-3">
                    <p className="flex flex-wrap items-baseline gap-2">
                      {showPlus && <span className="mpc-plus-red self-center">PLUS</span>}
                      <span className="text-2xl font-bold text-[var(--mpc-red)]">
                        <span className="text-sm">¥</span>
                        {price}
                      </span>
                      {product.flash && !showPlus && <span className="rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">{t('mallPc.detail.flashPrice')}</span>}
                      <span className="text-sm text-muted-foreground line-through">¥{strikePrice}</span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {showPlus
                        ? t('mallPc.detail.plusPrice')
                        : product.flash
                          ? t('mallPc.detail.flashPrice')
                          : ''}
                      {showPlus && ' · '}
                      {t('mallPc.card.sold', { sold: formatSales(product.sales) })} · {t('mallPc.detail.rating', { rating: product.rating })}
                    </p>
                  </div>

                  {/* 规格选择 */}
                  <div className="mt-4">
                    <p className="mb-1.5 text-sm text-muted-foreground">{t(SPEC_LABEL_KEY)}</p>
                    <div className="flex flex-wrap gap-2">
                      {SPEC_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSpec(opt)}
                          className={`min-h-9 rounded-sm border px-3 text-sm transition ${
                            spec === opt
                              ? 'border-[var(--mpc-red)] bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]'
                              : 'border-border hover:border-[var(--mpc-red)]'
                          }`}
                        >
                          {t(opt)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 数量步进 */}
                  <div className="mt-4 flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">{t('mallPc.detail.qty')}</span>
                    <div className="flex items-center rounded-sm border">
                      <button type="button" className="flex size-9 items-center justify-center text-lg transition hover:bg-muted" onClick={() => setQtyLocal((q) => Math.max(1, q - 1))} aria-label="-">
                        −
                      </button>
                      <span className="w-10 text-center text-sm tabular-nums">{qty}</span>
                      <button type="button" className="flex size-9 items-center justify-center text-lg transition hover:bg-muted" onClick={() => setQtyLocal((q) => Math.min(99, q + 1))} aria-label="+">
                        +
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        store.addToCart(product.id, spec, qty)
                        store.showToast('mallPc.cart.addSuccess')
                        store.closeDetail()
                      }}
                      className="min-h-11 flex-1 rounded-sm bg-[var(--mpc-red)] text-sm font-semibold text-white transition hover:bg-[var(--mpc-red-dark)]"
                    >
                      {t('mallPc.detail.addCart')}
                    </button>
                    <button
                      type="button"
                      onClick={() => store.toggleFavorite(product.id)}
                      className={`flex min-h-11 items-center gap-1.5 rounded-sm border px-4 text-sm transition ${
                        fav ? 'border-[var(--mpc-red)] text-[var(--mpc-red)]' : 'border-border hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]'
                      }`}
                    >
                      <svg viewBox="0 0 24 24" className="size-4" fill={fav ? 'var(--mpc-red)' : 'none'} stroke={fav ? 'var(--mpc-red)' : 'currentColor'} strokeWidth="2" aria-hidden="true">
                        <path d="M12 20.5s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.6a5.2 5.2 0 0 1 9.3 4.9c-1.8 4.3-9.3 9-9.3 9Z" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {fav ? t('mallPc.detail.faved') : t('mallPc.detail.fav')}
                    </button>
                  </div>
                </div>
              </div>

              {/* 规格参数表 */}
              <section className="mt-6">
                <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                  <span className="h-3.5 w-1 rounded bg-[var(--mpc-red)]" aria-hidden="true" />
                  {t('mallPc.detail.specTable')}
                </h4>
                <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2">
                  {SPEC_TABLE.map((row) => (
                    <div key={row.labelKey} className="flex items-center gap-2 bg-background px-3 py-2 text-sm">
                      <dt className="w-20 shrink-0 text-muted-foreground">{t(row.labelKey)}</dt>
                      <dd className="min-w-0 truncate">{t(row.valueKey)}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* 图文描述（SVG 占位） */}
              <section className="mt-6">
                <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                  <span className="h-3.5 w-1 rounded bg-[var(--mpc-red)]" aria-hidden="true" />
                  {t('mallPc.detail.richDesc')}
                </h4>
                {(['p1', 'p2', 'p3'] as const).map((k, i) => (
                  <div key={k} className="mb-3 overflow-hidden rounded-md border border-border last:mb-0">
                    <ArtImage product={product} variant={i} className="aspect-[3/1] w-full" />
                    <p className="px-3 py-2.5 text-sm leading-relaxed text-muted-foreground">{t(`mallPc.ddesc.${k}`)}</p>
                  </div>
                ))}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

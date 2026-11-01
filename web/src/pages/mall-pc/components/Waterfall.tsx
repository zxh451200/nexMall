/**
 * 全部商品 · 京东搜索列表页式统一网格：
 * - 2~5 列等高白卡网格（按行严格对齐，非瀑布流），卡片间留白浮在浅灰页底上；
 * - 底部居中「加载更多」（mock loading，末页「没有更多了」）；
 * - 排序栏滚动越过商品区顶部时 sticky 吸顶（白底 + 底部细边框 + 吸顶阴影）。
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PRODUCTS, PROMO_PHOTO } from '../data'
import { useStore } from '../store'
import { ProductCard } from './ProductCard'
import { FloorTitle } from './Floors'
import { Reveal } from './Reveal'
import { SortBar, sortProducts, type PriceDir, type SortKey } from './SortBar'

const PAGE = 12

/** 精选热点词条云卡（穿插在信息流里，京东式） */
function HotWordsCard() {
  const { t } = useTranslation()
  const store = useStore()
  const words = Array.from({ length: 10 }, (_, i) => `mallPc.wf.w${i + 1}`)
  return (
    <div className="rounded-sm border border-[var(--mpc-line)] bg-white p-3">
      <p className="mb-2 text-sm font-semibold text-[var(--mpc-red)]">{t('mallPc.wf.hotTitle')}</p>
      <div className="grid grid-cols-2 gap-1.5">
        {words.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className="truncate rounded-full bg-[var(--mpc-topbar)] px-2.5 py-1.5 text-start text-xs text-muted-foreground transition-colors hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]"
          >
            {t(k)}
          </button>
        ))}
      </div>
    </div>
  )
}

/** 大红促销卡（穿插在信息流里，占满一卡位） */
function PromoCard() {
  const { t } = useTranslation()
  const store = useStore()
  return (
    <div
      className="relative flex flex-col items-start justify-center gap-2 overflow-hidden rounded-sm p-4 text-white"
      style={{ background: 'linear-gradient(155deg, #e33025 0%, #c81623 55%, #8f1015 100%)' }}
    >
      {PROMO_PHOTO && <img src={PROMO_PHOTO} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-40" aria-hidden="true" />}
      <p className="relative text-xl font-bold leading-snug">{t('mallPc.wf.promoTitle')}</p>
      <p className="relative text-xs text-white/85">{t('mallPc.wf.promoSub')}</p>
      <button
        type="button"
        onClick={() => store.showToast('mallPc.toast.demoOnly')}
        className="relative mt-1 bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--mpc-red)] transition-transform hover:scale-105"
      >
        {t('mallPc.wf.promoCta')}
      </button>
    </div>
  )
}

export function Waterfall() {
  const { t } = useTranslation()
  const [sortKey, setSortKey] = useState<SortKey>('default')
  const [priceDir, setPriceDir] = useState<PriceDir>('asc')
  const [visible, setVisible] = useState(PAGE)
  const [loading, setLoading] = useState(false)
  const [stuck, setStuck] = useState(false)

  useEffect(() => {
    setVisible(PAGE)
  }, [sortKey, priceDir])

  const sorted = useMemo(() => sortProducts(PRODUCTS, sortKey, priceDir), [sortKey, priceDir])
  const done = visible >= sorted.length

  const loadMore = () => {
    if (loading || done) return
    setLoading(true)
    window.setTimeout(() => {
      setVisible((v) => Math.min(v + PAGE, sorted.length))
      setLoading(false)
    }, 600)
  }

  // 排序栏吸顶阴影：滚动越过商品区顶部后加阴影（阈值取楼层标题高度）
  useEffect(() => {
    const onScroll = () => {
      const top = window.scrollY || document.documentElement.scrollTop
      setStuck(top > 900)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <Reveal className="scroll-mt-20">
      <section id="mpc-floor-list">
        <FloorTitle titleKey="mallPc.list.title" subKey="mallPc.list.sub" tone={2} />

        {/* 排序栏：吸顶（组合吸顶行高约 84px，避开其下） */}
        <div
          className={`sticky top-[84px] z-40 border-b border-[var(--mpc-line)] bg-white transition-shadow ${
            stuck ? 'shadow-[0_2px_8px_rgba(0,0,0,0.08)]' : ''
          }`}
        >
          <SortBar
            sortKey={sortKey}
            priceDir={priceDir}
            onChange={(key, dir) => {
              setSortKey(key)
              setPriceDir(dir)
            }}
          />
        </div>

        {/* 统一网格：按行对齐的等高白卡，穿插热点卡与促销卡，留白浮在浅灰页底上 */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {sorted.slice(0, visible).flatMap((p, i): ReactNode[] => {
            const cell = [<ProductCard key={p.id} product={p} />]
            if (i === 4) cell.push(<HotWordsCard key="wf-hot" />)
            if (i === 9) cell.push(<PromoCard key="wf-promo" />)
            return cell
          })}
        </div>

        {/* 加载更多 */}
        <div className="flex justify-center pb-2 pt-3">
          {done ? (
            <span className="text-xs text-muted-foreground">{t('mallPc.wf.noMore')}</span>
          ) : (
            <button
              type="button"
              onClick={loadMore}
              disabled={loading}
              className="flex min-h-9 min-w-40 items-center justify-center gap-2 border border-[var(--mpc-line)] bg-white px-6 text-sm text-muted-foreground transition-colors hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)] disabled:opacity-60"
            >
              {loading && (
                <span className="size-3.5 animate-spin rounded-full border-2 border-[var(--mpc-red)] border-t-transparent" aria-hidden="true" />
              )}
              {loading ? t('mallPc.wf.loading') : t('mallPc.wf.loadMore')}
            </button>
          )}
        </div>
      </section>
    </Reveal>
  )
}

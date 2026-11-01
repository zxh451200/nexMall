/**
 * 滚动吸顶组合行（京东招牌交互）：滚动越过首屏后出现，sticky 吸顶。
 * 上行：缩小的 logo + 搜索框 + 购物车按钮（白底）；下行：emoji 频道标签行
 * （为你推荐❤ / 数码电器📱 / 家用电器🧺 / 服饰内衣👕 / 美妆个护💄 / 食品生鲜🍎 /
 * 家居家装🛋️ / 母婴玩具🧸 / 图书文娱📚），当前频道红字 + 底部红色短横线，点击过滤；
 * 在后台布局内监听 #main-content，公开入口回退监听 window。
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CATEGORIES } from '../data'
import { useStore } from '../store'

const TAG_EMOJI: Record<string, string> = {
  c1: '📱',
  c2: '🧺',
  c3: '👕',
  c4: '💄',
  c5: '🍎',
  c6: '🛋️',
  c7: '🧸',
  c8: '📚',
}

function TopScroller(): HTMLElement | null {
  return document.getElementById('main-content')
}

export function StickyCombo() {
  const { t } = useTranslation()
  const store = useStore()
  const [show, setShow] = useState(false)
  const [kw, setKw] = useState('')

  useEffect(() => {
    const scroller = TopScroller()
    const onScroll = () => {
      const top = scroller ? scroller.scrollTop : (window.scrollY || document.documentElement.scrollTop)
      setShow(top > 450)
    }
    if (scroller) scroller.addEventListener('scroll', onScroll, { passive: true })
    else window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => {
      if (scroller) scroller.removeEventListener('scroll', onScroll)
      else window.removeEventListener('scroll', onScroll)
    }
  }, [])

  if (!show) return null
  const activeCat = store.catFilter?.cat ?? null

  return (
    <div className="sticky top-0 z-[55] hidden border-b border-[var(--mpc-line)] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] md:block">
      {/* 上行：logo + 搜索 + 购物车 */}
      <div className="mpc-container flex h-12 items-center gap-5 px-2">
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
          <svg viewBox="0 0 44 44" className="size-7">
            <rect width="44" height="44" rx="8" fill="var(--mpc-red)" />
            <path d="M22 8l3.4 8.2 8.8.7-6.7 5.8 2 8.6L22 26.6l-7.5 4.7 2-8.6-6.7-5.8 8.8-.7z" fill="#fff" />
          </svg>
          <span className="text-sm font-bold text-[var(--mpc-red)]">星选优选</span>
        </div>
        <div className="flex h-8 min-w-0 max-w-lg flex-1 items-center border-2 border-[var(--mpc-red)]">
          <input
            value={kw}
            onChange={(e) => setKw(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                store.setSearch(kw)
                window.scrollTo({ top: 0, behavior: 'smooth' })
                document.getElementById('mpc-floor-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            }}
            aria-label={t('mallPc.search.placeholder')}
            className="h-full min-w-0 flex-1 bg-transparent px-2.5 text-xs outline-none"
          />
          <button
            type="button"
            onClick={() => {
              store.setSearch(kw)
              document.getElementById('mpc-floor-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
            className="flex h-full shrink-0 items-center bg-[var(--mpc-red)] px-4 text-xs font-medium tracking-widest text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
          >
            {t('mallPc.search.btnWide')}
          </button>
        </div>
        <button
          type="button"
          onClick={() => store.setCartOpen(true)}
          className="relative flex h-8 shrink-0 items-center gap-1.5 border border-[var(--mpc-red)] px-3 text-xs text-[var(--mpc-red)] transition-colors hover:bg-[var(--mpc-red-soft)]"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="9" cy="20" r="1.6" />
            <circle cx="17" cy="20" r="1.6" />
            <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 8H6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {t('mallPc.fb.cart')}
          {store.cartCount > 0 && (
            <span className="absolute -top-1.5 -end-1.5 flex min-w-[16px] items-center justify-center rounded-full bg-[var(--mpc-red)] px-1 text-[9px] font-bold leading-4 text-white">
              {store.cartCount}
            </span>
          )}
        </button>
      </div>

      {/* 下行：emoji 频道标签行 */}
      <div className="mpc-container mpc-no-scrollbar flex h-9 items-center gap-6 overflow-x-auto px-2 text-sm">
        <button
          type="button"
          onClick={() => {
            store.clearFilters()
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className={`mpc-tab relative flex h-full shrink-0 items-center transition-colors ${
            activeCat === null ? 'font-medium text-[var(--mpc-red)]' : 'text-foreground/80 hover:text-[var(--mpc-red)]'
          }`}
        >
          {t('mallPc.sticky.recommend')} <span className="ms-0.5" aria-hidden="true">❤</span>
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              store.setCatFilter({ cat: c.id })
              document.getElementById('mpc-floor-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
            className={`mpc-tab relative flex h-full shrink-0 items-center transition-colors ${
              activeCat === c.id ? 'font-medium text-[var(--mpc-red)]' : 'text-foreground/80 hover:text-[var(--mpc-red)]'
            }`}
          >
            {t(c.nameKey)}
            <span className="ms-0.5" aria-hidden="true">
              {TAG_EMOJI[c.id]}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

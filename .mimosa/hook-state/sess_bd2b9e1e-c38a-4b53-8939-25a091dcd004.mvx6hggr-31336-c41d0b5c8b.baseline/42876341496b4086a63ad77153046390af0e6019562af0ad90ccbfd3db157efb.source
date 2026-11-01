/**
 * 右侧悬浮工具条：楼层锚点导航（点击平滑滚动 + IntersectionObserver 滚动高亮）、
 * 购物车/收藏入口（角标联动）、二维码占位（hover 提示 + 扫描线动画）、回到顶部（滚动后出现）。
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../store'

function getScroller(): HTMLElement | null {
  return document.getElementById('main-content')
}

const ANCHORS = [
  { id: 'mpc-floor-flash', key: 'mallPc.flash.title' },
  { id: 'mpc-floor-f1', key: 'mallPc.nav.f1' },
  { id: 'mpc-floor-f2', key: 'mallPc.nav.f2' },
  { id: 'mpc-floor-f3', key: 'mallPc.nav.f3' },
  { id: 'mpc-floor-coupon', key: 'mallPc.nav.coupon' },
] as const

function FavIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.6a5.2 5.2 0 0 1 9.3 4.9c-1.8 4.3-9.3 9-9.3 9Z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="9" cy="20" r="1.6" />
      <circle cx="17" cy="20" r="1.6" />
      <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 8H6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function QrDots() {
  const cells: boolean[] = []
  let seed = 7
  for (let i = 0; i < 81; i++) {
    seed = (seed * 31 + 17) % 97
    cells.push(seed % 3 !== 0)
  }
  return (
    <svg viewBox="0 0 9 9" className="h-auto w-full text-foreground" aria-hidden="true">
      {cells.map((on, i) =>
        on ? <rect key={i} x={i % 9} y={Math.floor(i / 9)} width="0.9" height="0.9" fill="currentColor" /> : null,
      )}
    </svg>
  )
}

export function FloatBar() {
  const { t } = useTranslation()
  const store = useStore()
  const [showTop, setShowTop] = useState(false)
  const [active, setActive] = useState<string>('')
  const [qrOpen, setQrOpen] = useState(false)

  // 回到顶部按钮：滚动超过可视区 1/3 出现
  useEffect(() => {
    const scroller = getScroller()
    if (!scroller) return
    const onScroll = () => setShowTop(scroller.scrollTop > scroller.clientHeight / 3)
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [])

  // 楼层滚动高亮
  useEffect(() => {
    const scroller = getScroller()
    if (!scroller || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id)
        }
      },
      { root: scroller, rootMargin: '-35% 0px -55% 0px' },
    )
    for (const a of ANCHORS) {
      const el = document.getElementById(a.id)
      if (el) io.observe(el)
    }
    return () => io.disconnect()
  }, [])

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const btn = 'flex size-11 items-center justify-center rounded-md text-muted-foreground transition hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]'

  return (
    <div className="fixed bottom-24 end-3 z-50 flex flex-col items-center gap-2 md:end-4">
      {/* 楼层锚点（仅桌面显示） */}
      <nav className="hidden flex-col gap-0.5 overflow-hidden rounded-lg border bg-background p-1 shadow-lg md:flex" aria-label={t('mallPc.fb.anchors')}>
        {ANCHORS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => go(a.id)}
            className={`min-h-9 rounded px-2 text-xs transition ${
              active === a.id ? 'bg-[var(--mpc-red)] text-white' : 'text-muted-foreground hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]'
            }`}
          >
            {t(a.key)}
          </button>
        ))}
      </nav>

      <div className="flex flex-col gap-0.5 rounded-lg border bg-background p-1 shadow-lg">
        {/* 收藏 */}
        <button type="button" className={btn} onClick={() => store.setFavOpen(true)} aria-label={t('mallPc.top.favorites')}>
          <FavIcon />
        </button>
        {/* 购物车 */}
        <button type="button" className={`${btn} relative`} onClick={() => store.setCartOpen(true)} aria-label={t('mallPc.top.cart')}>
          <CartIcon />
          {store.cartCount > 0 && (
            <span className="absolute end-0.5 top-0.5 flex min-w-[16px] items-center justify-center rounded-full bg-[var(--mpc-red)] px-1 text-[10px] font-bold leading-4 text-white">
              {store.cartCount}
            </span>
          )}
        </button>
        {/* 二维码占位 */}
        <div className="relative" onMouseEnter={() => setQrOpen(true)} onMouseLeave={() => setQrOpen(false)}>
          <button type="button" className={btn} aria-label={t('mallPc.fb.qr')}>
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="4" y="4" width="6" height="6" rx="1" />
              <rect x="14" y="4" width="6" height="6" rx="1" />
              <rect x="4" y="14" width="6" height="6" rx="1" />
              <path d="M14 14h3v3h-3zM20 17v3h-3" strokeLinecap="round" />
            </svg>
          </button>
          {qrOpen && (
            <div className="mpc-flyout absolute bottom-0 end-full me-2 !visible !opacity-100 w-32 rounded-lg border bg-background p-2 text-center shadow-xl" style={{ transform: 'none' }}>
              <div className="relative overflow-hidden rounded border p-1.5">
                <QrDots />
                <span className="mpc-qr-scan" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">{t('mallPc.fb.qrTip')}</p>
            </div>
          )}
        </div>
        {/* 回到顶部 */}
        <button
          type="button"
          className={`${btn} ${showTop ? 'opacity-100' : 'pointer-events-none opacity-0'} transition-all`}
          onClick={() => getScroller()?.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={t('mallPc.fb.top')}
          tabIndex={showTop ? 0 : -1}
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 19V5m-6 6 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}

/**
 * 右侧浮动窄条（京东式，白底 + 细边框 + 轻阴影，贴右边缘）：
 * 竖排图标 + 10px 灰字（购物车带红色数量角标 / 我的 / 联系客服 / 每日签到 / 意见反馈 /
 * 回到顶部），hover 图标与文字变红；回到顶部滚动超 600px 后出现；
 * 在后台布局内监听 #main-content，公开入口回退监听 window。
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from '../store'

function getScroller(): HTMLElement | null {
  return document.getElementById('main-content')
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

function HeadsetIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 12a8 8 0 0 1 16 0" strokeLinecap="round" />
      <rect x="3" y="12" width="4" height="6" rx="1.5" />
      <rect x="17" y="12" width="4" height="6" rx="1.5" />
      <path d="M19 18v1a2 2 0 0 1-2 2h-4" strokeLinecap="round" />
    </svg>
  )
}

function CalendarCheck() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4m8-4v4m-7 7 2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function MessageIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-4 3.5V6a1 1 0 0 1 1-1Z" strokeLinejoin="round" />
      <path d="M8 10h8M8 13.5h5" strokeLinecap="round" />
    </svg>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" strokeLinecap="round" />
    </svg>
  )
}

export function FloatBar() {
  const { t } = useTranslation()
  const store = useStore()
  const [showTop, setShowTop] = useState(false)

  // 回到顶部：滚动超过 600px 出现（后台为内部滚动容器，公开入口回退 window）
  useEffect(() => {
    const scroller = getScroller()
    const onScroll = () => {
      const top = scroller ? scroller.scrollTop : (window.scrollY || document.documentElement.scrollTop)
      setShowTop(top > 600)
    }
    if (scroller) {
      scroller.addEventListener('scroll', onScroll, { passive: true })
    } else {
      window.addEventListener('scroll', onScroll, { passive: true })
    }
    onScroll()
    return () => {
      if (scroller) scroller.removeEventListener('scroll', onScroll)
      else window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const scrollTop = () => {
    const scroller = getScroller()
    if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' })
    else window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const items = [
    { key: 'cart', icon: CartIcon, label: t('mallPc.fb.cart'), onClick: () => store.setCartOpen(true), count: store.cartCount },
    { key: 'mine', icon: UserIcon, label: t('mallPc.fb.mine'), onClick: () => store.showToast('mallPc.toast.demoOnly') },
    { key: 'service', icon: HeadsetIcon, label: t('mallPc.fb.service'), onClick: () => store.showToast('mallPc.toast.demoOnly') },
    { key: 'checkin', icon: CalendarCheck, label: t('mallPc.fb.checkin'), onClick: () => store.showToast('mallPc.toast.demoOnly') },
    { key: 'feedback', icon: MessageIcon, label: t('mallPc.fb.feedback'), onClick: () => store.showToast('mallPc.toast.demoOnly') },
  ]

  const itemCls =
    'relative flex h-[54px] w-[52px] flex-col items-center justify-center gap-0.5 text-muted-foreground transition-colors hover:text-[var(--mpc-red)]'

  return (
    <div
      className="mpc-whitebar fixed bottom-24 end-0 z-50 hidden flex-col rounded-s-sm border-e-0 md:flex"
      role="navigation"
      aria-label={t('mallPc.fb.barLabel')}
    >
      {items.map((item) => (
        <button key={item.key} type="button" onClick={item.onClick} className={itemCls} aria-label={item.label}>
          <item.icon />
          <span className="text-[10px] leading-3">{item.label}</span>
          {typeof item.count === 'number' && item.count > 0 && (
            <span className="absolute end-1 top-1 flex min-w-[15px] items-center justify-center rounded-full bg-[var(--mpc-red)] px-0.5 text-[9px] font-bold leading-[15px] text-white">
              {item.count}
            </span>
          )}
        </button>
      ))}

      {/* 回到顶部：滚动超 600px 出现 */}
      <button
        type="button"
        onClick={scrollTop}
        aria-label={t('mallPc.fb.top')}
        tabIndex={showTop ? 0 : -1}
        className={`${itemCls} border-t border-[var(--mpc-line)] transition-all ${
          showTop ? 'opacity-100' : 'pointer-events-none h-0 overflow-hidden border-t-0 opacity-0'
        }`}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M12 19V5m-6 6 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-[10px] leading-3">{t('mallPc.fb.top')}</span>
      </button>
    </div>
  )
}

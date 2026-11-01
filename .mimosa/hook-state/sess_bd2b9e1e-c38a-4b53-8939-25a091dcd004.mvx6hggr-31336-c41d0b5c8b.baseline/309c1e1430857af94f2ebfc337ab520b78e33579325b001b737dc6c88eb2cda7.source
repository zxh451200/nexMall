/**
 * 首屏三栏：左侧分类竖导航（hover 高亮 + 二级弹出面板）、中间大轮播图（自动播放、
 * hover 暂停、左右箭头、圆点跳转、渐变过渡）、右侧用户卡片 + 公告纵向轮播。
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Gift, Megaphone, Star } from 'lucide-react'
import { BANNERS, CATEGORIES, NOTICES } from '../data'
import { useStore } from '../store'

/* ---------------- 中间大轮播图 ---------------- */
export function HeroCarousel() {
  const { t } = useTranslation()
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (paused) return
    const timer = setInterval(() => setIdx((i) => (i + 1) % BANNERS.length), 4000)
    return () => clearInterval(timer)
  }, [paused])

  const go = (dir: number) => setIdx((i) => (i + dir + BANNERS.length) % BANNERS.length)

  return (
    <div
      className="group relative h-56 overflow-hidden rounded-lg md:h-[380px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="region"
      aria-label={t('mallPc.banner.label')}
    >
      {BANNERS.map((b, i) => (
        <div
          key={b.id}
          data-active={i === idx}
          className="mpc-slide absolute inset-0"
          style={{ background: `linear-gradient(120deg, hsl(var(--chart-${b.tone}) / 0.85), hsl(var(--chart-${b.tone}) / 0.45))` }}
          aria-hidden={i !== idx}
        >
          <div className="absolute inset-0">
            <div className="absolute end-10 top-6 size-40 rounded-full bg-white/10" aria-hidden="true" />
            <div className="absolute -bottom-8 end-32 size-24 rounded-full bg-white/15" aria-hidden="true" />
            <div className="absolute bottom-6 start-8 h-1 w-24 rounded bg-white/40" aria-hidden="true" />
          </div>
          <div className="relative flex h-full flex-col items-start justify-center gap-2.5 p-6 text-white md:p-12">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur">{t('mallPc.banner.tag')}</span>
            <h2 className="max-w-md text-2xl font-bold leading-tight drop-shadow md:text-4xl">{t(b.titleKey)}</h2>
            <p className="text-sm text-white/90 md:text-lg">{t(b.subKey)}</p>
            <button
              type="button"
              className="mt-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-foreground shadow transition hover:scale-105"
              onClick={() => go(1)}
            >
              {t(b.ctaKey)}
            </button>
          </div>
        </div>
      ))}

      {/* 左右箭头 */}
      <button
        type="button"
        onClick={() => go(-1)}
        aria-label={t('mallPc.banner.prev')}
        className="absolute start-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white opacity-0 backdrop-blur transition hover:bg-black/45 focus-visible:opacity-100 group-hover:opacity-100"
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label={t('mallPc.banner.next')}
        className="absolute end-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white opacity-0 backdrop-blur transition hover:bg-black/45 focus-visible:opacity-100 group-hover:opacity-100"
      >
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>

      {/* 圆点指示器 */}
      <div className="absolute bottom-3 start-1/2 flex -translate-x-1/2 gap-1.5 rtl:translate-x-1/2">
        {BANNERS.map((b, i) => (
          <button
            key={b.id}
            type="button"
            aria-label={`${t('mallPc.banner.goto')} ${i + 1}`}
            onClick={() => setIdx(i)}
            className={`h-1.5 rounded-full transition-all ${i === idx ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/80'}`}
          />
        ))}
      </div>
    </div>
  )
}

/* ---------------- 左侧分类竖导航 ---------------- */
function SideNav() {
  const { t } = useTranslation()
  const store = useStore()
  return (
    <nav className="hidden w-[210px] shrink-0 rounded-lg bg-background p-1.5 shadow-sm md:block" aria-label={t('mallPc.nav.all')}>
      {CATEGORIES.map((c) => {
        const Icon = c.icon
        return (
          <div key={c.id} className="mpc-group group relative">
            <button
              type="button"
              onClick={() => store.setCatFilter({ cat: c.id })}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-3 text-sm transition group-hover:bg-[var(--mpc-red-soft)] group-hover:text-[var(--mpc-red)]"
            >
              <Icon className="size-4 shrink-0 text-muted-foreground transition group-hover:text-[var(--mpc-red)]" aria-hidden="true" />
              <span className="flex-1 truncate text-start">{t(c.nameKey)}</span>
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />
            </button>
            <div className="mpc-flyout absolute start-full top-0 z-40 ms-1 w-64 rounded-md border bg-background p-3 shadow-2xl">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(c.nameKey)}</p>
              <div className="grid grid-cols-2 gap-1">
                {c.children.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="rounded px-2.5 py-2 text-start text-sm transition hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]"
                    onClick={() => store.setCatFilter({ cat: c.id, sub: s.id })}
                  >
                    {t(s.nameKey)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="mt-2 w-full rounded border border-dashed border-border py-1.5 text-xs text-muted-foreground transition hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]"
                onClick={() => store.setCatFilter({ cat: c.id })}
              >
                {t('mallPc.nav.enterCat')} »
              </button>
            </div>
          </div>
        )
      })}
    </nav>
  )
}

/* ---------------- 右侧用户卡片 + 公告 ---------------- */
function UserPanel() {
  const { t } = useTranslation()
  const store = useStore()
  const [noticeIdx, setNoticeIdx] = useState(0)
  const [openNotice, setOpenNotice] = useState<string | null>(null)

  useEffect(() => {
    const timer = setInterval(() => setNoticeIdx((i) => (i + 1) % NOTICES.length), 3500)
    return () => clearInterval(timer)
  }, [])

  const notice = NOTICES[noticeIdx]
  const openItem = NOTICES.find((n) => n.id === openNotice)

  return (
    <div className="hidden w-[220px] shrink-0 flex-col gap-3 lg:flex">
      <div className="rounded-lg bg-background p-4 shadow-sm">
        {store.loggedIn ? (
          <>
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-lg font-bold text-[var(--mpc-red)]">
                {t('mallPc.user.name').slice(0, 1)}
              </div>
              <div>
                <p className="text-sm font-semibold">{t('mallPc.user.name')}</p>
                <p className="flex items-center gap-1 text-xs text-[var(--mpc-gold)]">
                  <Star className="size-3 fill-current" aria-hidden="true" />
                  {t('mallPc.user.level')}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-3 divide-x divide-border text-center">
              <div>
                <p className="text-sm font-bold">{store.claimedCoupons.length}</p>
                <p className="text-[11px] text-muted-foreground">{t('mallPc.user.coupons')}</p>
              </div>
              <div>
                <p className="text-sm font-bold">{store.favorites.length}</p>
                <p className="text-[11px] text-muted-foreground">{t('mallPc.user.fav')}</p>
              </div>
              <div>
                <p className="text-sm font-bold">2680</p>
                <p className="text-[11px] text-muted-foreground">{t('mallPc.user.points')}</p>
              </div>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {t('mallPc.user.hi')}
              <br />
              {t('mallPc.user.hiSub')}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={store.login} className="flex-1 rounded bg-[var(--mpc-red)] py-2 text-sm font-medium text-white transition hover:bg-[var(--mpc-red-dark)]">
                {t('mallPc.top.login')}
              </button>
              <button type="button" onClick={store.login} className="flex-1 rounded border border-[var(--mpc-red)] py-2 text-sm font-medium text-[var(--mpc-red)] transition hover:bg-[var(--mpc-red-soft)]">
                {t('mallPc.top.register')}
              </button>
            </div>
          </>
        )}
        <div className="mt-3 flex gap-2 border-t pt-3">
          <button type="button" onClick={() => store.setFavOpen(true)} className="flex flex-1 flex-col items-center gap-1 text-xs text-muted-foreground transition hover:text-[var(--mpc-red)]">
            <Star className="size-4" aria-hidden="true" />
            {t('mallPc.top.favorites')}
          </button>
          <button type="button" onClick={() => store.setCartOpen(true)} className="flex flex-1 flex-col items-center gap-1 text-xs text-muted-foreground transition hover:text-[var(--mpc-red)]">
            <Gift className="size-4" aria-hidden="true" />
            {t('mallPc.top.cart')}
          </button>
          <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="flex flex-1 flex-col items-center gap-1 text-xs text-muted-foreground transition hover:text-[var(--mpc-red)]">
            <Megaphone className="size-4" aria-hidden="true" />
            {t('mallPc.top.orders')}
          </button>
        </div>
      </div>

      {/* 公告纵向轮播 */}
      <div className="rounded-lg bg-background p-3 shadow-sm">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--mpc-red)]">{t('mallPc.notice.title')}</span>
          <button type="button" className="text-[11px] text-muted-foreground hover:text-[var(--mpc-red)]" onClick={() => setOpenNotice(notice.id)}>
            {t('mallPc.notice.more')}
          </button>
        </div>
        <button type="button" onClick={() => setOpenNotice(notice.id)} className="block w-full text-start">
          <span key={notice.id} className="mpc-notice-roller flex items-center gap-1.5 text-xs text-muted-foreground">
            <Megaphone className="size-3.5 shrink-0 text-[var(--mpc-gold)]" aria-hidden="true" />
            <span className="line-clamp-2">{t(notice.titleKey)}</span>
          </span>
        </button>
      </div>

      {/* 公告详情弹层 */}
      {openItem && (
        <div className="mpc-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4" onClick={() => setOpenNotice(null)} role="dialog" aria-modal="true">
          <div className="mpc-modal w-full max-w-md rounded-xl bg-background p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-2 text-base font-semibold">{t(openItem.titleKey)}</h3>
            <p className="text-sm leading-6 text-muted-foreground">{t(openItem.bodyKey)}</p>
            <button type="button" className="mt-4 w-full rounded bg-[var(--mpc-red)] py-2 text-sm font-medium text-white hover:bg-[var(--mpc-red-dark)]" onClick={() => setOpenNotice(null)}>
              {t('common.close')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export function Hero() {
  return (
    <section className="mx-auto flex max-w-6xl items-stretch gap-3 px-3 pt-3 md:px-4">
      <SideNav />
      <div className="min-w-0 flex-1">
        <HeroCarousel />
      </div>
      <UserPanel />
    </section>
  )
}

/**
 * 分类导航条：横向一级分类 + 锚点链接，hover 展开二级分类浮层（mpc-flyout 动画）。
 * 点击二级分类会过滤商品楼层。
 */
import { useTranslation } from 'react-i18next'
import { CATEGORIES } from '../data'
import { useStore } from '../store'

function scrollToFloor(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function CategoryNav() {
  const { t } = useTranslation()
  const store = useStore()

  const anchors = [
    { id: 'mpc-floor-flash', label: t('mallPc.flash.title'), hot: true },
    { id: 'mpc-floor-f1', label: t('mallPc.nav.f1'), hot: false },
    { id: 'mpc-floor-f2', label: t('mallPc.nav.f2'), hot: false },
    { id: 'mpc-floor-f3', label: t('mallPc.nav.f3'), hot: false },
    { id: 'mpc-floor-coupon', label: t('mallPc.nav.coupon'), hot: true },
  ]

  return (
    <nav className="bg-[var(--mpc-red)] text-white" aria-label={t('mallPc.nav.label')}>
      <div className="mx-auto flex max-w-6xl items-stretch gap-1 overflow-x-auto px-3 text-sm md:px-4 mpc-no-scrollbar">
        <button
          type="button"
          onClick={() => {
            store.clearFilters()
            scrollToFloor('mpc-floor-flash')
          }}
          className="flex min-h-11 shrink-0 items-center gap-1.5 px-3 font-medium hover:bg-[var(--mpc-red-dark)]"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
          </svg>
          {t('mallPc.nav.all')}
        </button>
        {anchors.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => scrollToFloor(a.id)}
            className="relative flex min-h-11 shrink-0 items-center px-3 transition hover:bg-[var(--mpc-red-dark)]"
          >
            {t(a.label)}
            {a.hot && <span className="mpc-shine absolute -end-1 -top-0.5 rounded-full bg-[var(--mpc-gold)] px-1 text-[9px] font-bold text-[var(--mpc-red-dark)]">{t('mallPc.nav.hotTag')}</span>}
          </button>
        ))}
        {CATEGORIES.slice(0, 4).map((c) => (
          <div key={c.id} className="mpc-group relative hidden lg:block">
            <button
              type="button"
              onClick={() => store.setCatFilter({ cat: c.id })}
              className="flex h-full min-h-11 items-center px-3 transition hover:bg-[var(--mpc-red-dark)]"
            >
              {t(c.nameKey)}
            </button>
            <div className="mpc-flyout absolute start-0 top-full z-40 w-52 rounded-b-md border border-t-0 bg-background p-2 shadow-xl">
              {c.children.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="block w-full rounded px-3 py-2 text-start text-foreground transition hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]"
                  onClick={() => store.setCatFilter({ cat: c.id, sub: s.id })}
                >
                  {t(s.nameKey)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </nav>
  )
}

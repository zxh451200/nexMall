/**
 * 导航条（京东式，40px 高，白底）：
 * 左侧 190px×40px「全部商品分类」红底白字块，与下方分类菜单面板精确对齐（同宽同 x）；
 * 中间频道链接（秒杀/领券/PLUS 会员/品牌闪购/星选直播），默认深色，hover 红字；
 * 右侧 1~2 个活动链接（红字）。
 */
import { useTranslation } from 'react-i18next'
import { useStore } from '../store'

function scrollToFloor(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export function CategoryNav() {
  const { t } = useTranslation()
  const store = useStore()

  const channels = [
    { label: t('mallPc.nav.chFlash'), action: () => scrollToFloor('mpc-floor-flash'), hot: true },
    { label: t('mallPc.nav.chCoupon'), action: () => scrollToFloor('mpc-floor-coupon'), hot: false },
    { label: t('mallPc.nav.chPlus'), action: () => store.openPlus(), hot: false },
    { label: t('mallPc.nav.chBrand'), action: () => scrollToFloor('mpc-floor-f1'), hot: false },
    { label: t('mallPc.nav.chLive'), action: () => scrollToFloor('mpc-floor-live'), hot: true },
  ]

  return (
    <nav className="border-b border-[var(--mpc-line)] bg-white" aria-label={t('mallPc.nav.label')}>
      <div className="mpc-container flex h-10 items-stretch px-0">
        {/* 左：全部商品分类（190×40，与下方侧栏同宽同 x） */}
        <button
          type="button"
          onClick={() => {
            store.clearFilters()
            scrollToFloor('mpc-floor-flash')
          }}
          className="flex w-[190px] shrink-0 items-center gap-2 bg-[var(--mpc-red)] px-4 text-sm font-medium text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
          </svg>
          <span className="truncate">{t('mallPc.nav.allCat')}</span>
        </button>

        {/* 中：频道链接 */}
        <div className="ms-6 hidden items-center gap-7 text-sm text-foreground lg:flex">
          {channels.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={c.action}
              className="relative flex min-h-10 items-center transition-colors hover:text-[var(--mpc-red)]"
            >
              {c.label}
              {c.hot && (
                <span className="absolute -end-4 -top-0.5 rounded-full bg-[var(--mpc-gold)] px-1 text-[9px] font-bold leading-4 text-white">
                  {t('mallPc.nav.hotTag')}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 右：活动链接 */}
        <div className="ms-auto hidden items-center gap-5 text-xs text-[var(--mpc-red)] md:flex">
          <button type="button" onClick={() => scrollToFloor('mpc-floor-f3')} className="transition-opacity hover:opacity-75">
            {t('mallPc.nav.act1')}
          </button>
          <button type="button" onClick={() => scrollToFloor('mpc-floor-flash')} className="transition-opacity hover:opacity-75">
            {t('mallPc.nav.act2')}
          </button>
        </div>
      </div>
    </nav>
  )
}

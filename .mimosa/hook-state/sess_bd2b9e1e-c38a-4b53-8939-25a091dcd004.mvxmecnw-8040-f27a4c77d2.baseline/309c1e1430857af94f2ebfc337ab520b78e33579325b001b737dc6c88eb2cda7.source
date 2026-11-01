/**
 * 首屏三栏（与导航条无间距衔接，行高约 300px）：
 * 左 190px 白底分类菜单——每行「分类名 + 灰字 / 分隔子类预览」，hover 整行浅红底并
 * 在右侧立即弹出 2 列子分类 + 「品牌推荐」大面板（覆盖轮播区域，离开 150ms 关闭）；
 * 中间方角大轮播（自动播放、hover 暂停、hover 显左右箭头、底部居中小圆点）；
 * 右 250px 京东式用户面板——顶部问候 + 自绘星形头像；「每日好礼」三张小红包卡；
 * 「登录并领取」大红按钮（登录后变「每日签到」）；「品牌团 HOT」4 个渐变方块 +
 * 查看全部 / 进入品牌；公告/活动 tab 放最下。
 */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, ChevronRight as Arrow, Gift } from 'lucide-react'
import { ACTIVITIES, BANNERS, CATEGORIES, NOTICES, SHOPS, type NoticeItem } from '../data'
import { useStore } from '../store'

/* ---------------- 左侧分类竖导航（190px + 子类预览 + hover 大面板） ---------------- */
function SideNav() {
  const { t } = useTranslation()
  const store = useStore()
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const open = (i: number) => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    setOpenIdx(i)
  }
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => setOpenIdx(null), 150)
  }
  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
  }, [])

  return (
    <nav
      className="relative hidden w-[190px] shrink-0 border-e border-[var(--mpc-line)] bg-white lg:block"
      aria-label={t('mallPc.nav.allCat')}
      onMouseLeave={scheduleClose}
    >
      <div className="flex h-full flex-col py-1.5">
        {CATEGORIES.map((c, i) => {
          const active = openIdx === i
          return (
            <div key={c.id} className="group relative flex-1" onMouseEnter={() => open(i)}>
              <button
                type="button"
                onClick={() => store.setCatFilter({ cat: c.id })}
                className={`flex h-full min-h-[30px] w-full items-center gap-1.5 px-3 transition-colors ${
                  active ? 'bg-[var(--mpc-red-soft)]' : 'hover:bg-[var(--mpc-red-soft)]'
                }`}
              >
                <span className={`shrink-0 text-xs ${active ? 'font-semibold text-[var(--mpc-red)]' : 'text-foreground'}`}>
                  {t(c.nameKey)}
                </span>
                {/* 子类灰字预览（京东菜单辨识点） */}
                <span className="min-w-0 flex-1 truncate text-start text-[10px] leading-none text-muted-foreground/70">
                  {c.children.map((s) => t(s.nameKey)).join(' / ')}
                </span>
                <Arrow className={`size-3 shrink-0 ${active ? 'text-[var(--mpc-red)]' : 'text-muted-foreground/40'}`} aria-hidden="true" />
              </button>

              {/* hover 大面板：2 列子分类 + 品牌推荐列，覆盖轮播区域 */}
              {active && (
                <div
                  className="mpc-mega absolute start-full top-0 z-30 flex w-[560px] border border-[var(--mpc-line)] bg-white"
                  onMouseEnter={() => open(i)}
                  onMouseLeave={scheduleClose}
                >
                  <div className="flex-1 p-4">
                    <p className="mb-2 text-xs font-semibold text-foreground">{t(c.nameKey)}</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-px">
                      {c.children.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className="block truncate py-1.5 text-start text-xs text-muted-foreground transition-colors hover:text-[var(--mpc-red)]"
                          onClick={() => store.setCatFilter({ cat: c.id, sub: s.id })}
                        >
                          {t(s.nameKey)}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="mt-3 text-xs text-[var(--mpc-red)] transition-opacity hover:opacity-75"
                      onClick={() => store.setCatFilter({ cat: c.id })}
                    >
                      {t('mallPc.nav.enterCat')} »
                    </button>
                  </div>
                  {/* 品牌推荐列 */}
                  <div className="w-[170px] shrink-0 border-s border-[var(--mpc-line)] bg-[var(--mpc-topbar)]/60 p-3">
                    <p className="mb-2 text-xs font-semibold text-foreground">{t('mallPc.side.brand')}</p>
                    <ul className="space-y-px">
                      {SHOPS.slice(i % 5, (i % 5) + 3).map((s) => (
                        <li key={s.id}>
                          <button
                            type="button"
                            className="block w-full truncate py-1 text-start text-xs text-muted-foreground transition-colors hover:text-[var(--mpc-red)]"
                            onClick={() => store.openShop(s.id)}
                          >
                            {t(s.nameKey)}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </nav>
  )
}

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
      className="group relative h-48 overflow-hidden bg-muted md:h-[240px] lg:h-full lg:min-h-[300px]"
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
          {/* 真实照片背景 + 品牌色调渐变压暗（保证白字可读）；无照片时回退光斑装饰 */}
          {b.photo ? (
            <>
              <img src={b.photo} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" />
              <span
                className="absolute inset-0"
                style={{ background: `linear-gradient(100deg, hsl(var(--chart-${b.tone}) / 0.82) 0%, hsl(var(--chart-${b.tone}) / 0.55) 55%, hsl(var(--chart-${b.tone}) / 0.25) 100%)` }}
                aria-hidden="true"
              />
            </>
          ) : (
            <div className="absolute inset-0">
              <div className="absolute end-10 top-6 size-40 rounded-full bg-white/10" aria-hidden="true" />
              <div className="absolute -bottom-8 end-32 size-24 rounded-full bg-white/15" aria-hidden="true" />
            </div>
          )}
          <div className="relative flex h-full flex-col items-start justify-center gap-2.5 p-6 text-white md:p-10">
            <span className="bg-white/20 px-3 py-1 text-xs font-medium backdrop-blur">{t('mallPc.banner.tag')}</span>
            <h2 className="max-w-md text-2xl font-bold leading-tight drop-shadow md:text-3xl">{t(b.titleKey)}</h2>
            <p className="text-sm text-white/90">{t(b.subKey)}</p>
            <button
              type="button"
              className="mt-2 bg-white px-5 py-2 text-sm font-semibold text-foreground shadow transition-transform hover:scale-105"
              onClick={() => go(1)}
            >
              {t(b.ctaKey)}
            </button>
          </div>
        </div>
      ))}

      {/* 左右箭头（hover 显示） */}
      <button
        type="button"
        onClick={() => go(-1)}
        aria-label={t('mallPc.banner.prev')}
        className="absolute start-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center bg-black/25 text-white opacity-0 backdrop-blur transition-all hover:bg-black/45 focus-visible:opacity-100 group-hover:opacity-100"
      >
        <ChevronLeft className="size-5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => go(1)}
        aria-label={t('mallPc.banner.next')}
        className="absolute end-2 top-1/2 z-10 flex size-9 -translate-y-1/2 items-center justify-center bg-black/25 text-white opacity-0 backdrop-blur transition-all hover:bg-black/45 focus-visible:opacity-100 group-hover:opacity-100"
      >
        <ChevronRight className="size-5" aria-hidden="true" />
      </button>

      {/* 底部居中小圆点 */}
      <div className="absolute bottom-3 start-1/2 flex -translate-x-1/2 gap-1.5 rtl:translate-x-1/2">
        {BANNERS.map((b, i) => (
          <button
            key={b.id}
            type="button"
            aria-label={`${t('mallPc.banner.goto')} ${i + 1}`}
            onClick={() => setIdx(i)}
            className={`size-1.5 rounded-full transition-all ${i === idx ? 'w-4 bg-white' : 'bg-white/50 hover:bg-white/80'}`}
          />
        ))}
      </div>
    </div>
  )
}

/* ---------------- 右侧用户面板（京东式，250px） ---------------- */
const GIFTS = ['mallPc.user.gift1', 'mallPc.user.gift2', 'mallPc.user.gift3'] as const
const BRAND_LETTERS = ['星', '澜', '云', '花'] as const

function UserPanel() {
  const { t } = useTranslation()
  const store = useStore()
  const [tab, setTab] = useState<'notice' | 'act'>('notice')
  const [idx, setIdx] = useState(0)
  const [openItem, setOpenItem] = useState<NoticeItem | null>(null)

  const list = tab === 'notice' ? NOTICES : ACTIVITIES

  useEffect(() => {
    setIdx(0)
  }, [tab])

  useEffect(() => {
    const timer = setInterval(() => setIdx((i) => (i + 1) % list.length), 3500)
    return () => clearInterval(timer)
  }, [list.length])

  const notice = list[idx % list.length]

  return (
    <aside className="hidden w-[250px] shrink-0 flex-col bg-white xl:flex">
      {/* 顶部问候 + 头像 */}
      <div className="flex items-center gap-2.5 border-b border-[var(--mpc-line)] p-3">
        {store.loggedIn ? (
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-lg font-bold text-[var(--mpc-red)]">
            {t('mallPc.user.name').slice(0, 1)}
          </div>
        ) : (
          /* 自绘星形吉祥物头像 */
          <svg viewBox="0 0 44 44" className="size-11 shrink-0" aria-hidden="true">
            <circle cx="22" cy="22" r="21" fill="#fdeceb" />
            <circle cx="22" cy="19" r="9" fill="#fff" stroke="var(--mpc-red)" strokeWidth="1.6" />
            <circle cx="19" cy="18" r="1.4" fill="var(--mpc-red)" />
            <circle cx="25" cy="18" r="1.4" fill="var(--mpc-red)" />
            <path d="M19 22c1.8 1.6 4.2 1.6 6 0" stroke="var(--mpc-red)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
            <path d="M22 5.5l1.6 3.9 4.2.3-3.2 2.8 1 4.1-3.6-2.2-3.6 2.2 1-4.1-3.2-2.8 4.2-.3z" fill="var(--mpc-gold)" />
          </svg>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm text-muted-foreground">{t('mallPc.user.hi')}</p>
          <p className="truncate text-xs text-muted-foreground/80">
            {store.loggedIn ? `${t('mallPc.user.name')} · ${t('mallPc.user.level')}` : t('mallPc.user.hiSub')}
          </p>
        </div>
      </div>

      {/* 每日好礼：三张并排小红包卡 */}
      <div className="border-b border-[var(--mpc-line)] p-3">
        <p className="mb-2 text-xs font-semibold text-foreground">{t('mallPc.user.giftTitle')}</p>
        <div className="grid grid-cols-3 gap-1.5">
          {GIFTS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => store.showToast('mallPc.toast.demoOnly')}
              className="flex flex-col items-center gap-1 rounded-sm bg-[var(--mpc-red-soft)] py-2 text-[10px] text-[var(--mpc-red)] transition-transform hover:-translate-y-0.5"
            >
              <Gift className="size-4" aria-hidden="true" />
              <span className="px-0.5 text-center leading-3">{t(k)}</span>
            </button>
          ))}
        </div>
        {/* 登录并领取 / 每日签到 大红按钮 */}
        <button
          type="button"
          onClick={store.loggedIn ? () => store.showToast('mallPc.toast.demoOnly') : store.login}
          className="mt-2 w-full bg-[var(--mpc-red)] py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
        >
          {store.loggedIn ? t('mallPc.user.signin') : t('mallPc.user.loginGift')}
        </button>
      </div>

      {/* 品牌团 HOT */}
      <div className="border-b border-[var(--mpc-line)] p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-foreground">
            {t('mallPc.user.brandZone')}
            <span className="ms-1 rounded-sm bg-[var(--mpc-red)] px-1 text-[9px] font-black text-white">HOT</span>
          </p>
          <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="text-[11px] text-muted-foreground transition-colors hover:text-[var(--mpc-red)]">
            {t('mallPc.user.brandMore')} ›
          </button>
        </div>
        <div className="flex gap-1.5">
          {BRAND_LETTERS.map((ch, i) => (
            <button
              key={ch}
              type="button"
              aria-label={t(SHOPS[i].nameKey)}
              onClick={() => store.openShop(SHOPS[i].id)}
              className="flex size-10 flex-1 items-center justify-center rounded-sm text-base font-bold text-white transition-transform hover:scale-105"
              style={{ background: `linear-gradient(135deg, var(--mpc-art-${SHOPS[i].art}a), var(--mpc-art-${SHOPS[i].art}b))` }}
            >
              {ch}
            </button>
          ))}
        </div>
        <div className="mt-1.5 flex gap-3 text-[11px] text-muted-foreground">
          <button type="button" onClick={() => store.openShop(SHOPS[0].id)} className="truncate transition-colors hover:text-[var(--mpc-red)]">
            {t('mallPc.user.enterBrand')} »
          </button>
        </div>
      </div>

      {/* 下：公告/活动 tab + 滚动轮播 */}
      <div className="min-h-0 flex-1 p-3">
        <div className="mb-1.5 flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => setTab('notice')}
            className={`pb-0.5 transition-colors ${tab === 'notice' ? 'font-semibold text-[var(--mpc-red)]' : 'text-muted-foreground hover:text-[var(--mpc-red)]'}`}
          >
            {t('mallPc.notice.tabNotice')}
          </button>
          <button
            type="button"
            onClick={() => setTab('act')}
            className={`pb-0.5 transition-colors ${tab === 'act' ? 'font-semibold text-[var(--mpc-red)]' : 'text-muted-foreground hover:text-[var(--mpc-red)]'}`}
          >
            {t('mallPc.notice.tabAct')}
          </button>
        </div>
        <button type="button" onClick={() => setOpenItem(notice)} className="block w-full text-start">
          <span key={notice.id} className="mpc-notice-roller line-clamp-2 flex items-start gap-1.5 text-xs leading-5 text-muted-foreground">
            <span className="mt-0.5 inline-block size-1 shrink-0 rounded-full bg-[var(--mpc-red)]" aria-hidden="true" />
            {t(notice.titleKey)}
          </span>
        </button>
      </div>

      {/* 公告详情弹层 */}
      {openItem && (
        <div className="mpc-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4" onClick={() => setOpenItem(null)} role="dialog" aria-modal="true">
          <div className="mpc-modal w-full max-w-md bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-2 text-base font-semibold">{t(openItem.titleKey)}</h3>
            <p className="text-sm leading-6 text-muted-foreground">{t(openItem.bodyKey)}</p>
            <button type="button" className="mt-4 w-full bg-[var(--mpc-red)] py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--mpc-red-dark)]" onClick={() => setOpenItem(null)}>
              {t('common.close')}
            </button>
          </div>
        </div>
      )}
    </aside>
  )
}

export function Hero() {
  return (
    <section className="bg-white">
      <div className="mpc-container flex items-stretch">
        <SideNav />
        <div className="min-w-0 flex-1 lg:border-e lg:border-[var(--mpc-line)]">
          <HeroCarousel />
        </div>
        <UserPanel />
      </div>
    </section>
  )
}

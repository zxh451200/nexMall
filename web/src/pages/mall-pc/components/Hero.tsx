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
import { ACTIVITIES, BANNERS, CATEGORIES, NOTICES, PRODUCT_MAP, SHOPS, type NoticeItem } from '../data'
import { FLOOR_PHOTO } from '../photos'
import { useStore } from '../store'
import { MiniCards } from './MiniCards'
import { ArtImage } from './ArtImage'
import { Apple, Baby, BookOpen, Cpu, Shirt, Sofa, Sparkles, WashingMachine, type LucideIcon } from 'lucide-react'

/** 分类菜单行小图标（京东每行带图标） */
const CAT_ICONS: Record<string, LucideIcon> = {
  c1: Cpu, c2: WashingMachine, c3: Shirt, c4: Sparkles, c5: Apple, c6: Sofa, c7: Baby, c8: BookOpen,
}

/** 分类面板词海的通用修饰词（与子类名组合成京东式词海，确定性轮转） */
const MEGA_WORDS = [
  'mallPc.mega.k1', 'mallPc.mega.k2', 'mallPc.mega.k3', 'mallPc.mega.k4', 'mallPc.mega.k5',
  'mallPc.mega.k6', 'mallPc.mega.k7', 'mallPc.mega.k8', 'mallPc.mega.k9', 'mallPc.mega.k10',
]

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
                  {(() => {
                    const Icon = CAT_ICONS[c.id]
                    return Icon ? <Icon className="me-1 inline size-3.5 -translate-y-px" aria-hidden="true" /> : null
                  })()}
                  {t(c.nameKey)}
                </span>
                {/* 子类灰字预览（京东菜单辨识点） */}
                <span className="min-w-0 flex-1 truncate text-start text-[10px] leading-none text-muted-foreground/70">
                  {c.children.map((s) => t(s.nameKey)).join(' / ')}
                </span>
                <Arrow className={`size-3 shrink-0 ${active ? 'text-[var(--mpc-red)]' : 'text-muted-foreground/40'}`} aria-hidden="true" />
              </button>

              {/* hover 大面板：京东式「分组行 + 三级词海」+ 品牌 logo 墙，覆盖轮播与右栏区域 */}
              {active && (
                <div
                  className="mpc-mega absolute start-full top-0 z-30 w-[920px] bg-white shadow-[0_8px_28px_rgba(0,0,0,0.16)]"
                  onMouseEnter={() => open(i)}
                  onMouseLeave={scheduleClose}
                >
                  {/* 顶部快捷 tag 行 */}
                  <div className="flex gap-2 border-b border-[var(--mpc-line)] p-3 pb-2.5">
                    {['mallPc.mega.t1', 'mallPc.mega.t2', 'mallPc.mega.t3', 'mallPc.mega.t4'].map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => store.setCatFilter({ cat: c.id })}
                        className="rounded-sm bg-[var(--mpc-topbar)] px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]"
                      >
                        {t(k)}
                      </button>
                    ))}
                  </div>
                  {/* 分组行：二级分组名（加粗+红箭头）+ 三级词海（热词红框） */}
                  <div className="flex">
                    <div className="flex-1 space-y-0.5 p-3">
                      {c.children.map((s, si) => {
                        // 词海：子类名（红框热词）+ 通用修饰词按序轮转，确定性生成 10~12 个
                        const pool = MEGA_WORDS
                        const words = [t(s.nameKey), ...Array.from({ length: 9 }, (_, wi) => t(pool[(si * 3 + wi) % pool.length]))]
                        return (
                          <div key={s.id} className="flex items-start gap-2 py-1">
                            <button
                              type="button"
                              onClick={() => store.setCatFilter({ cat: c.id, sub: s.id })}
                              className="flex w-16 shrink-0 items-center gap-0.5 pt-0.5 text-start text-xs font-semibold text-foreground transition-colors hover:text-[var(--mpc-red)]"
                            >
                              <span className="truncate">{t(s.nameKey)}</span>
                              <Arrow className="size-3 shrink-0 text-[var(--mpc-red)]" aria-hidden="true" />
                            </button>
                            <p className="flex min-w-0 flex-1 flex-wrap gap-x-2.5 gap-y-1 text-xs leading-4 text-muted-foreground">
                              {words.map((w, wi) => (
                                <button
                                  key={wi}
                                  type="button"
                                  onClick={() => store.setCatFilter({ cat: c.id, sub: s.id })}
                                  className={`transition-colors hover:text-[var(--mpc-red)] ${
                                    wi === 0 || wi === 3
                                      ? 'border border-[var(--mpc-red)] px-1 font-medium text-[var(--mpc-red)]'
                                      : ''
                                  }`}
                                >
                                  {w}
                                </button>
                              ))}
                            </p>
                          </div>
                        )
                      })}
                    </div>
                    {/* 品牌 logo 墙：白底字标块 2 列（京东式） */}
                    <div className="w-[210px] shrink-0 border-s border-[var(--mpc-line)] p-3">
                      <div className="grid grid-cols-2 gap-1.5">
                        {SHOPS.slice(0, 8).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            aria-label={t(s.nameKey)}
                            onClick={() => store.openShop(s.id)}
                            className="flex h-11 items-center justify-center rounded-sm border border-[var(--mpc-line)] bg-white transition-shadow hover:shadow-[0_2px_8px_rgba(0,0,0,0.12)]"
                          >
                            <span
                              className="text-sm font-black tracking-wide"
                              style={{ color: ['#20242f', '#101014', '#5c1a1e', '#1d2b22', '#20242f', '#101014', '#5c1a1e', '#1d2b22'][SHOPS.indexOf(s) % 8] }}
                            >
                              {t(s.nameKey).slice(0, 2)}
                            </span>
                          </button>
                        ))}
                      </div>
                      {/* 角落促销图 */}
                      {FLOOR_PHOTO && (
                        <button
                          type="button"
                          onClick={() => store.setCatFilter({ cat: c.id })}
                          className="relative mt-2 block w-full overflow-hidden rounded-sm"
                          aria-label={t('mallPc.wf.promoTitle')}
                        >
                          <img src={FLOOR_PHOTO} alt="" loading="lazy" decoding="async" className="h-16 w-full object-cover" aria-hidden="true" />
                          <span className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" aria-hidden="true" />
                          <span className="absolute bottom-1.5 start-2 text-start text-[11px] font-bold leading-3.5 text-white">
                            {t('mallPc.wf.promoTitle')}
                            <span className="mt-0.5 block text-[9px] font-normal text-white/85">{t('mallPc.wf.promoSub')}</span>
                          </span>
                        </button>
                      )}
                    </div>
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
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--mpc-red)] to-[#a01212] text-lg font-bold text-white">
            {t('mallPc.user.name').slice(0, 1)}
          </div>
        ) : (
          /* 自绘星形吉祥物：立体感小星（身体+腮红+高光），类似京东 JOY 的地位 */
          <svg viewBox="0 0 48 48" className="size-12 shrink-0" aria-hidden="true">
            <defs>
              <linearGradient id="mpc-star-body" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#ff6f61" />
                <stop offset="1" stopColor="var(--mpc-red)" />
              </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="23" fill="#fdeceb" />
            {/* 身体 */}
            <path d="M24 9c7 0 11.5 4.6 11.5 11 0 3.2-1.2 5.6-3 7.4l1.6 6.1c.2.9-.6 1.7-1.4 1.3l-4.6-2.2c-1.3.4-2.7.6-4.1.6-7 0-11.5-4.6-11.5-11S17 9 24 9z" fill="url(#mpc-star-body)" />
            {/* 头顶小星 */}
            <path d="M24 3.2l1.3 3.1 3.3.2-2.5 2.2.8 3.2-2.9-1.7-2.9 1.7.8-3.2-2.5-2.2 3.3-.2z" fill="var(--mpc-gold)" stroke="#e8a20c" strokeWidth="0.6" />
            {/* 眼睛 + 腮红 + 微笑 */}
            <circle cx="20" cy="21" r="1.7" fill="#3a1a18" />
            <circle cx="28" cy="21" r="1.7" fill="#3a1a18" />
            <circle cx="20.7" cy="20.4" r="0.5" fill="#fff" />
            <circle cx="28.7" cy="20.4" r="0.5" fill="#fff" />
            <ellipse cx="16.8" cy="24.5" rx="2" ry="1.2" fill="#ffb3ab" opacity="0.9" />
            <ellipse cx="31.2" cy="24.5" rx="2" ry="1.2" fill="#ffb3ab" opacity="0.9" />
            <path d="M21.5 26c1.5 1.3 3.5 1.3 5 0" stroke="#3a1a18" strokeWidth="1.3" strokeLinecap="round" fill="none" />
            {/* 高光 */}
            <ellipse cx="19" cy="13.5" rx="4" ry="2.2" fill="#fff" opacity="0.35" transform="rotate(-25 19 13.5)" />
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
          {GIFTS.map((k, i) => (
            <button
              key={k}
              type="button"
              onClick={() => store.showToast('mallPc.toast.demoOnly')}
              className="flex flex-col items-center gap-1 rounded-sm bg-gradient-to-b from-[#fff5f4] to-[var(--mpc-red-soft)] py-2 text-[10px] text-[var(--mpc-red)] transition-transform hover:-translate-y-0.5"
            >
              {/* 立体红包 / 金币 / 星豆 三种小插画 */}
              {i === 0 && (
                <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
                  <rect x="4" y="5" width="16" height="15" rx="2" fill="#e33025" />
                  <rect x="4" y="5" width="16" height="5" rx="2" fill="#c81623" />
                  <circle cx="12" cy="12" r="3.4" fill="var(--mpc-gold)" />
                  <text x="12" y="14.6" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#8f1015">¥</text>
                  <path d="M4 5l8 5 8-5" stroke="#a51013" strokeWidth="1" fill="none" />
                </svg>
              )}
              {i === 1 && (
                <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="var(--mpc-gold)" />
                  <circle cx="12" cy="12" r="6.6" fill="#f7c948" />
                  <text x="12" y="15.6" textAnchor="middle" fontSize="8" fontWeight="bold" fill="#8f1015">1</text>
                  <ellipse cx="9" cy="8" rx="3" ry="1.6" fill="#fff" opacity="0.5" transform="rotate(-30 9 8)" />
                </svg>
              )}
              {i === 2 && (
                <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="#e33025" />
                  <path d="M12 6.2l1.7 3.4 3.8.3-2.9 2.5.9 3.7-3.5-2.1-3.5 2.1.9-3.7-2.9-2.5 3.8-.3z" fill="var(--mpc-gold)" />
                </svg>
              )}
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
        {/* 京东式品牌 logo 块：深色底 + 品牌字标，每块下方「进入品牌」 */}
        <div className="grid grid-cols-4 gap-1.5">
          {SHOPS.slice(0, 4).map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={t(s.nameKey)}
              onClick={() => store.openShop(s.id)}
              className="group flex flex-col items-center gap-1"
            >
              <span
                className="flex h-10 w-full items-center justify-center rounded-sm text-sm font-black tracking-wide text-white transition-transform group-hover:scale-105"
                style={{ background: ['#20242f', '#101014', '#5c1a1e', '#1d2b22'][i % 4] }}
              >
                {t(s.nameKey).slice(0, 2)}
              </span>
              <span className="text-[10px] leading-3 text-muted-foreground transition-colors group-hover:text-[var(--mpc-red)]">
                {t('mallPc.user.enterBrand')}
              </span>
            </button>
          ))}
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

/* ---------------- 中栏右：补贴商品 2×2 面板（京东「国补×超级补贴」位，自拟文案） ---------------- */
function SubsidyPanel() {
  const { t } = useTranslation()
  const store = useStore()
  const picks = ['p13', 'p14', 'p05', 'p06'].map((id) => PRODUCT_MAP[id]).filter(Boolean)
  return (
    <div className="hidden w-[240px] shrink-0 flex-col border-s border-[var(--mpc-line)] bg-white p-2.5 lg:flex">
      <p className="mb-2 text-center text-sm font-bold">
        <span className="text-[var(--mpc-red)]">{t('mallPc.hero.subsidyA')}</span>
        <span className="mx-1 text-muted-foreground">×</span>
        <span>{t('mallPc.hero.subsidyB')}</span>
      </p>
      <div className="grid flex-1 grid-cols-2 gap-1.5">
        {picks.map((p) => (
          <button key={p.id} type="button" onClick={() => store.openDetail(p)} className="flex flex-col overflow-hidden rounded-sm border border-[var(--mpc-line)] text-start transition-shadow hover:shadow-[0_2px_10px_rgba(0,0,0,0.1)]" aria-label={t(p.nameKey)}>
            <ArtImage product={p} className="aspect-square w-full" />
            <span className="min-w-0 px-1.5 pb-1.5 pt-1">
              <span className="block truncate text-[10px] leading-3 text-muted-foreground">{t(p.nameKey)}</span>
              <span className="block text-xs font-bold text-[var(--mpc-red)]">
                ¥{p.price}
                <span className="ms-1 text-[9px] font-normal text-muted-foreground line-through">¥{p.original}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function Hero() {
  return (
    <section className="bg-white">
      <div className="mpc-container flex items-stretch">
        <SideNav />
        <div className="flex min-w-0 flex-1 flex-col lg:border-e lg:border-[var(--mpc-line)]">
          <div className="flex">
            <div className="min-w-0 flex-1">
              <HeroCarousel />
            </div>
            <SubsidyPanel />
          </div>
          <div className="border-t border-[var(--mpc-line)] p-2.5">
            <MiniCards />
          </div>
        </div>
        <UserPanel />
      </div>
    </section>
  )
}

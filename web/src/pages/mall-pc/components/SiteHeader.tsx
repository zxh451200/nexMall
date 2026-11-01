/**
 * 红色沉浸横幅区（京东 2024+ 式，服务条以下一整块深红渐变）+ 红区下方频道图标行：
 * - 最上排居中频道 tabs（白字，当前项白底红字小圆角胶囊）；
 * - header 行：左侧白色 logo；中间白底大圆角搜索框（框内左端「商品∨」分类下拉 + 相机图标，
 *   保留 focus 搜索面板/联想/热搜词轮播），右侧圆角红色「搜 索」按钮 + 白底「AI 助手」小按钮；
 *   红区右上角白色半透明活动卡；购物车白底圆角按钮（hover 迷你购物车浮层保留）；
 * - 搜索框下一行白色小字热搜词（竖线分隔）；
 * - 红区最底一排 6 张白色小活动卡（icon + 两行文案，hover 轻微上浮）；
 * - 红区下方白底频道图标行（9 个彩色小图标 + 12px 深色字，hover 红字）。
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BadgePercent,
  Camera,
  ChevronDown,
  Coins,
  Gift,
  RefreshCcw,
  Smartphone,
  Sparkles,
  Tag,
} from 'lucide-react'
import { CATEGORIES, HOT_WORDS, PRODUCTS } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'

const LS_SEARCH_HISTORY = 'mallPc.searchHistory'

/* ---------------- 白色 logo（红底横幅内） ---------------- */
export function BrandLogo() {
  return (
    <div className="flex w-[190px] shrink-0 items-center gap-2" aria-label="StarPick">
      <svg viewBox="0 0 44 44" className="size-10 shrink-0" aria-hidden="true">
        <rect width="44" height="44" rx="10" fill="#fff" />
        <path
          d="M22 9l3.2 7.8 8.4.7-6.4 5.5 1.9 8.2L22 26.7l-7.1 4.5 1.9-8.2-6.4-5.5 8.4-.7z"
          fill="var(--mpc-red)"
        />
        <circle cx="34" cy="11" r="3" fill="var(--mpc-gold)" />
      </svg>
      <div className="leading-tight">
        <div className="text-[22px] font-bold tracking-wide text-white">星选优选</div>
        <div className="text-[10px] uppercase tracking-[0.24em] text-white/70">starpick mall</div>
      </div>
    </div>
  )
}

function CartGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="9" cy="20" r="1.6" />
      <circle cx="17" cy="20" r="1.6" />
      <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 8H6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ---------------- 频道 tabs（红区最上排居中） ---------------- */
function ChannelTabs() {
  const { t } = useTranslation()
  const store = useStore()
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const tabs = [
    { key: 'mallPc.banner.tabHome', active: true, action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
    { key: 'mallPc.nav.chFlash', action: () => scrollTo('mpc-floor-flash') },
    { key: 'mallPc.nav.chCoupon', action: () => scrollTo('mpc-floor-coupon') },
    { key: 'mallPc.nav.chPlus', action: () => store.openPlus() },
    { key: 'mallPc.nav.chBrand', action: () => scrollTo('mpc-floor-f1') },
    { key: 'mallPc.nav.chLive', action: () => scrollTo('mpc-floor-live') },
  ]

  return (
    <div className="mpc-container relative z-10 flex h-9 items-center justify-center gap-2 px-2">
      {tabs.map((tab, i) => (
        <button
          key={tab.key}
          type="button"
          data-active={i === 0}
          className="mpc-tab-pill"
          onClick={tab.action}
        >
          {t(tab.key)}
        </button>
      ))}
    </div>
  )
}

/* ---------------- 红区右上角活动卡 ---------------- */
function GiftCard() {
  const { t } = useTranslation()
  const store = useStore()
  return (
    <button
      type="button"
      onClick={() => store.showToast('mallPc.toast.demoOnly')}
      className="mpc-act-card hidden w-[210px] shrink-0 items-center gap-2.5 rounded-md bg-white/15 p-3 text-start backdrop-blur-sm xl:flex"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/90 text-[var(--mpc-red)]">
        <Gift className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-white">{t('mallPc.banner.giftTitle')}</span>
        <span className="block truncate text-xs text-white/80">{t('mallPc.banner.giftSub')}</span>
      </span>
    </button>
  )
}

/* ---------------- 红区活动小卡排（京东式：两端装饰 + 宽幅大红卡 + 6 张白卡） ---------------- */
const ACT_CARDS: ReadonlyArray<{ key: string; icon: typeof Gift; big?: boolean }> = [
  { key: 'mallPc.actCard.c1', icon: Gift, big: true },
  { key: 'mallPc.actCard.c2', icon: BadgePercent },
  { key: 'mallPc.actCard.c3', icon: Smartphone },
  { key: 'mallPc.actCard.c5', icon: Coins },
  { key: 'mallPc.actCard.c6', icon: RefreshCcw },
]
// 渲染顺序：¥66 红包 / 超级补贴 / 数码狂欢 / [宽幅大红卡占 2 格] / 多买多返 / 以旧换新 = 6 格整行

function ActCardRow() {
  const { t } = useTranslation()
  const store = useStore()
  return (
    <div className="mpc-container relative z-10 pb-4">
      <div className="grid grid-cols-3 items-stretch gap-2.5 md:grid-cols-6">
        {ACT_CARDS.slice(0, 3).map(({ key, icon: Icon, big }) => (
          <button
            key={key}
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className={`mpc-act-card flex items-center gap-2 rounded-sm bg-white/95 px-3 py-2 text-start ${big ? 'flex-col justify-center py-2.5' : ''}`}
          >
            {big ? (
              <>
                <span className="text-lg font-black leading-5 text-[var(--mpc-red)]">¥66</span>
                <span className="block truncate text-[11px] font-semibold text-foreground">{t(`${key}.title`)}</span>
              </>
            ) : (
              <>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-foreground">{t(`${key}.title`)}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">{t(`${key}.sub`)}</span>
                </span>
              </>
            )}
          </button>
        ))}
        {/* 宽幅大红卡（京东「超级补贴日」位，占 2 格） */}
        <button
          type="button"
          onClick={() => store.showToast('mallPc.toast.demoOnly')}
          className="mpc-act-card relative col-span-3 flex items-center justify-center gap-3 overflow-hidden rounded-sm md:col-span-2"
          style={{ background: 'linear-gradient(120deg, #ff5f4a 0%, #e33025 45%, #c81623 100%)' }}
        >
          <span className="pointer-events-none absolute -end-4 -top-6 size-16 rounded-full bg-white/10" aria-hidden="true" />
          <span className="min-w-0 text-center">
            <span className="block truncate text-sm font-black text-white">{t('mallPc.actCard.bigTitle')}</span>
            <span className="mt-0.5 block truncate text-[10px] text-white/85">{t('mallPc.actCard.bigSub')}</span>
          </span>
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-[10px] font-bold text-[var(--mpc-red)]">›</span>
        </button>
        {ACT_CARDS.slice(3, 4).map(({ key, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className="mpc-act-card flex items-center gap-2 rounded-sm bg-white/95 px-3 py-2 text-start"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold text-foreground">{t(`${key}.title`)}</span>
              <span className="block truncate text-[10px] text-muted-foreground">{t(`${key}.sub`)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

/* ---------------- 主 header（红区中部） ---------------- */
function SiteHeader() {
  const { t } = useTranslation()
  const store = useStore()
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)
  const [hotIdx, setHotIdx] = useState(0)
  const [cartHover, setCartHover] = useState(false)
  const [catOpen, setCatOpen] = useState(false)
  const [history, setHistory] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LS_SEARCH_HISTORY)
      return raw ? (JSON.parse(raw) as string[]) : []
    } catch {
      return []
    }
  })

  // 热搜词轮播：每 3 秒换一个
  useEffect(() => {
    const timer = setInterval(() => setHotIdx((i) => (i + 1) % HOT_WORDS.length), 3000)
    return () => clearInterval(timer)
  }, [])

  const suggestions = useMemo(() => {
    const kw = input.trim().toLowerCase()
    if (!kw) return []
    return PRODUCTS.filter((p) => t(p.nameKey).toLowerCase().includes(kw)).slice(0, 8)
  }, [input, t])

  const remember = (kw: string) => {
    const kwTrim = kw.trim()
    if (!kwTrim) return
    setHistory((prev) => {
      const next = [kwTrim, ...prev.filter((x) => x !== kwTrim)].slice(0, 8)
      try {
        localStorage.setItem(LS_SEARCH_HISTORY, JSON.stringify(next))
      } catch {
        /* 演示页：存储失败静默忽略 */
      }
      return next
    })
  }

  const runSearch = (kw: string) => {
    store.setSearch(kw)
    remember(kw)
    setFocused(false)
    setCatOpen(false)
  }

  const hotWord = HOT_WORDS[hotIdx]
  const showHotOverlay = !focused && !input && !!hotWord
  const showFocusPanel = focused && !input.trim()
  const showSuggest = focused && !!input.trim()

  return (
    <div className="mpc-container relative flex items-center gap-5 px-2 pb-2 pt-3">
      <BrandLogo />

      {/* 中部搜索区 */}
      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          {/* 白底大圆角搜索框 */}
          <div className="flex h-10 min-w-0 flex-1 items-center rounded-full bg-white ps-1.5 pe-1.5">
            {/* 「商品」分类下拉 */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setCatOpen((v) => !v)}
                aria-expanded={catOpen}
                className="flex h-8 items-center gap-0.5 rounded-full px-2.5 text-xs text-muted-foreground transition-colors hover:text-[var(--mpc-red)]"
              >
                {t('mallPc.search.catLabel')}
                <ChevronDown className="size-3" aria-hidden="true" />
              </button>
              <div className={`mpc-pop absolute start-0 top-full z-40 mt-1 w-36 rounded-md border border-[var(--mpc-line)] bg-white py-1 text-foreground shadow-lg ${catOpen ? 'is-open' : ''}`}>
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="block w-full px-3 py-1.5 text-start text-xs text-muted-foreground transition-colors hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]"
                    onClick={() => {
                      setCatOpen(false)
                      store.setCatFilter({ cat: c.id })
                    }}
                  >
                    {t(c.nameKey)}
                  </button>
                ))}
              </div>
            </div>
            <span className="h-4 w-px shrink-0 bg-[var(--mpc-line)]" aria-hidden="true" />

            <div className="relative min-w-0 flex-1">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => window.setTimeout(() => setFocused(false), 150)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') runSearch(input)
                }}
                aria-label={t('mallPc.search.placeholder')}
                className="h-full w-full bg-transparent px-2 text-sm text-foreground outline-none"
              />
              {/* 热搜词轮播 + 闪烁光标 */}
              {showHotOverlay && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setFocused(true)}
                  className="pointer-events-none absolute inset-y-0 start-2 flex items-center text-sm text-muted-foreground"
                >
                  <span key={hotWord.key} className="mpc-hotword">
                    <span>{t(hotWord.labelKey)}</span>
                  </span>
                  <span className="mpc-caret" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              aria-label={t('mallPc.search.camera')}
              onClick={() => store.showToast('mallPc.toast.demoOnly')}
              className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-[var(--mpc-red)]"
            >
              <Camera className="size-[18px]" aria-hidden="true" />
            </button>
          </div>

          {/* 圆角红色搜索按钮 */}
          <button
            type="button"
            onClick={() => runSearch(input)}
            className="h-10 shrink-0 rounded-full bg-[var(--mpc-red)] px-6 text-sm font-semibold tracking-widest text-white shadow-sm transition-colors hover:bg-[var(--mpc-red-dark)]"
          >
            {t('mallPc.search.btnWide')}
          </button>

          {/* AI 助手小按钮 */}
          <button
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className="hidden h-10 shrink-0 items-center gap-1 rounded-full bg-white px-3.5 text-xs font-semibold text-[var(--mpc-red)] transition-transform hover:scale-105 lg:flex"
          >
            <Sparkles className="size-3.5" aria-hidden="true" />
            {t('mallPc.search.ai')}
          </button>
        </div>

        {/* focus 搜索面板：搜索历史 + 热搜榜单两列 */}
        {showFocusPanel && (
          <div className="absolute inset-x-0 top-full z-40 mt-2 rounded-md border border-[var(--mpc-line)] bg-white text-foreground shadow-xl">
            <div className="grid grid-cols-2 divide-x divide-[var(--mpc-line)]">
              <div className="p-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">{t('mallPc.search.history')}</span>
                  {history.length > 0 && (
                    <button
                      type="button"
                      className="text-[11px] text-muted-foreground hover:text-[var(--mpc-red)]"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setHistory([])
                        try {
                          localStorage.removeItem(LS_SEARCH_HISTORY)
                        } catch {
                          /* ignore */
                        }
                      }}
                    >
                      {t('mallPc.search.clearHistory')}
                    </button>
                  )}
                </div>
                {history.length === 0 ? (
                  <p className="py-3 text-xs text-muted-foreground">{t('mallPc.search.noHistory')}</p>
                ) : (
                  <ul className="space-y-px">
                    {history.map((h) => (
                      <li key={h}>
                        <button
                          type="button"
                          className="block w-full truncate rounded-sm px-2 py-1.5 text-start text-xs transition-colors hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setInput(h)
                            runSearch(h)
                          }}
                        >
                          {h}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="p-3">
                <p className="mb-1.5 text-xs font-semibold text-foreground">{t('mallPc.search.hotBoard')}</p>
                <ul className="space-y-px">
                  {HOT_WORDS.map((w, i) => (
                    <li key={w.key}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-start text-xs transition-colors hover:bg-[var(--mpc-red-soft)]"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setInput(t(w.labelKey))
                          runSearch(t(w.labelKey))
                        }}
                      >
                        <span
                          className={`w-4 text-center font-bold ${i < 3 ? 'text-[var(--mpc-red)]' : 'text-muted-foreground/50'}`}
                          aria-hidden="true"
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{t(w.labelKey)}</span>
                        {i < 3 && <span className="shrink-0 text-[10px] font-semibold text-[var(--mpc-red)]">{t('mallPc.search.hotTag')}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* 搜索联想下拉（输入时） */}
        {showSuggest && (
          <div className="absolute inset-x-0 top-full z-40 mt-2 overflow-hidden rounded-md border border-[var(--mpc-line)] bg-white text-foreground shadow-xl">
            {suggestions.length === 0 ? (
              <div className="px-3 py-3 text-sm text-muted-foreground">{t('mallPc.search.noSuggest')}</div>
            ) : (
              <ul>
                {suggestions.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-start transition-colors hover:bg-[var(--mpc-red-soft)]"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setInput(t(p.nameKey))
                        runSearch(t(p.nameKey))
                      }}
                    >
                      <ArtImage product={p} className="h-9 w-9 shrink-0" />
                      <span className="min-w-0 flex-1 truncate text-sm">{t(p.nameKey)}</span>
                      <span className="text-sm font-semibold text-[var(--mpc-red)]">¥{p.price}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* 搜索框下一行：白色小字热搜词（竖线分隔） */}
        <div className="mt-2 hidden items-center text-xs text-white/85 md:flex">
          {HOT_WORDS.map((w, i) => (
            <span key={w.key} className="flex items-center">
              {i > 0 && <span className="mx-2 h-2.5 w-px bg-white/35" aria-hidden="true" />}
              <button
                type="button"
                className="transition-colors hover:text-white hover:underline"
                onClick={() => {
                  setInput(t(w.labelKey))
                  runSearch(t(w.labelKey))
                }}
              >
                {t(w.labelKey)}
              </button>
            </span>
          ))}
        </div>
      </div>

      {/* 右侧：活动卡 + 购物车（与搜索框同排，基线对齐） */}
      <div className="hidden shrink-0 items-center gap-2.5 md:flex">
        <GiftCard />
          {/* 购物车：白底圆角按钮 + hover 浮层；mpc-cart-anchor 是「飞入购物车」动画的落点 */}
          <div
            id="mpc-cart-anchor"
            className="relative"
            onMouseEnter={() => setCartHover(true)}
            onMouseLeave={() => setCartHover(false)}
          >
            <button
              type="button"
              onClick={() => store.setCartOpen(true)}
              className="relative flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-[var(--mpc-red)] shadow-sm transition-transform hover:scale-[1.03]"
            >
              <CartGlyph />
              <span>{t('mallPc.top.cart')}</span>
              {store.cartCount > 0 && (
                <span key={store.cartPulse} className={`mpc-cart-badge absolute -top-1.5 -end-1.5 flex min-w-[18px] items-center justify-center rounded-full bg-[var(--mpc-red)] px-1 text-[10px] font-bold leading-[18px] text-white`}>
                  {store.cartCount}
                </span>
              )}
            </button>

          {/* hover 浮层：上方弹出，带小箭头 */}
          <div
            className={`mpc-pop absolute bottom-full end-0 z-50 mb-2 w-72 rounded-md border border-[var(--mpc-line)] bg-white text-foreground shadow-xl ${cartHover ? 'is-open' : ''}`}
            role="tooltip"
          >
            <span className="mpc-pop-arrow" aria-hidden="true" />
            {store.cartCount === 0 ? (
              <div className="flex flex-col items-center gap-1.5 px-4 py-5 text-center">
                <CartGlyph />
                <p className="text-xs text-muted-foreground">{t('mallPc.header.cartTip')}</p>
              </div>
            ) : (
              <>
                <ul className="max-h-56 overflow-y-auto p-2">
                  {store.cart.slice(0, 4).map((item) => {
                    const p = PRODUCTS.find((x) => x.id === item.productId)
                    if (!p) return null
                    return (
                      <li key={`${item.productId}-${item.spec}`}>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 rounded-sm p-1.5 text-start transition-colors hover:bg-[var(--mpc-red-soft)]"
                          onClick={() => {
                            setCartHover(false)
                            store.setCartOpen(true)
                          }}
                        >
                          <ArtImage product={p} className="h-10 w-10 shrink-0" />
                          <span className="min-w-0 flex-1 truncate text-xs">{t(p.nameKey)}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">×{item.qty}</span>
                          <span className="shrink-0 text-xs font-semibold text-[var(--mpc-red)]">
                            ¥{(store.isPlus && p.plusPrice ? p.plusPrice : p.price) * item.qty}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
                <div className="flex items-center justify-between border-t border-[var(--mpc-line)] px-3 py-2">
                  <span className="text-xs text-muted-foreground">{t('mallPc.cart.count', { count: store.cartCount })}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCartHover(false)
                      store.setCartOpen(true)
                    }}
                    className="h-7 bg-[var(--mpc-red)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
                  >
                    {t('mallPc.header.goCart')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------- 红区整体（tabs + header + 活动卡排） ---------------- */
export function SiteBanner() {
  return (
    <section className="mpc-banner">
      <div className="mpc-banner-decor" aria-hidden="true" />
      <ChannelTabs />
      <SiteHeader />
      <ActCardRow />
    </section>
  )
}

/* ---------------- 红区下方：白底彩色 emoji 频道图标行 ---------------- */
const CHANNELS = [
  { key: 'mallPc.ch.h1', emoji: '🔌' },
  { key: 'mallPc.ch.h2', emoji: '🎫' },
  { key: 'mallPc.ch.h3', emoji: '⚡' },
  { key: 'mallPc.ch.h4', emoji: '📺' },
  { key: 'mallPc.ch.h5', emoji: '✨' },
  { key: 'mallPc.ch.h6', emoji: '📦' },
  { key: 'mallPc.ch.h7', emoji: '🏪' },
  { key: 'mallPc.ch.h8', emoji: '🛍️' },
  { key: 'mallPc.ch.h9', emoji: '🧭' },
  { key: 'mallPc.ch.h10', emoji: '🔥' },
] as const

export function ChannelStrip() {
  const { t } = useTranslation()
  const store = useStore()
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const actions = [
    () => scrollTo('mpc-floor-f2'),
    () => scrollTo('mpc-floor-coupon'),
    () => scrollTo('mpc-floor-flash'),
    () => scrollTo('mpc-floor-live'),
    () => scrollTo('mpc-floor-f1'),
    () => store.showToast('mallPc.toast.demoOnly'),
    () => store.showToast('mallPc.toast.demoOnly'),
    () => store.showToast('mallPc.toast.demoOnly'),
    () => store.showToast('mallPc.toast.demoOnly'),
    () => scrollTo('mpc-floor-list'),
  ]

  return (
    <nav className="bg-white" aria-label={t('mallPc.ch.label')}>
      <div className="mpc-container flex items-start justify-center gap-4 px-2 py-3.5">
        {CHANNELS.map(({ key, emoji }, i) => (
          <button key={key} type="button" onClick={actions[i]} className="mpc-ch-icon flex w-[68px] flex-col items-center gap-1.5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--mpc-topbar)] text-xl leading-none" aria-hidden="true">
              {emoji}
            </span>
            <span className="text-xs text-foreground transition-colors hover:text-[var(--mpc-red)]">{t(key)}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}

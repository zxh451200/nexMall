import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, Flame, Loader2, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CardSkeleton, ProductCard } from './card'
import { LiveFloor } from './live'
import {
  BANNERS,
  HOT_WORDS,
  KINGKONG,
  PRODUCTS,
  SECKILL_IDS,
  SECKILL_PROGRESS,
  fmt,
  pick,
  productById,
  type Product,
} from './data'
import { useMall, useZh } from './store'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const CD_INIT = 2 * 3600 + 15 * 60 + 30

export function HomePage() {
  const { t } = useTranslation()
  const zh = useZh()
  const openView = useMall((s) => s.openView)
  const focusCategory = useMall((s) => s.focusCategory)
  const scrollRef = useRef<HTMLDivElement>(null)
  const bannerRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)
  const touchStartY = useRef<number | null>(null)

  // 首次加载骨架屏
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const tm = window.setTimeout(() => setReady(true), 900)
    return () => window.clearTimeout(tm)
  }, [])

  // 下拉刷新（真实重载 mock：换一批）
  const [pullDist, setPullDist] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const [order, setOrder] = useState<Product[]>(() => shuffle(PRODUCTS))
  // 瀑布流 + 加载更多（mock 翻页）
  const [pages, setPages] = useState(1)
  const [loadingMore, setLoadingMore] = useState(false)
  const [end, setEnd] = useState(false)
  const doRefresh = () => {
    setRefreshing(true)
    setPullDist(48)
    window.setTimeout(() => {
      setOrder(shuffle(PRODUCTS))
      setPages(1)
      setEnd(false)
      setPullDist(0)
      setRefreshing(false)
      toast.success(t('mallMp.refresh.done'))
    }, 1100)
  }
  const onTouchStart = (e: React.TouchEvent) => {
    const el = scrollRef.current
    if (el && el.scrollTop <= 0 && !refreshing) touchStartY.current = e.touches[0].clientY
  }
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current == null || refreshing) return
    const dist = e.touches[0].clientY - touchStartY.current
    const el = scrollRef.current
    if (dist > 0 && el && el.scrollTop <= 0) setPullDist(Math.min(90, dist * 0.45))
  }
  const onTouchEnd = () => {
    if (touchStartY.current == null) return
    touchStartY.current = null
    if (pullDist >= 50) doRefresh()
    else setPullDist(0)
  }

  // 热搜词轮播
  const [hotIdx, setHotIdx] = useState(0)
  useEffect(() => {
    const iv = window.setInterval(() => setHotIdx((i) => (i + 1) % HOT_WORDS.length), 2600)
    return () => window.clearInterval(iv)
  }, [])

  // 轮播图自动播放 + 圆点
  const [bannerIdx, setBannerIdx] = useState(0)
  useEffect(() => {
    const iv = window.setInterval(() => {
      const el = bannerRef.current
      if (!el) return
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % BANNERS.length
      el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' })
    }, 3200)
    return () => window.clearInterval(iv)
  }, [])
  const onBannerScroll = () => {
    const el = bannerRef.current
    if (!el) return
    setBannerIdx(Math.round(el.scrollLeft / el.clientWidth))
  }
  const gotoBanner = (i: number) => {
    bannerRef.current?.scrollTo({ left: i * bannerRef.current.clientWidth, behavior: 'smooth' })
  }

  // 金刚区
  const onKingkong = (id: string) => {
    const item = KINGKONG.find((k) => k.id === id)
    if (!item) return
    if (item.cat) focusCategory(item.cat)
    else if (item.view) openView(item.view)
    else toast.info(t('mallMp.home.comingSoon'), { description: t('mallMp.home.comingSoonDesc') })
  }

  // 秒杀倒计时（真实走秒）
  const [cd, setCd] = useState(CD_INIT)
  useEffect(() => {
    const iv = window.setInterval(() => setCd((c) => (c > 0 ? c - 1 : CD_INIT)), 1000)
    return () => window.clearInterval(iv)
  }, [])
  const hh = String(Math.floor(cd / 3600)).padStart(2, '0')
  const mm = String(Math.floor((cd % 3600) / 60)).padStart(2, '0')
  const ss = String(cd % 60).padStart(2, '0')
  const seckill = SECKILL_IDS.map((id) => productById(id)).filter((p): p is Product => p !== undefined)

  // 瀑布流商品列表
  const items = useMemo(() => {
    const arr: Product[] = []
    for (let pg = 0; pg < pages; pg++) {
      for (const p of order) arr.push(pg === 0 ? p : { ...p, id: `${p.id}#${pg}` })
    }
    return arr
  }, [order, pages])
  const colA = items.filter((_, i) => i % 2 === 0)
  const colB = items.filter((_, i) => i % 2 === 1)

  const loadMore = () => {
    if (loadingMore || end) return
    setLoadingMore(true)
    window.setTimeout(() => {
      setPages((p) => {
        if (p + 1 >= 4) setEnd(true)
        return p + 1
      })
      setLoadingMore(false)
    }, 800)
  }
  useEffect(() => {
    const el = sentinelRef.current
    const root = scrollRef.current
    if (!el || !root) return
    const ob = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore()
      },
      { root, rootMargin: '160px' },
    )
    ob.observe(el)
    return () => ob.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loadingMore, end, pages])

  const pullLabel = refreshing
    ? t('mallMp.refresh.loading')
    : pullDist >= 50
      ? t('mallMp.refresh.release')
      : t('mallMp.refresh.idle')

  return (
    <div
      ref={scrollRef}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      className="mpm-no-scrollbar flex-1 overflow-y-auto overscroll-contain"
    >
      {/* 下拉刷新指示区 */}
      <div
        className="flex items-center justify-center overflow-hidden text-xs text-muted-foreground transition-[height] duration-200"
        style={{ height: pullDist }}
      >
        <Loader2 className={`me-1 h-4 w-4 ${refreshing ? 'mpm-spin text-[var(--mpm-red)]' : 'hidden'}`} />
        {pullLabel}
      </div>

      {/* 搜索框（热搜词轮播特效） */}
      <div className="bg-gradient-to-b from-[var(--mpm-red)] to-[var(--mpm-orange)] px-3 pb-3 pt-1">
        <button
          type="button"
          onClick={() => openView('search')}
          className="flex h-10 w-full items-center gap-2 rounded-full bg-white px-3 text-start shadow-md transition-transform active:scale-[0.98]"
        >
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <span className="relative h-5 flex-1 overflow-hidden">
            <span
              key={hotIdx}
              className="mpm-word-up absolute inset-0 truncate text-xs leading-5 text-muted-foreground"
            >
              {pick(HOT_WORDS[hotIdx], zh)}
            </span>
          </span>
          <span className="grid h-7 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-xs font-medium text-white">
            {t('mallMp.search.btn')}
          </span>
        </button>
      </div>

      {/* 轮播图：自动播放 + 手势 + 圆点 */}
      <div className="px-3 pt-3">
        <div className="relative overflow-hidden rounded-2xl shadow-md">
          <div
            ref={bannerRef}
            onScroll={onBannerScroll}
            className="mpm-snap flex w-full overflow-x-auto"
            style={{ scrollbarWidth: 'none' }}
          >
            {BANNERS.map((b) => (
              <div key={b.id} className={`relative flex h-36 w-full items-center bg-gradient-to-br ${b.gradient}`}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-30" aria-hidden>
                  <circle cx="85" cy="20" r="34" fill="white" fillOpacity="0.4" />
                  <circle cx="15" cy="90" r="26" fill="white" fillOpacity="0.35" />
                  <circle cx="60" cy="85" r="14" fill="white" fillOpacity="0.3" />
                </svg>
                <div className="relative z-10 px-5 text-white">
                  <p className="text-lg font-bold drop-shadow">{pick(b.title, zh)}</p>
                  <p className="mt-1 text-xs opacity-90">{pick(b.sub, zh)}</p>
                  <span className="mt-3 inline-flex items-center gap-0.5 rounded-full bg-white/25 px-3 py-1 text-[11px] backdrop-blur transition-transform active:scale-95">
                    {t('mallMp.banner.go')} <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="absolute bottom-2 start-1/2 flex -translate-x-1/2 gap-1.5">
            {BANNERS.map((b, i) => (
              <button
                key={b.id}
                type="button"
                aria-label={`${t('mallMp.banner.slide')} ${i + 1}`}
                onClick={() => gotoBanner(i)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === bannerIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* 直播楼层：横滑直播卡 */}
      <LiveFloor />

      {/* 金刚区 */}
      <div className="grid grid-cols-4 gap-y-3 px-3 py-4">
        {KINGKONG.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => onKingkong(k.id)}
            className="mpm-press flex min-h-[52px] flex-col items-center gap-1.5"
          >
            <span className={`grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br ${k.bg} shadow-sm`}>
              <k.icon className="h-5 w-5 text-white" />
            </span>
            <span className="text-[11px] text-foreground">{t(`mallMp.kingkong.${k.id}`)}</span>
          </button>
        ))}
      </div>

      {/* 秒杀楼层：倒计时 + 横滑 + 进度条 */}
      <div className="mx-3 mb-3 rounded-2xl bg-card p-3 shadow-sm">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Flame className="h-5 w-5 text-[var(--mpm-red)]" />
            <span className="text-sm font-bold text-[var(--mpm-red)]">{t('mallMp.home.seckill')}</span>
            <span className="ms-1 flex items-center gap-0.5 text-xs font-semibold tabular-nums">
              <span className="rounded bg-foreground px-1 py-0.5 text-[10px] text-background">{hh}</span>:
              <span className="rounded bg-foreground px-1 py-0.5 text-[10px] text-background">{mm}</span>:
              <span className="rounded bg-[var(--mpm-red)] px-1 py-0.5 text-[10px] text-white">{ss}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => toast.info(t('mallMp.home.comingSoon'))}
            className="flex items-center text-[11px] text-muted-foreground"
          >
            {t('mallMp.home.seckillMore')} <ChevronRight className="h-3 w-3" />
          </button>
        </div>
        <div className="mpm-no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {seckill.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => useMall.getState().openDetail(p.id)}
              className="mpm-press-sm w-24 shrink-0 text-start"
            >
              <div className={`relative h-24 w-full overflow-hidden rounded-xl bg-gradient-to-br ${p.gradient}`}>
                <span className="absolute bottom-1 start-1 rounded-full bg-[var(--mpm-red)] px-1.5 py-0.5 text-[9px] font-bold text-white">
                  -{Math.round((1 - p.price / p.origin) * 100)}%
                </span>
              </div>
              <p className="mt-1 text-sm font-bold text-[var(--mpm-red)]">¥{fmt(p.price)}</p>
              <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="relative h-full rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] transition-[width] duration-700"
                  style={{ width: `${SECKILL_PROGRESS[p.id] ?? 40}%` }}
                >
                  <span className="mpm-sheen absolute inset-y-0 w-1/2 bg-white/40" />
                </div>
              </div>
              <p className="mt-0.5 text-[9px] text-muted-foreground">
                {t('mallMp.home.seckillSold', { n: SECKILL_PROGRESS[p.id] ?? 40 })}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* 瀑布流双列 */}
      <div className="px-3 pb-2">
        <p className="mb-2 flex items-center gap-1 text-sm font-semibold text-foreground">
          <span className="h-4 w-1 rounded bg-[var(--mpm-red)]" />
          {t('mallMp.home.picks')}
        </p>
        {!ready ? (
          <div className="grid grid-cols-2 gap-2">
            {[0, 1, 2, 3].map((i) => (
              <CardSkeleton key={i} h={[150, 120, 132, 158][i]} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-2">
              {colA.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <div className="space-y-2">
              {colB.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
        {/* 加载更多哨兵 */}
        <div ref={sentinelRef} className="flex h-12 items-center justify-center text-xs text-muted-foreground">
          {loadingMore ? (
            <span className="flex items-center gap-1">
              <Loader2 className="h-3.5 w-3.5 mpm-spin" /> {t('mallMp.list.loading')}
            </span>
          ) : end ? (
            t('mallMp.list.end')
          ) : (
            ready && t('mallMp.list.loadMore')
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * 星选优选 · PC 端京东风格特效展示页（纯前端演示，不接后端接口）。
 * 所有数据均为 mock；购物车/收藏/优惠券/关注店铺持久化在 localStorage。
 * 结构：服务条 → 红色沉浸横幅区 → emoji 频道行 → 40px 导航条 → 首屏三栏 →
 * 四迷你卡 → 秒杀 → 直播 → 商品楼层 ×3 → 瀑布流信息流 → 领券 → 页脚；
 * 滚动越过首屏后组合吸顶（logo+搜索+购物车 + emoji 频道标签行）。
 */
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { CATEGORIES, PRODUCTS } from './data'
import { StoreProvider, useStore } from './store'
import { TopBar } from './components/TopBar'
import { SiteBanner, ChannelStrip } from './components/SiteHeader'
import { CategoryNav } from './components/CategoryNav'
import { Hero } from './components/Hero'
import { FlashSale } from './components/FlashSale'
import { CouponFloor, ProductFloor } from './components/Floors'
import { ProductCard } from './components/ProductCard'
import { MiniCards } from './components/MiniCards'
import { Waterfall } from './components/Waterfall'
import { StickyCombo } from './components/StickyCombo'
import { DetailModal } from './components/DetailModal'
import { AddCartBanner } from './components/AddCartBanner'
import { CartDrawer } from './components/CartDrawer'
import { FavoritesDrawer } from './components/FavoritesDrawer'
import { FloatBar } from './components/FloatBar'
import { SiteFooter } from './components/SiteFooter'
import { LiveFloor } from './components/LiveFloor'
import { LiveRoom } from './components/LiveRoom'
import { PlusModal } from './components/PlusModal'
import { Reveal } from './components/Reveal'
import { SortBar, sortProducts, type PriceDir, type SortKey } from './components/SortBar'
import { Pagination } from './components/Pagination'
import { ShopModal } from './components/ShopModal'
import './mall-pc.css'

const PAGE_SIZE = 12

/** 搜索/分类激活时的过滤结果区：排序栏 + 每页 12 条分页 */
function ResultsSection() {
  const { t } = useTranslation()
  const store = useStore()
  const [sortKey, setSortKey] = useState<SortKey>('default')
  const [priceDir, setPriceDir] = useState<PriceDir>('asc')
  const [page, setPage] = useState(1)

  const results = useMemo(() => {
    const kw = store.search.trim().toLowerCase()
    const cf = store.catFilter
    return PRODUCTS.filter((p) => {
      if (cf) {
        if (p.cat !== cf.cat) return false
        if (cf.sub && p.sub !== cf.sub) return false
      }
      if (kw) {
        const hay = `${t(p.nameKey)} ${p.id}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
  }, [store.search, store.catFilter, t])

  // 筛选或排序变化时回到第一页
  useEffect(() => {
    setPage(1)
  }, [store.search, store.catFilter, sortKey, priceDir])

  const sorted = useMemo(() => sortProducts(results, sortKey, priceDir), [results, sortKey, priceDir])
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const pageItems = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const changePage = (p: number) => {
    setPage(Math.min(Math.max(1, p), totalPages))
    document.getElementById('mpc-floor-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const cf = store.catFilter
  const catName = cf ? t(CATEGORIES.find((c) => c.id === cf.cat)?.nameKey ?? '') : ''
  const subName = cf?.sub
    ? t(CATEGORIES.find((c) => c.id === cf.cat)?.children.find((s) => s.id === cf.sub)?.nameKey ?? '')
    : ''

  return (
    <Reveal>
      <section id="mpc-floor-results" className="scroll-mt-20">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <button type="button" onClick={store.clearFilters} className="text-muted-foreground transition hover:text-[var(--mpc-red)]">
            {t('mallPc.results.all')}
          </button>
          <span className="text-muted-foreground/50">/</span>
          {store.search.trim() ? (
            <span>
              {t('mallPc.results.for', { kw: store.search.trim() })}
            </span>
          ) : (
            <span className="font-medium">{catName}</span>
          )}
          {subName && (
            <>
              <span className="text-muted-foreground/50">/</span>
              <span className="font-medium text-[var(--mpc-red)]">{subName}</span>
            </>
          )}
          <span className="text-xs text-muted-foreground">{t('mallPc.results.count', { count: results.length })}</span>
          <button
            type="button"
            onClick={store.clearFilters}
            className="ms-auto min-h-7 border border-[var(--mpc-line)] px-3 text-xs text-muted-foreground transition hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]"
          >
            {t('mallPc.results.clear')}
          </button>
        </div>

        <div className="mb-3">
          <SortBar
            sortKey={sortKey}
            priceDir={priceDir}
            onChange={(key, dir) => {
              setSortKey(key)
              setPriceDir(dir)
            }}
          />
        </div>

        {results.length === 0 ? (
          <div className="flex flex-col items-center gap-2 border border-[var(--mpc-line)] bg-white py-16 text-muted-foreground">
            <p className="text-sm">{t('mallPc.results.empty')}</p>
            <button type="button" onClick={store.clearFilters} className="min-h-9 bg-[var(--mpc-red)] px-5 text-sm text-white hover:bg-[var(--mpc-red-dark)]">
              {t('mallPc.results.back')}
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {pageItems.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            <Pagination page={page} total={totalPages} onChange={changePage} />
          </>
        )}
      </section>
    </Reveal>
  )
}

function Toast() {
  const { t } = useTranslation()
  const store = useStore()
  if (!store.toastKey) return null
  return (
    <div className="mpc-toast pointer-events-none fixed start-1/2 top-16 z-[70] -translate-x-1/2 rounded-full bg-black/80 px-5 py-2.5 text-sm text-white shadow-xl rtl:translate-x-1/2" role="status">
      {t(store.toastKey)}
    </div>
  )
}

function PageBody() {
  const { t } = useTranslation()
  const store = useStore()
  const filterActive = !!store.search.trim() || !!store.catFilter
  // 独立商城入口（store.html）下，详情按京东方式以整页呈现；后台壳内保持弹层
  const asPage = useMemo(() => /store\.html$/.test(window.location.pathname), [])
  const inDetailPage = asPage && !!store.detail

  return (
    <div className="min-h-full bg-[var(--mpc-topbar)] pb-4">
      <TopBar />
      <SiteBanner />
      <ChannelStrip />
      {!inDetailPage && <CategoryNav />}
      {!inDetailPage && <Hero />}
      {!inDetailPage && <StickyCombo />}

      {inDetailPage ? (
        <DetailModal mode="page" />
      ) : (
        <>
          <main className="mpc-container flex flex-col gap-6 px-2 pt-5">
            {filterActive ? (
              <ResultsSection />
            ) : (
              <>
                <FlashSale />
                <LiveFloor />
                <ProductFloor floorId="f1" titleKey="mallPc.f1.title" subKey="mallPc.f1.sub" tone={1} />
                <ProductFloor floorId="f2" titleKey="mallPc.f2.title" subKey="mallPc.f2.sub" tone={3} />
                <ProductFloor floorId="f3" titleKey="mallPc.f3.title" subKey="mallPc.f3.sub" tone={5} />
              </>
            )}
            <p className="pt-2 text-center text-xs text-muted-foreground">{t('mallPc.mockBanner')}</p>
          </main>
          {/* 瀑布流信息流：京东式全宽多列 */}
          {!filterActive && (
            <div className="mx-auto w-full max-w-[1760px] px-4 pb-4">
              <Waterfall />
            </div>
          )}
          {filterActive && (
            <div className="mx-auto w-full max-w-[1760px] px-4 pb-4">
              <ResultsSection />
            </div>
          )}
          <CouponFloor />
        </>
      )}

      <SiteFooter />

      {!asPage && <DetailModal />}
      <ShopModal />
      <CartDrawer />
      <FavoritesDrawer />
      <PlusModal />
      <LiveRoom />
      <FloatBar />
      <AddCartBanner />
      <Toast />
    </div>
  )
}

export default function MallPcPage() {
  return (
    <StoreProvider>
      <div className="mall-pc-scope text-foreground">
        <PageBody />
      </div>
    </StoreProvider>
  )
}

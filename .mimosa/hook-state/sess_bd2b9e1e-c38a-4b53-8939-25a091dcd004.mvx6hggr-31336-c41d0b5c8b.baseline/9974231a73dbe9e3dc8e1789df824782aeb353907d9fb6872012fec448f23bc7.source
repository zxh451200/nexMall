import { useEffect, useRef, useState } from 'react'
import { Home, LayoutGrid, ShoppingCart, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { CartPage } from './cart'
import { CategoryPage } from './category'
import { AddressView } from './address'
import { CashierSheet } from './cashier'
import { CouponsView } from './coupons'
import { FavoritesView } from './favorites'
import { HomePage } from './home'
import { LiveRoomOverlay } from './live'
import { MinePage } from './mine'
import { PlusSheet } from './member'
import { OrdersView, OrderDetailView } from './orders'
import { ProductSheet } from './product-sheet'
import { SearchView } from './search'
import { SettleSheet } from './settle'
import { ServiceIm } from './im'
import { useMall, useCartCount, type TabKey } from './store'
import './style.css'

const TABS: { key: TabKey; icon: typeof Home }[] = [
  { key: 'home', icon: Home },
  { key: 'category', icon: LayoutGrid },
  { key: 'cart', icon: ShoppingCart },
  { key: 'mine', icon: UserRound },
]

interface Floater {
  id: number
}

export default function MallMpPage() {
  const { t } = useTranslation()
  const tab = useMall((s) => s.tab)
  const setTab = useMall((s) => s.setTab)
  const view = useMall((s) => s.view)
  const detailId = useMall((s) => s.detailId)
  const settleItems = useMall((s) => s.settleItems)
  const imOpen = useMall((s) => s.imOpen)
  const plusOpen = useMall((s) => s.plusOpen)
  const liveOpen = useMall((s) => s.liveOpen)
  const cashierOpen = useMall((s) => s.cashierOpen)
  const pulse = useMall((s) => s.pulse)
  const count = useCartCount()

  const [floaters, setFloaters] = useState<Floater[]>([])
  const [bump, setBump] = useState(0)
  const prevPulse = useRef(pulse)

  useEffect(() => {
    if (pulse === prevPulse.current) return
    prevPulse.current = pulse
    const id = Date.now() + Math.random()
    setFloaters((f) => [...f, { id }])
    setBump((b) => b + 1)
    const timer = window.setTimeout(() => setFloaters((f) => f.filter((x) => x.id !== id)), 900)
    return () => window.clearTimeout(timer)
  }, [pulse])

  const labels: Record<TabKey, string> = {
    home: t('mallMp.tabs.home'),
    category: t('mallMp.tabs.category'),
    cart: t('mallMp.tabs.cart'),
    mine: t('mallMp.tabs.mine'),
  }

  const panelCls = (k: TabKey) =>
    k === tab ? 'mpm-tab-enter absolute inset-0 flex flex-col' : 'hidden'

  return (
    <div className="mall-mp-scope flex justify-center bg-muted/50 md:py-6">
      <div className="relative flex h-[86vh] max-h-[900px] min-h-[560px] w-full max-w-[480px] flex-col overflow-hidden bg-muted/40 md:rounded-3xl md:border md:shadow-2xl">
        {/* 小程序顶栏：品牌名 + 假胶囊 */}
        <header className="relative z-10 flex shrink-0 items-center justify-between bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] px-4 pb-2.5 pt-3 text-white">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/20 text-base font-bold leading-none">
              星
            </span>
            <span className="text-base font-semibold tracking-wide">{t('mallMp.brand')}</span>
          </div>
          <div className="flex h-7 items-center overflow-hidden rounded-full border border-white/60 bg-black/10">
            <button
              type="button"
              aria-label={t('mallMp.capsule.menu')}
              className="grid h-7 w-10 place-items-center border-e border-white/50 transition-transform active:scale-90"
            >
              <span className="flex flex-col gap-[3px]">
                <span className="block h-[2px] w-3.5 rounded bg-white" />
                <span className="block h-[2px] w-3.5 rounded bg-white" />
              </span>
            </button>
            <button
              type="button"
              aria-label={t('mallMp.capsule.close')}
              className="grid h-7 w-10 place-items-center transition-transform active:scale-90"
            >
              <svg viewBox="0 0 14 14" className="h-3 w-3" aria-hidden>
                <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </header>

        {/* 主体：四个 tab 面板 + 子页面覆盖层 */}
        <div className="relative flex-1 overflow-hidden bg-background">
          <div className={panelCls('home')}>
            <HomePage />
          </div>
          <div className={panelCls('category')}>
            <CategoryPage />
          </div>
          <div className={panelCls('cart')}>
            <CartPage />
          </div>
          <div className={panelCls('mine')}>
            <MinePage />
          </div>

          {view === 'search' && (
            <ViewShell>
              <SearchView />
            </ViewShell>
          )}
          {view === 'orders' && (
            <ViewShell>
              <OrdersView />
            </ViewShell>
          )}
          {view === 'orderDetail' && (
            <ViewShell>
              <OrderDetailView />
            </ViewShell>
          )}
          {view === 'favorites' && (
            <ViewShell>
              <FavoritesView />
            </ViewShell>
          )}
          {view === 'coupons' && (
            <ViewShell>
              <CouponsView />
            </ViewShell>
          )}
          {view === 'addresses' && (
            <ViewShell>
              <AddressView />
            </ViewShell>
          )}
        </div>

        {/* 底部 tab 栏 */}
        <nav className="relative z-20 flex shrink-0 items-stretch border-t bg-background pb-[env(safe-area-inset-bottom)]">
          {TABS.map(({ key, icon: Icon }) => {
            const active = tab === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className="relative flex min-h-[60px] flex-1 flex-col items-center justify-center gap-0.5 transition-colors"
                aria-current={active ? 'page' : undefined}
              >
                <span
                  className={`relative transition-all duration-200 ${active ? 'scale-110' : 'scale-100'}`}
                >
                  <Icon
                    className={`h-5 w-5 transition-colors ${active ? 'text-[var(--mpm-red)]' : 'text-muted-foreground'}`}
                    strokeWidth={active ? 2.4 : 2}
                  />
                  {key === 'cart' && count > 0 && (
                    <span
                      key={bump}
                      className="mpm-bump absolute -end-2.5 -top-1.5 grid min-w-[18px] place-items-center rounded-full bg-[var(--mpm-red)] px-1 text-[10px] font-bold leading-[18px] text-white"
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                  )}
                  {key === 'cart' &&
                    floaters.map((f) => (
                      <span
                        key={f.id}
                        className="mpm-float-up pointer-events-none absolute -top-2 start-1/2 -ms-2 text-sm font-bold text-[var(--mpm-red)]"
                      >
                        +1
                      </span>
                    ))}
                </span>
                <span
                  className={`text-[10px] leading-none transition-colors ${
                    active ? 'font-semibold text-[var(--mpm-red)]' : 'text-muted-foreground'
                  }`}
                >
                  {labels[key]}
                </span>
              </button>
            )
          })}
        </nav>

        {/* 商品详情半屏弹层 */}
        {detailId && <ProductSheet productId={detailId} />}
        {/* 模拟结算弹层 */}
        {settleItems && <SettleSheet />}
        {/* 收银台浮层（结算提交后，支付成功才生成订单） */}
        {cashierOpen && <CashierSheet />}
        {/* PLUS 会员中心浮层 */}
        {plusOpen && <PlusSheet />}
        {/* 全屏直播间浮层 */}
        {liveOpen && <LiveRoomOverlay roomId={liveOpen} />}
        {/* 客服 IM 浮层 */}
        {imOpen && <ServiceIm />}
      </div>
    </div>
  )
}

function ViewShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mpm-page-enter absolute inset-0 z-30 flex flex-col bg-background">
      {children}
    </div>
  )
}

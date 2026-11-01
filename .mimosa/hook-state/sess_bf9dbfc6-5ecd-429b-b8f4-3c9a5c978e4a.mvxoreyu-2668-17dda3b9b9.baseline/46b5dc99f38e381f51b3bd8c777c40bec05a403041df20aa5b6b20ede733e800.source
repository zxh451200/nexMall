import {
  ChevronRight,
  CreditCard,
  Crown,
  Heart,
  LifeBuoy,
  LogIn,
  MapPin,
  PackageOpen,
  ScrollText,
  ShieldCheck,
  Star,
  Ticket,
  Truck,
  Wallet,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useMall } from './store'

export function MinePage() {
  const { t } = useTranslation()
  const loggedIn = useMall((s) => s.loggedIn)
  const nickname = useMall((s) => s.nickname)
  const isPlus = useMall((s) => s.isPlus)
  const openPlus = useMall((s) => s.openPlus)
  const login = useMall((s) => s.login)
  const logout = useMall((s) => s.logout)
  const openView = useMall((s) => s.openView)
  const openIm = useMall((s) => s.openIm)
  const orders = useMall((s) => s.orders)
  const favorites = useMall((s) => s.favorites)
  const claimedCoupons = useMall((s) => s.claimedCoupons)

  const requireLogin = (): boolean => {
    if (!loggedIn) {
      toast.warning(t('mallMp.login.pleaseLogin'))
      return false
    }
    return true
  }

  const orderEntries: { key: string; icon: typeof Truck; count: number }[] = [
    { key: 'pendingPay', icon: CreditCard, count: 0 },
    { key: 'pendingShip', icon: PackageOpen, count: 0 },
    { key: 'pendingReceive', icon: Truck, count: orders.filter((o) => o.status === 'pendingReceive').length },
    { key: 'done', icon: Star, count: orders.filter((o) => o.status === 'done').length },
  ]

  const settings: { key: string; icon: typeof LifeBuoy }[] = [
    { key: 'service', icon: LifeBuoy },
    { key: 'privacy', icon: ShieldCheck },
    { key: 'about', icon: ScrollText },
  ]

  return (
    <div className="mpm-no-scrollbar flex-1 overflow-y-auto overscroll-contain">
      {/* 个人中心头部 */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[var(--mpm-red)] via-[var(--mpm-red)] to-[var(--mpm-orange)] px-4 pb-10 pt-5 text-white">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-8 w-full text-background" aria-hidden>
          <path d="M0 40V18C25 6 75 6 100 18v22z" fill="currentColor" />
        </svg>
        <div className="relative flex items-center gap-3">
          {loggedIn ? (
            <>
              <span className="relative">
                <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-white/70 bg-white/25 text-xl font-bold backdrop-blur">
                  星
                </span>
                {/* 金色 PLUS 徽标（已开通时挂在头像旁） */}
                {isPlus && (
                  <span className="mpm-pop absolute -bottom-1 start-1/2 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 px-1.5 py-px text-[9px] font-black tracking-wide text-amber-950 shadow">
                    <Crown className="h-2.5 w-2.5" />
                    PLUS
                  </span>
                )}
              </span>
              <div className="flex-1">
                <p className="text-base font-bold">{nickname}</p>
                <span className="mt-1 inline-block rounded-full bg-[var(--mpm-gold)] px-2 py-0.5 text-[10px] font-semibold text-amber-950">
                  {t('mallMp.mine.member')}
                </span>
              </div>
              <button
                type="button"
                onClick={logout}
                className="min-h-[44px] rounded-full px-2 text-[11px] text-white/80 underline-offset-2 hover:underline"
              >
                {t('mallMp.login.logout')}
              </button>
            </>
          ) : (
            <>
              <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-dashed border-white/70 bg-white/10">
                <LogIn className="h-6 w-6" />
              </span>
              <div className="flex-1">
                <button
                  type="button"
                  onClick={login}
                  className="mpm-press text-base font-bold underline-offset-2 hover:underline"
                >
                  {t('mallMp.login.loginBtn')}
                </button>
                <p className="mt-1 text-[11px] text-white/80">{t('mallMp.login.loginHint')}</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 订单宫格 */}
      <div className="-mt-6 px-3">
        <div className="rounded-2xl bg-card p-3 shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold">{t('mallMp.mine.ordersTitle')}</p>
            <button
              type="button"
              onClick={() => requireLogin() && openView('orders')}
              className="flex items-center text-[11px] text-muted-foreground"
            >
              {t('mallMp.orders.all')} <ChevronRight className="h-3 w-3" />
            </button>
          </div>
          <div className="grid grid-cols-4">
            {orderEntries.map(({ key, icon: Icon, count }) => (
              <button
                key={key}
                type="button"
                onClick={() => requireLogin() && openView('orders')}
                className="mpm-press flex min-h-[56px] flex-col items-center justify-center gap-1"
              >
                <span className="relative">
                  <Icon className="h-5 w-5 text-foreground" />
                  {count > 0 && (
                    <span className="absolute -end-2 -top-1.5 grid min-w-[16px] place-items-center rounded-full bg-[var(--mpm-red)] px-1 text-[9px] font-bold leading-4 text-white">
                      {count}
                    </span>
                  )}
                </span>
                <span className="text-[10px] text-muted-foreground">{t(`mallMp.orders.status.${key}`)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 资产卡片 */}
      <div className="grid grid-cols-3 gap-2 px-3 pt-3">
        {[
          { key: 'coupons', icon: Ticket, value: String(claimedCoupons.length), onView: 'coupons' as const },
          { key: 'balance', icon: Wallet, value: '888.80', onView: null },
          { key: 'points', icon: Star, value: '2680', onView: null },
        ].map(({ key, icon: Icon, value, onView }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              if (onView) {
                if (requireLogin()) openView(onView)
              } else {
                requireLogin()
              }
            }}
            className="mpm-press flex flex-col items-center gap-1 rounded-2xl bg-card p-3 shadow-sm"
          >
            <Icon className="h-4 w-4 text-[var(--mpm-red)]" />
            <span className="text-sm font-bold tabular-nums">{value}</span>
            <span className="text-[10px] text-muted-foreground">{t(`mallMp.mine.assets.${key}`)}</span>
          </button>
        ))}
      </div>

      {/* PLUS 会员横幅卡（黑金渐变） */}
      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={openPlus}
          className="mpm-press relative block w-full overflow-hidden rounded-2xl bg-gradient-to-r from-zinc-900 via-stone-900 to-amber-950 p-3 text-start shadow-md"
        >
          <span className="mpm-plus-shine pointer-events-none absolute inset-y-0 w-1/5 bg-white/15" />
          <span className="absolute -end-4 -top-4 h-16 w-16 rounded-full bg-[var(--mpm-gold)]/25 blur-lg" />
          <span className="relative flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-amber-400 to-yellow-600 text-amber-950 shadow">
              <Crown className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-amber-200">
                  {t('mallMp.plus.bannerTitle')}
                </span>
                <span className="rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 px-1.5 py-px text-[9px] font-black text-amber-950">
                  {t('mallMp.plus.bannerTag')}
                </span>
              </span>
              <span className="mt-0.5 block truncate text-[11px] text-white/70">
                {isPlus ? t('mallMp.plus.bannerSubDone') : t('mallMp.plus.bannerSub')}
              </span>
            </span>
            <span
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold shadow ${
                isPlus
                  ? 'bg-white/15 text-amber-200'
                  : 'bg-gradient-to-r from-[var(--mpm-gold)] to-amber-300 text-amber-950'
              }`}
            >
              {isPlus ? t('mallMp.plus.bannerCtaDone') : t('mallMp.plus.bannerCta')}
            </span>
          </span>
        </button>
      </div>

      {/* 功能列表 */}
      <div className="p-3">
        <div className="overflow-hidden rounded-2xl bg-card shadow-sm">
          {[
            { key: 'favorites', icon: Heart, badge: favorites.length, view: 'favorites' as const },
            { key: 'bag', icon: Ticket, badge: claimedCoupons.length, view: 'coupons' as const },
            { key: 'addresses', icon: MapPin, badge: 0, view: 'addresses' as const },
          ].map(({ key, icon: Icon, badge, view }) => (
            <button
              key={key}
              type="button"
              onClick={() => requireLogin() && openView(view)}
              className="flex min-h-[52px] w-full items-center gap-3 border-b border-border/60 px-4 text-start last:border-b-0 transition-colors hover:bg-accent"
            >
              <Icon className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1 text-sm">{t(`mallMp.mine.menu.${key}`)}</span>
              {badge > 0 && (
                <span className="rounded-full bg-[var(--mpm-red)]/10 px-2 text-[10px] font-semibold text-[var(--mpm-red)]">
                  {badge}
                </span>
              )}
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>

        <div className="mt-3 overflow-hidden rounded-2xl bg-card shadow-sm">
          {settings.map(({ key, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                // 客服中心打开模拟 IM；其余设置保持演示 toast
                if (key === 'service') {
                  openIm()
                  return
                }
                toast.info(t(`mallMp.mine.settings.${key}`), { description: t('mallMp.mine.settingsToastDesc') })
              }}
              className="flex min-h-[52px] w-full items-center gap-3 border-b border-border/60 px-4 text-start last:border-b-0 transition-colors hover:bg-accent"
            >
              <Icon className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1 text-sm">{t(`mallMp.mine.settings.${key}`)}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </button>
          ))}
        </div>
        <p className="py-4 text-center text-[10px] text-muted-foreground">{t('mallMp.mine.footer')}</p>
      </div>
    </div>
  )
}

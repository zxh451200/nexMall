import { Home, ShoppingBag, Store, User } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'

import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/money'
import { cartCount, useCartQuery } from '@/lib/queries'
import { useI18n } from '@/i18n'

/** 移动端底部导航（大牌电商标配）：首页 / 商店 / 购物袋 / 账户，桌面端隐藏。 */
export function MobileTabBar() {
  const { t, locale } = useI18n()
  const { pathname } = useLocation()
  const { data: cart } = useCartQuery()
  const count = cartCount(cart)
  // 商详页用底部购买栏取代全局导航，避免两层底栏叠加。
  if (pathname.startsWith('/p/')) return null

  const tabs = [
    { to: '/', label: t('nav.home'), icon: Home, active: pathname === '/' },
    { to: '/shop', label: t('nav.shop'), icon: Store, active: pathname.startsWith('/shop') },
    { to: '/cart', label: t('header.cart'), icon: ShoppingBag, active: pathname.startsWith('/cart'), badge: count },
    { to: '/account', label: t('account.entry'), icon: User, active: pathname.startsWith('/account') },
  ]

  return (
    <nav
      aria-label={t('nav.label')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-4 pb-[env(safe-area-inset-bottom)]">
        {tabs.map((tab) => {
          const Icon = tab.icon
          return (
            <Link
              key={tab.to}
              to={tab.to}
              aria-current={tab.active ? 'page' : undefined}
              className={cn(
                'relative flex h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium transition',
                tab.active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <span className="relative">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute -end-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold leading-none text-primary-foreground">
                    <bdi>{tab.badge > 99 ? `${formatNumber(99, locale)}+` : formatNumber(tab.badge, locale)}</bdi>
                  </span>
                ) : null}
              </span>
              {tab.label}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

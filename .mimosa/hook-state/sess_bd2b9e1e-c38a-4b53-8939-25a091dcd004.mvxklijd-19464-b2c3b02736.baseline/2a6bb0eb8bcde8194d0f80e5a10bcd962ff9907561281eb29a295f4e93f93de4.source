import { useQuery } from '@tanstack/react-query'
import { ChevronDown, History, MapPin, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { fetchProductFacets, fetchProducts } from '@/api/mall'
import { MenuSelect } from '@/components/menu-select'
import { MiniCart } from '@/components/mini-cart'
import { Money } from '@/components/money'
import { LOCALES, useI18n, type Locale } from '@/i18n'
import { cn } from '@/lib/cn'
import { coverUrl } from '@/lib/cover'
import { CART_ANCHOR_ID } from '@/lib/fly-to-cart'
import { memberDisplayName, memberInitial, useMemberQuery } from '@/lib/member'
import { formatNumber } from '@/lib/money'
import { setMarket, useMarket } from '@/lib/market'
import { toggleMiniCart, useMiniCartOpen } from '@/lib/mini-cart'
import { clearSearchHistory, pushSearchHistory, removeSearchHistory, useSearchHistory } from '@/lib/search-history'
import type { Market, Product } from '@/types/mall'
import { cartCount, useCartQuery } from '@/lib/queries'
import { useMemberToken } from '@/lib/session'

const MARKET_OPTIONS: ReadonlyArray<{ value: Market; labelKey: 'checkout.market.US' | 'checkout.market.CN' | 'checkout.market.EU' | 'checkout.market.SA' }> = [
  { value: 'US', labelKey: 'checkout.market.US' },
  { value: 'CN', labelKey: 'checkout.market.CN' },
  { value: 'EU', labelKey: 'checkout.market.EU' },
  { value: 'SA', labelKey: 'checkout.market.SA' },
]

const NAV_ITEMS = [
  { to: '/shop', labelKey: 'nav.shop', match: (path: string) => path.startsWith('/shop') },
  { to: '/deals', labelKey: 'nav.deals', match: (path: string) => path.startsWith('/deals') },
  { to: '/articles', labelKey: 'nav.articles', match: (path: string) => path.startsWith('/articles') },
  { to: '/orders/lookup', labelKey: 'nav.lookup', match: (path: string) => path.startsWith('/orders') },
] as const

export function SiteHeader() {
  const { t, locale, setLocale } = useI18n()
  const market = useMarket()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const { data: cart } = useCartQuery()
  const count = cartCount(cart)
  const memberToken = useMemberToken()
  const memberQuery = useMemberQuery()
  const member = memberToken ? memberQuery.data : undefined
  const memberName = memberDisplayName(member)
  const memberAvatar = memberInitial(member)
  const [searchOpen, setSearchOpen] = useState(false)
  const [shopOpen, setShopOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const miniCartOpen = useMiniCartOpen()
  const [searchFocus, setSearchFocus] = useState(false)
  const history = useSearchHistory()
  const [draft, setDraft] = useState(params.get('q') ?? '')
  const [suggestTerm, setSuggestTerm] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)

  const facetsQuery = useQuery({
    queryKey: ['header-facets'],
    queryFn: () => fetchProductFacets(),
    staleTime: 5 * 60_000,
  })
  const categories = facetsQuery.data ?? []

  const suggestionsQuery = useQuery({
    queryKey: ['search-suggest', suggestTerm, market],
    queryFn: () => fetchProducts({ page: 1, pageSize: 5, keyword: suggestTerm, market }),
    enabled: (searchOpen || searchFocus) && suggestTerm.length >= 1,
    staleTime: 30_000,
  })
  const suggestions = suggestionsQuery.data?.list ?? []

  useEffect(() => {
    const timer = setTimeout(() => setSuggestTerm(draft.trim()), 250)
    return () => clearTimeout(timer)
  }, [draft])

  useEffect(() => {
    const term = (params.get('q') ?? '').trim()
    setDraft(term)
    // 任何入口（顶栏提交、热搜、分类页深链）落到 /shop?q= 都算一次搜索
    if (term) pushSearchHistory(term)
  }, [params])

  useEffect(() => {
    setShopOpen(false)
    setNavOpen(false)
    setSearchFocus(false)
  }, [pathname])

  useEffect(() => {
    if (!shopOpen) return
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setShopOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [shopOpen])

  useEffect(() => {
    if (!searchFocus) return
    const close = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setSearchFocus(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [searchFocus])

  const goSearch = (term?: string) => {
    const q = (term ?? draft).trim()
    setSearchOpen(false)
    setSearchFocus(false)
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop')
  }

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    goSearch()
  }

  return (
    <>
      <div className="border-b border-foreground/10 bg-foreground text-background/80">
        <div className="mx-auto flex h-9 w-full max-w-[1440px] items-center justify-between gap-4 px-5 text-[10px] uppercase tracking-[0.16em] md:px-8">
          <p className="flex items-center gap-2 truncate">
            <MapPin className="h-3 w-3 shrink-0 text-background/60" aria-hidden="true" />
            <span className="truncate">{t('header.shipNote')}</span>
          </p>
          <div className="hidden items-center gap-5 md:flex">
            <Link to="/orders/lookup" className="transition hover:text-background">{t('nav.lookup')}</Link>
            <Link to="/account" className="transition hover:text-background">{t('account.entry')}</Link>
            <Link to="/articles" className="transition hover:text-background">{t('nav.articles')}</Link>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <span className="sr-only">{t('header.marketLabel')}</span>
            <MenuSelect
              ariaLabel={t('header.marketLabel')}
              value={market}
              onChange={(value) => setMarket(value as Market)}
              className="w-[76px] text-background/80"
              bare
              options={MARKET_OPTIONS.map((item) => ({ value: item.value, label: item.value }))}
            />
            <span aria-hidden="true" className="text-border">/</span>
            <MenuSelect
              ariaLabel={t('locale.label')}
              value={locale}
              onChange={(value) => setLocale(value as Locale)}
              className="w-[92px] text-background/80"
              bare
              options={LOCALES.map((item) => ({ value: item.value, label: item.value === 'zh-CN' ? '中文' : item.value === 'en-US' ? 'EN' : 'AR' }))}
            />
          </div>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex min-h-[76px] w-full max-w-[1440px] flex-wrap items-center gap-4 px-5 md:px-8">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center md:hidden"
            aria-label={navOpen ? t('header.menuClose') : t('header.menuOpen')}
            aria-expanded={navOpen}
            onClick={() => setNavOpen((open) => !open)}
          >
            {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link to="/" className="flex items-baseline gap-2" aria-label={t('header.home')}>
            <span className="font-display text-[26px] tracking-[-0.04em] text-foreground md:text-[30px]">
              {t('brand.name')}
            </span>
            <span className="hidden text-[9px] uppercase tracking-[0.3em] text-muted-foreground lg:inline">
              {t('brand.tagline')}
            </span>
          </Link>

          <div ref={searchRef} className="relative mx-auto hidden w-full max-w-xl lg:block">
            <form
              onSubmit={submitSearch}
              role="search"
              className="flex h-10 w-full items-center gap-2 border border-border bg-background px-3"
            >
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onFocus={() => setSearchFocus(true)}
                placeholder={t('header.searchPlaceholder')}
                aria-label={t('home.searchAria')}
                className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                aria-label={t('header.searchAction')}
                className="inline-flex h-8 w-10 shrink-0 items-center justify-center bg-primary text-primary-foreground transition hover:bg-primary/90"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
            {searchFocus ? (
              <SearchPanel
                draft={draft}
                suggestions={suggestions}
                history={history}
                onPickTerm={(term) => goSearch(term)}
                onRemoveTerm={removeSearchHistory}
                onClearHistory={clearSearchHistory}
                onViewAll={() => goSearch()}
              />
            ) : null}
            <div className="mt-1 flex items-center gap-3 text-[10px] text-muted-foreground">
              <span>{t('header.hotSearch')}</span>
              {[t('header.hot1'), t('header.hot2'), t('header.hot3')].map((word) => (
                <Link key={word} to={`/shop?q=${encodeURIComponent(word)}`} className="transition hover:text-primary">
                  {word}
                </Link>
              ))}
            </div>
          </div>

          <nav aria-label={t('nav.label')} className="order-last hidden w-full items-center gap-7 border-t border-border/70 py-1 md:flex">
            <div ref={menuRef} className="relative">
              <button
                type="button"
                className={cn(
                  'relative inline-flex h-11 items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.18em] transition',
                  pathname.startsWith('/shop') ? 'text-primary' : 'text-foreground hover:text-primary',
                )}
                aria-expanded={shopOpen}
                aria-haspopup="true"
                onClick={() => setShopOpen((open) => !open)}
                onMouseEnter={() => setShopOpen(true)}
              >
                {t('nav.shop')}
                <ChevronDown className={cn('h-3 w-3 transition', shopOpen && 'rotate-180')} aria-hidden="true" />
              </button>
              {shopOpen ? (
                <div className="absolute start-0 top-full w-[min(900px,calc(100vw-2rem))] overflow-hidden border border-border bg-card shadow-[0_30px_80px_-36px_rgba(28,22,16,0.45)]">
                  <div className="p-6 md:p-7">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <p className="editorial-label">{t('home.categoriesEyebrow')}</p>
                      <Link to="/shop" onClick={() => setShopOpen(false)} className="link-arrow text-[11px]">
                        {t('home.viewAll')} →
                      </Link>
                    </div>
                    <div className="mt-1 grid grid-cols-2 gap-x-8 gap-y-5 md:grid-cols-3 xl:grid-cols-4">
                      {categories.slice(0, 12).map((top) => (
                        <div key={top.id}>
                          <Link
                            to={`/shop?cat=${encodeURIComponent(top.id)}`}
                            onClick={() => setShopOpen(false)}
                            className="flex items-baseline justify-between gap-2 border-b border-border pb-1.5 text-sm font-semibold text-foreground transition hover:text-primary"
                          >
                            <span className="min-w-0 truncate">{top.name}</span>
                            <span className="shrink-0 text-[10px] font-normal tabular-nums text-muted-foreground">
                              {formatNumber(top.count, locale)}
                            </span>
                          </Link>
                          <div className="mt-0.5">
                            {(top.children ?? []).slice(0, 5).map((child) => (
                              <Link
                                key={child.id}
                                to={`/shop?cat=${encodeURIComponent(child.id)}`}
                                onClick={() => setShopOpen(false)}
                                className="flex items-center justify-between gap-2 py-1.5 text-[13px] text-muted-foreground transition hover:text-primary"
                              >
                                <span className="min-w-0 truncate">{child.name}</span>
                                <span className="shrink-0 text-[10px] tabular-nums">{formatNumber(child.count, locale)}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-2 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                      <Link to="/deals" onClick={() => setShopOpen(false)} className="transition hover:text-primary">
                        {t('nav.deals')} →
                      </Link>
                      <Link to="/articles" onClick={() => setShopOpen(false)} className="transition hover:text-primary">
                        {t('nav.articles')} →
                      </Link>
                      <Link to="/orders/lookup" onClick={() => setShopOpen(false)} className="transition hover:text-primary">
                        {t('nav.lookup')} →
                      </Link>
                      <Link to="/shop" onClick={() => setShopOpen(false)} className="ms-auto transition hover:text-primary">
                        {t('catalog.allCategories')} →
                      </Link>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            {NAV_ITEMS.filter((item) => item.to !== '/shop').map((item) => {
              const active = item.match(pathname)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative inline-flex h-11 items-center text-[11px] font-semibold uppercase tracking-[0.18em] transition',
                    active ? 'text-primary' : 'text-foreground hover:text-primary',
                  )}
                >
                  {t(item.labelKey)}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-x-0 bottom-0 h-px bg-primary transition-opacity',
                      active ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                </Link>
              )
            })}
          </nav>

          <div className="ms-auto flex items-center gap-1 md:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen((open) => !open)}
              className="inline-flex h-11 w-11 items-center justify-center text-foreground transition hover:text-primary lg:hidden"
              aria-label={t('header.searchAction')}
              aria-expanded={searchOpen}
            >
              <Search className="h-[19px] w-[19px]" />
            </button>
            <Link
              to="/account"
              className="inline-flex h-11 items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground transition hover:text-primary"
              aria-label={
                memberToken
                  ? t('account.entryAvatar', { name: memberName || t('account.entry') })
                  : t('account.signIn')
              }
            >
              {memberToken ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                  {memberAvatar ? <bdi>{memberAvatar}</bdi> : <User className="h-3.5 w-3.5" />}
                </span>
              ) : (
                <User className="h-[19px] w-[19px]" />
              )}
              <span className="hidden lg:inline">{memberToken ? t('account.entry') : t('account.signIn')}</span>
            </Link>
            <button
              type="button"
              onClick={toggleMiniCart}
              aria-expanded={miniCartOpen}
              className="relative inline-flex h-11 items-center gap-2 px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-foreground transition hover:text-primary"
              aria-label={count > 0 ? t('header.cartCount', { count: formatNumber(count, locale) }) : t('header.cart')}
            >
              <span id={CART_ANCHOR_ID} className="relative inline-flex">
                <ShoppingBag className="h-[19px] w-[19px]" />
                {count > 0 ? (
                  <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center bg-primary px-1 text-[9px] font-semibold leading-none text-primary-foreground">
                    <bdi>{count > 99 ? '99+' : formatNumber(count, locale)}</bdi>
                  </span>
                ) : null}
              </span>
              <span className="hidden lg:inline">{t('header.cart')}</span>
            </button>
          </div>
        </div>

        {searchOpen ? (
          <div className="border-t border-border bg-card/95">
            <form onSubmit={submitSearch} className="mx-auto flex w-full max-w-[1440px] items-center gap-3 px-5 py-4 md:px-8" role="search">
              <Search className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              <input
                autoFocus
                type="search"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={t('header.searchPlaceholder')}
                aria-label={t('home.searchAria')}
                className="h-11 min-w-0 flex-1 bg-transparent text-lg text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button type="submit" className="h-10 bg-foreground px-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-background transition hover:bg-primary">
                {t('header.searchAction')}
              </button>
            </form>
            <div className="mx-auto w-full max-w-[1440px] px-5 pb-4 md:px-8">
              <SearchPanel
                inline
                draft={draft}
                suggestions={suggestions}
                history={history}
                onPickTerm={(term) => goSearch(term)}
                onRemoveTerm={removeSearchHistory}
                onClearHistory={clearSearchHistory}
                onViewAll={() => goSearch()}
              />
            </div>
          </div>
        ) : null}

        <nav aria-label={t('nav.label')} className="flex gap-6 overflow-x-auto border-t border-border/70 px-5 md:hidden">
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center text-[10px] font-semibold uppercase tracking-[0.16em]',
                  active ? 'text-primary' : 'text-muted-foreground',
                )}
              >
                {t(item.labelKey)}
              </Link>
            )
          })}
        </nav>

        {navOpen ? (
          <div className="border-t border-border bg-card px-5 py-4 md:hidden">
            <p className="editorial-label">{t('home.categoriesEyebrow')}</p>
            <div className="mt-3 grid grid-cols-2 gap-x-5">
              {categories.map((item) => (
                <Link
                  key={item.id}
                  to={`/shop?cat=${encodeURIComponent(item.id)}`}
                  className="border-b border-border/60 py-2.5 text-sm"
                >
                  {item.name}
                </Link>
              ))}
            </div>
            <Link to="/shop" className="link-arrow mt-4">
              {t('catalog.allCategories')} →
            </Link>
          </div>
        ) : null}
      </header>
      <MiniCart />
    </>
  )
}

/**
 * 搜索下拉面板：输入中显示匹配商品；聚焦且为空时显示本机最近搜索（逐条删 / 清空）。
 * 桌面端绝对定位挂在搜索框下方，移动端传 inline 随展开面板排在表单之后。
 */
function SearchPanel({
  inline,
  draft,
  suggestions,
  history,
  onPickTerm,
  onRemoveTerm,
  onClearHistory,
  onViewAll,
}: {
  inline?: boolean
  draft: string
  suggestions: Product[]
  history: readonly string[]
  onPickTerm: (term: string) => void
  onRemoveTerm: (term: string) => void
  onClearHistory: () => void
  onViewAll: () => void
}) {
  const { t } = useI18n()
  const term = draft.trim()
  const panelClass = cn(
    'border border-border bg-card',
    inline ? 'mt-3' : 'absolute start-0 top-full z-40 mt-1 w-full shadow-[0_30px_80px_-36px_rgba(28,22,16,0.45)]',
  )

  if (term) {
    if (suggestions.length === 0) return null
    return (
      <div className={panelClass}>
        <p className="editorial-label border-b border-border px-4 py-2">{t('header.suggestTitle')}</p>
        <div className="divide-y divide-border">
          {suggestions.map((item) => {
            const image = coverUrl(item.cover)
            return (
              <Link
                key={item.id}
                to={`/p/${item.id}`}
                className="flex items-center gap-3 px-4 py-3 transition hover:text-primary"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden border border-border bg-muted">
                  {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <span className="min-w-0 flex-1 truncate text-sm">{item.title}</span>
                <Money
                  minor={item.baseAmount}
                  currency={item.currency}
                  expert={item.currencyExpert}
                  className="shrink-0 text-sm text-muted-foreground"
                />
              </Link>
            )
          })}
        </div>
        <button type="button" onClick={onViewAll} className="link-arrow block px-4 py-3 text-sm">
          {t('header.viewAllResults')} →
        </button>
      </div>
    )
  }

  if (history.length === 0) return null

  return (
    <div className={panelClass}>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2">
        <p className="editorial-label">{t('header.recentTitle')}</p>
        <button
          type="button"
          onClick={onClearHistory}
          className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition hover:text-primary"
        >
          {t('header.clearHistory')}
        </button>
      </div>
      <div className="divide-y divide-border">
        {history.map((item) => (
          <div key={item} className="flex items-center gap-2 px-4">
            <History className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onPickTerm(item)}
              className="min-w-0 flex-1 truncate py-3 text-start text-sm transition hover:text-primary"
            >
              {item}
            </button>
            <button
              type="button"
              onClick={() => onRemoveTerm(item)}
              aria-label={t('header.removeHistory', { term: item })}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-muted-foreground transition hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Coins,
  Crown,
  Flame,
  Heart,
  Newspaper,
  Search,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  User,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { fetchArticles, fetchBanners } from '@/api/content'
import { fetchProducts, fetchProductFacets, fetchRanking } from '@/api/mall'
import { claimCoupon } from '@/api/member'
import { useToast } from '@/components/toast'
import { errorMessage } from '@/lib/api'
import { useMemberToken } from '@/lib/session'
import { memberDisplayName, memberInitial, useMemberQuery } from '@/lib/member'
import { fetchFlashSales, fetchGroupbuys, type FlashItem } from '@/api/marketing'
import { coverUrl } from '@/lib/cover'
import { SmartImage } from '@/components/smart-image'
import { useI18n } from '@/i18n'
import { formatDateTime } from '@/lib/date'
import { cn } from '@/lib/cn'
import { variantSrcSet } from '@/lib/image-variant'
import { useMarket } from '@/lib/market'
import { Money } from '@/components/money'
import { formatNumber } from '@/lib/money'
import { ProductCard } from '@/components/product-card'
import { useRecentlyViewed } from '@/lib/recently-viewed'
import { usePageTitle } from '@/lib/use-page-title'
import type { Banner, Product } from '@/types/mall'

function safeLink(link: string | undefined): string | null {
  const value = (link ?? '').trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value) && !/\s/.test(value)) return value
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value
  return null
}

/** 猜你喜欢 feeds 每次加载两行（5 列网格）。 */
const FEED_PAGE_SIZE = 10

function SectionHead({
  eyebrow,
  title,
  body,
  href,
  linkLabel,
}: {
  eyebrow: string
  title: string
  body?: string
  href?: string
  linkLabel?: string
}) {
  return (
    <div className="flex flex-col justify-between gap-5 border-b border-border pb-5 md:flex-row md:items-end">
      <div className="max-w-2xl">
        <p className="editorial-label">{eyebrow}</p>
        <h2 className="font-display mt-2 text-3xl tracking-[-0.035em] md:text-5xl">{title}</h2>
        {body ? <p className="mt-3 text-sm leading-6 text-muted-foreground">{body}</p> : null}
      </div>
      {href && linkLabel ? (
        <Link to={href} className="link-arrow shrink-0">
          {linkLabel} →
        </Link>
      ) : null}
    </div>
  )
}

export function HomePage() {
  usePageTitle()
  const { t, locale } = useI18n()
  const market = useMarket()
  const recent = useRecentlyViewed()
  const navigate = useNavigate()
  const memberToken = useMemberToken()
  const memberQuery = useMemberQuery()
  const member = memberToken ? memberQuery.data : undefined
  const memberName = memberDisplayName(member)
  const memberAvatar = memberInitial(member)
  const { toast } = useToast()
  const [claiming, setClaiming] = useState<string | null>(null)
  const [heroIndex, setHeroIndex] = useState(0)
  const [channelCat, setChannelCat] = useState<string | null>(null)
  const [hoverCat, setHoverCat] = useState<string | null>(null)
  const [flashScope, setFlashScope] = useState<'active' | 'upcoming' | 'ended'>('active')

  const productsQuery = useInfiniteQuery({
    queryKey: ['home-feed', market],
    queryFn: ({ pageParam }) => fetchProducts({ page: pageParam, pageSize: FEED_PAGE_SIZE, market }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((count, page) => count + page.list.length, 0)
      if (lastPage.list.length === 0 || loaded >= lastPage.total) return undefined
      return allPages.length + 1
    },
  })
  const feedPages = productsQuery.data?.pages ?? []
  const feedProducts = useMemo(() => {
    const seen = new Set<string>()
    const list: Product[] = []
    feedPages.forEach((page) => {
      page.list.forEach((product) => {
        if (seen.has(product.id)) return
        seen.add(product.id)
        list.push(product)
      })
    })
    return list
  }, [feedPages])
  const feedSentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const node = feedSentinelRef.current
    if (!node) return
    if (!productsQuery.hasNextPage || productsQuery.isFetchingNextPage || productsQuery.isError) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void productsQuery.fetchNextPage()
      },
      { rootMargin: '500px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [productsQuery.hasNextPage, productsQuery.isFetchingNextPage, productsQuery.isError, productsQuery.fetchNextPage])

  const facetsQuery = useQuery({ queryKey: ['home-facets'], queryFn: () => fetchProductFacets() })
  const channelQuery = useQuery({
    queryKey: ['home-channel', market, channelCat],
    queryFn: () => fetchProducts({ page: 1, pageSize: 5, market, categoryId: channelCat ?? undefined }),
  })
  const bannersQuery = useQuery({ queryKey: ['home-banners', market], queryFn: () => fetchBanners(market), retry: 0 })
  const flashQuery = useQuery({
    queryKey: ['home-flash', flashScope, market],
    queryFn: () => fetchFlashSales(flashScope, market),
    retry: 0,
  })
  const groupQuery = useQuery({ queryKey: ['home-groupbuy'], queryFn: () => fetchGroupbuys(), retry: 0 })
  const rankingQuery = useQuery({
    queryKey: ['home-ranking', market],
    queryFn: () => fetchRanking(6, market),
    retry: 0,
  })
  const articlesQuery = useQuery({
    queryKey: ['home-stories', locale],
    queryFn: () => fetchArticles({ lang: locale, page: 1, pageSize: 3 }),
    retry: 0,
  })

  const categories = facetsQuery.data ?? []
  const hoverItem = categories.find((item) => item.id === hoverCat) ?? null
  const banners = (bannersQuery.data ?? []).filter((item) => Boolean(item.image)).slice(0, 3)
  const flash = flashQuery.data?.items ?? []
  const groupbuys = (groupQuery.data?.items ?? []).slice(0, 2)
  const ranked = rankingQuery.data ?? []
  const stories = articlesQuery.data?.list ?? []
  const activeBanner = banners[heroIndex] ?? banners[0]
  const heroCover = activeBanner?.image

  useEffect(() => {
    if (banners.length < 2) return
    const timer = setInterval(() => setHeroIndex((index) => (index + 1) % banners.length), 6000)
    return () => clearInterval(timer)
  }, [banners.length])

  const onClaimCoupon = async (code: string) => {
    if (!memberToken) {
      navigate('/account')
      return
    }
    if (claiming) return
    setClaiming(code)
    try {
      await claimCoupon(code)
      toast(t('home.couponClaimed'))
    } catch (error) {
      toast(errorMessage(error))
    } finally {
      setClaiming(null)
    }
  }

    const ups = [
    { title: t('home.usp.shipping'), body: t('home.usp.shippingBody') },
    { title: t('home.usp.returns'), body: t('home.usp.returnsBody') },
    { title: t('home.usp.checkout'), body: t('home.usp.checkoutBody') },
    { title: t('home.usp.secure'), body: t('home.usp.secureBody') },
  ]

  return (
    <div className="overflow-hidden">
      <section className="border-b border-border bg-background">
        <div className="mx-auto grid w-full max-w-[1440px] gap-3 px-5 py-5 md:px-8 lg:grid-cols-[220px_minmax(0,1fr)_228px]">
          <aside
            className="relative hidden lg:block"
            onMouseLeave={() => setHoverCat(null)}
          >
            <div className="flex h-full flex-col overflow-hidden border border-border bg-card">
              <p className="shrink-0 border-b border-border px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {t('home.categoriesTitle')}
              </p>
              <div className="flex-1 overflow-hidden">
                {categories.slice(0, 12).map((item) => (
                  <Link
                    key={item.id}
                    to={`/shop?cat=${encodeURIComponent(item.id)}`}
                    onMouseEnter={() => setHoverCat(item.id)}
                    className={cn(
                      'group flex items-center justify-between gap-2 px-4 py-[5px] text-[13px] leading-tight transition',
                      hoverCat === item.id ? 'bg-muted text-primary' : 'text-foreground hover:bg-muted hover:text-primary',
                    )}
                  >
                    <span className="truncate">{item.name}</span>
                    <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
                      {formatNumber(item.count, locale)}
                      <ChevronRight className="h-3 w-3 opacity-40 transition group-hover:opacity-100 rtl:-scale-x-100" aria-hidden="true" />
                    </span>
                  </Link>
                ))}
              </div>
              <Link to="/shop" className="flex shrink-0 items-center justify-between border-t border-border px-4 py-1.5 text-[11px] text-muted-foreground transition hover:text-primary">
                {t('catalog.allCategories')} →
              </Link>
            </div>

            {hoverItem && hoverItem.children && hoverItem.children.length > 0 ? (
              <div className="absolute start-full top-0 z-30 hidden w-[520px] border border-border bg-card p-5 shadow-[0_24px_60px_-30px_rgba(28,22,16,0.5)] lg:block">
                <div className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
                  <p className="text-sm font-semibold text-foreground">{hoverItem.name}</p>
                  <Link
                    to={`/shop?cat=${encodeURIComponent(hoverItem.id)}`}
                    onClick={() => setHoverCat(null)}
                    className="link-arrow text-[11px]"
                  >
                    {t('home.viewAll')} →
                  </Link>
                </div>
                <div className="mt-1 grid grid-cols-2 gap-x-8">
                  {hoverItem.children.map((child) => (
                    <Link
                      key={child.id}
                      to={`/shop?cat=${encodeURIComponent(child.id)}`}
                      onClick={() => setHoverCat(null)}
                      className="flex items-center justify-between gap-2 border-b border-border/50 py-2 text-[13px] text-muted-foreground transition hover:text-primary"
                    >
                      <span className="min-w-0 truncate">{child.name}</span>
                      <span className="shrink-0 text-[10px] tabular-nums">{formatNumber(child.count, locale)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>

          <div className="relative min-h-[320px] overflow-hidden border border-border bg-[#d8cdbd] md:min-h-[420px]">
            {heroCover ? (
              <SmartImage
                src={heroCover}
                srcSet={variantSrcSet(heroCover, [640, 960, 1280])}
                sizes="(min-width: 1024px) 60vw, 100vw"
                alt={activeBanner?.title || ''}
                loading="eager"
                imgClassName="object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
            <div className="relative flex h-full flex-col justify-center p-7 text-white md:p-12 lg:p-14">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-white/70">{t('home.heroEyebrow')}</p>
              <h1 className="font-display mt-4 max-w-xl text-[38px] leading-[1.02] tracking-[-0.04em] sm:text-[52px] lg:text-[64px]">
                <span className="block">{t('home.heroTitleLine1')}</span>
                <span className="block">{t('home.heroTitleLine2')}</span>
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-white/75">{t('home.heroBody')}</p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link to="/shop" className="inline-flex h-11 items-center gap-2 bg-white px-6 text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground transition hover:bg-white/90">
                  {t('home.heroCta')}
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </Link>
                <Link to="/deals" className="link-arrow text-white">
                  {t('nav.deals')} →
                </Link>
              </div>
            </div>
            {banners.length > 1 ? (
              <div className="absolute bottom-4 end-5 flex items-center gap-1.5">
                {banners.map((banner, index) => (
                  <button
                    key={banner.id || index}
                    type="button"
                    aria-label={`${t('home.heroEyebrow')} ${index + 1}`}
                    aria-current={index === heroIndex}
                    onClick={() => setHeroIndex(index)}
                    className={cn(
                      'h-1.5 rounded-full transition-all',
                      index === heroIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/70',
                    )}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <aside className="hidden flex-col border border-border bg-card lg:flex">
            <div className="flex items-center gap-3 px-4 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                {memberToken && memberAvatar ? (
                  <bdi className="text-xs font-semibold">{memberAvatar}</bdi>
                ) : (
                  <User className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] text-muted-foreground">
                  {memberToken ? t('home.panelMemberHint') : t('home.panelGuestHint')}
                </p>
                <p className="truncate text-sm font-semibold">
                  {memberToken ? memberName || t('account.entry') : t('account.signIn')}
                </p>
              </div>
            </div>

            {memberToken ? null : (
              <div className="grid grid-cols-2 gap-2 px-4 pb-4">
                <Link
                  to="/account"
                  className="flex h-8 items-center justify-center bg-primary text-[11px] font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  {t('account.tabLogin')}
                </Link>
                <Link
                  to="/account?mode=register"
                  className="flex h-8 items-center justify-center border border-primary text-[11px] font-semibold text-primary transition hover:bg-primary/5"
                >
                  {t('account.tabRegister')}
                </Link>
              </div>
            )}

            <div className="grid grid-cols-5 gap-y-3 border-t border-border px-1 py-4">
              {[
                { to: '/account#orders', icon: ClipboardList, label: t('home.panelOrders') },
                { to: '/account#favorites', icon: Heart, label: t('home.panelFavorites') },
                { to: '/account#wallet', icon: Ticket, label: t('home.panelWallet') },
                { to: '/account#points', icon: Coins, label: t('home.panelPoints') },
                { to: '/account#tier', icon: Crown, label: t('home.panelTier') },
                { to: '/cart', icon: ShoppingBag, label: t('header.cart') },
                { to: '/orders/lookup', icon: Search, label: t('home.panelLookup') },
                { to: '/deals', icon: Flame, label: t('home.panelDeals') },
                { to: '/articles', icon: Newspaper, label: t('home.panelArticles') },
                { to: '/account#privacy', icon: ShieldCheck, label: t('home.panelPrivacy') },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="flex flex-col items-center gap-1 px-0.5 text-foreground transition hover:text-primary"
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    <span className="w-full truncate text-center text-[10px] leading-none">{item.label}</span>
                  </Link>
                )
              })}
            </div>

            {flash[0] ? (
              <Link to="/deals" className="mt-auto border-t border-border px-4 py-3 transition hover:bg-muted/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-primary">{t('home.stripFlash')}</span>
                  <span className="text-[10px] text-muted-foreground">{t('home.panelMore')} →</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="h-10 w-10 shrink-0 overflow-hidden border border-border bg-muted">
                    {coverUrl(flash[0].cover) ? (
                      <img src={coverUrl(flash[0].cover) ?? ''} alt="" className="h-full w-full object-cover" />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] text-foreground">{flash[0].title}</span>
                    <Money
                      minor={flash[0].priceMinor}
                      currency={flash[0].currency}
                      expert={flash[0].currencyExpert}
                      className="text-xs font-semibold text-primary"
                    />
                  </span>
                </div>
              </Link>
            ) : null}
          </aside>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-2 gap-3 px-5 py-4 md:grid-cols-4 md:px-8">
        {[
          { to: '/deals', title: t('home.stripFlash'), body: t('home.stripFlashBody') },
          { to: '/shop', title: t('home.stripCoupon'), body: t('home.stripCouponBody') },
          { to: '/account', title: t('home.stripMember'), body: t('home.stripMemberBody') },
          { to: '/articles', title: t('home.stripService'), body: t('home.stripServiceBody') },
        ].map((item) => (
          <Link key={item.title} to={item.to} className="border border-border bg-card px-4 py-3 transition hover:border-primary/50 hover:text-primary">
            <p className="text-sm font-semibold">{item.title}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{item.body}</p>
          </Link>
        ))}
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-3 px-5 py-4 md:grid-cols-3 md:px-8">
        {[
          { code: 'WELCOME10', title: t('home.couponNew'), body: t('home.couponNewBody') },
          { code: 'BIG100', title: t('home.couponFull'), body: t('home.couponFullBody') },
          { code: 'SAVE5', title: t('home.couponMember'), body: t('home.couponMemberBody') },
        ].map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => void onClaimCoupon(item.code)}
            disabled={claiming === item.code}
            className="flex items-center justify-between gap-3 border border-primary/25 bg-primary/[0.04] px-4 py-3 text-start transition hover:border-primary disabled:opacity-60"
          >
            <span>
              <span className="block text-sm font-semibold text-primary">{item.title}</span>
              <span className="mt-0.5 block text-[11px] text-muted-foreground">{item.body}</span>
            </span>
            <span className="shrink-0 border border-primary px-3 py-1 text-[11px] font-semibold text-primary">
              {claiming === item.code ? t('home.couponClaiming') : t('home.couponAction')}
            </span>
          </button>
        ))}
      </div>

      <div className="mx-auto w-full max-w-[1440px] px-5 md:px-8">
        <FlashFloor items={flash} scope={flashScope} onScopeChange={setFlashScope} />

        {ranked.length > 0 ? (
          <section className="border-b border-border py-12 md:py-16">
            <SectionHead
              eyebrow={t('home.rankEyebrow')}
              title={t('home.rankTitle')}
              body={t('home.rankBody')}
            />
            <div className="mt-7 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {ranked.map((item, index) => (
                <Link
                  key={item.id}
                  to={`/p/${item.id}`}
                  className="group flex items-center gap-3 border border-border bg-card p-3 transition hover:border-primary/50"
                >
                  <span
                    className={cn(
                      'w-7 shrink-0 text-center font-display text-2xl leading-none tabular-nums',
                      index < 3 ? 'text-primary' : 'text-muted-foreground/50',
                    )}
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <div className="h-16 w-16 shrink-0 overflow-hidden border border-border bg-muted">
                    <SmartImage src={coverUrl(item.cover)} sizes="64px" alt="" seed={item.id} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm text-foreground transition group-hover:text-primary">{item.title}</p>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                      <Money
                        minor={item.baseAmount}
                        currency={item.currency}
                        expert={item.currencyExpert}
                        className="text-sm font-semibold text-primary"
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {t('home.rankSold', { count: formatNumber(item.soldQty, locale) })}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="py-14 md:py-20">
          <SectionHead
            eyebrow={t('home.newEyebrow')}
            title={t('home.newTitle')}
            body={t('home.newBody')}
            href="/shop"
            linkLabel={t('home.viewAll')}
          />
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {productsQuery.isLoading
              ? Array.from({ length: FEED_PAGE_SIZE }).map((_, index) => (
                  <FeedSkeleton key={`initial-${index}`} />
                ))
              : feedProducts.map((product) => <ProductCard key={product.id} product={product} />)}
            {productsQuery.isFetchingNextPage
              ? Array.from({ length: FEED_PAGE_SIZE }).map((_, index) => (
                  <FeedSkeleton key={`next-${index}`} />
                ))
              : null}
          </div>

          {!productsQuery.isLoading && feedProducts.length === 0 && !productsQuery.isError ? (
            <div className="mt-8 border border-dashed border-border px-6 py-12 text-center">
              <p className="text-sm font-semibold">{t('home.emptyTitle')}</p>
              <p className="mt-2 text-xs text-muted-foreground">{t('home.emptyBody')}</p>
            </div>
          ) : null}

          <div ref={feedSentinelRef} className="mt-10 flex justify-center">
            {productsQuery.isError ? (
              <div className="flex flex-col items-center gap-3">
                <p className="text-xs text-muted-foreground">{t('home.feedError')}</p>
                <button
                  type="button"
                  onClick={() => (feedProducts.length > 0 ? void productsQuery.fetchNextPage() : void productsQuery.refetch())}
                  className="h-9 border border-primary px-5 text-xs font-semibold text-primary transition hover:bg-primary hover:text-primary-foreground"
                >
                  {t('common.retry')}
                </button>
              </div>
            ) : productsQuery.isFetchingNextPage ? (
              <p className="text-xs text-muted-foreground">{t('common.loading')}</p>
            ) : productsQuery.hasNextPage ? (
              <button
                type="button"
                onClick={() => void productsQuery.fetchNextPage()}
                className="h-10 border border-border px-8 text-xs font-semibold text-foreground transition hover:border-primary hover:text-primary"
              >
                {t('home.feedMore')}
              </button>
            ) : feedProducts.length > 0 ? (
              <p className="text-xs text-muted-foreground">{t('home.feedEnd')}</p>
            ) : null}
          </div>
        </section>

        {banners.length > 0 ? (
          <section className="border-t border-border py-16 md:py-24">
            <SectionHead
              eyebrow={t('home.campaignEyebrow')}
              title={t('home.campaignTitle')}
              href="/shop"
              linkLabel={t('home.shopAll')}
            />
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {banners.map((banner, index) => (
                <CampaignTile key={banner.id || index} banner={banner} featured={index === 0 && banners.length > 2} />
              ))}
            </div>
          </section>
        ) : null}

        {groupbuys.length > 0 ? (
          <section className="border-t border-border py-16 md:py-24">
            <SectionHead
              eyebrow={t('home.dealsEyebrow')}
              title={t('home.dealsTitle')}
              href="/deals"
              linkLabel={t('home.viewAll')}
            />
            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {groupbuys.map((item) => (
                <OfferCard
                  key={item.id}
                  label={t('deals.groupbuy')}
                  title={item.title}
                  priceMinor={item.priceMinor}
                  currency={item.currency}
                  expert={item.currencyExpert}
                  meta={`${item.minMembers} ${t('deals.minMembers')}`}
                  href={item.productId ? `/p/${item.productId}` : '/deals'}
                />
              ))}
            </div>
          </section>
        ) : null}

        {recent.length > 0 ? (
          <section className="border-t border-border py-14 md:py-20">
            <SectionHead eyebrow={t('home.recentEyebrow')} title={t('home.recentTitle')} />
            <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {recent.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        ) : null}

        <section className="border-t border-border py-14 md:py-20">
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 md:flex-row md:items-end">
            <div>
              <p className="editorial-label">{t('home.channelEyebrow')}</p>
              <h2 className="font-display mt-2 text-3xl tracking-[-0.03em] md:text-4xl">{t('home.channelTitle')}</h2>
            </div>
            <div className="flex gap-2 overflow-x-auto">
              <button
                type="button"
                onClick={() => setChannelCat(null)}
                className={cn(
                  'h-9 shrink-0 border px-4 text-xs transition',
                  channelCat === null ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:border-primary/50',
                )}
              >
                {t('home.channelAll')}
              </button>
              {categories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setChannelCat(item.id)}
                  className={cn(
                    'h-9 shrink-0 border px-4 text-xs transition',
                    channelCat === item.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:border-primary/50',
                  )}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {channelQuery.isLoading
              ? Array.from({ length: 5 }).map((_, index) => <div key={index} className="aspect-[3/4] animate-pulse bg-muted" />)
              : (channelQuery.data?.list ?? []).map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </section>

        {stories.length > 0 ? (
          <section className="border-t border-border py-16 md:py-24">
            <SectionHead
              eyebrow={t('home.storiesEyebrow')}
              title={t('home.storiesTitle')}
              href="/articles"
              linkLabel={t('home.viewAll')}
            />
            <div className={stories.length === 1 ? 'mt-8 grid gap-8' : stories.length === 2 ? 'mt-8 grid gap-8 md:grid-cols-2' : 'mt-8 grid gap-8 md:grid-cols-3'}>
              {stories.map((story, index) => (
                <Link key={story.id || story.slug} to={`/articles/${story.slug}`} className="group block border-t border-foreground pt-4">
                  <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    {story.publishedAt ? (
                      <time dateTime={story.publishedAt}>
                        {formatDateTime(story.publishedAt, locale, { dateStyle: 'medium' })}
                      </time>
                    ) : null}
                  </div>
                  <h3 className={stories.length === 1 ? 'font-display mt-4 max-w-3xl text-3xl leading-tight tracking-[-0.03em] transition group-hover:text-primary md:text-5xl' : 'font-display mt-4 text-2xl leading-tight tracking-[-0.02em] transition group-hover:text-primary md:text-3xl'}>
                    {story.title}
                  </h3>
                  {story.summary ? (
                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-muted-foreground">{story.summary}</p>
                  ) : null}
                  <span className="link-arrow mt-5">{t('articles.readMore')} →</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="grid gap-8 border-t border-border py-12 md:grid-cols-2 md:py-16 xl:grid-cols-4">
          {ups.map((item, index) => (
            <div key={item.title}>
              <p className="text-[9px] tabular-nums text-muted-foreground">{String(index + 1).padStart(2, '0')}</p>
              <h3 className="mt-3 text-sm font-semibold">{item.title}</h3>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}

function FeedSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/5] bg-muted" />
      <div className="mt-3 h-3 w-1/2 bg-muted" />
      <div className="mt-2 h-3 w-3/4 bg-muted" />
    </div>
  )
}

function CampaignTile({ banner, featured }: { banner: Banner; featured: boolean }) {
  const href = safeLink(banner.link)
  const body = (
    <div className="relative h-full min-h-[280px] overflow-hidden bg-muted md:min-h-[360px]">
      <SmartImage
        src={banner.image}
        srcSet={variantSrcSet(banner.image, [640, 960, 1280])}
        sizes={featured ? '(min-width: 768px) 66vw, 100vw' : '(min-width: 768px) 33vw, 100vw'}
        alt={banner.title}
        imgClassName="transition duration-700 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-foreground/65 via-foreground/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-background md:p-8">
        <p className="font-display max-w-md text-2xl leading-tight md:text-3xl">{banner.title}</p>
        <ArrowUpRight className="h-5 w-5 shrink-0 rtl:-scale-x-100" aria-hidden="true" />
      </div>
    </div>
  )
  const classes = featured ? 'group block md:row-span-2' : 'group block'
  if (!href) return <div className={classes}>{body}</div>
  if (/^https?:\/\//i.test(href)) {
    return <a href={href} target="_blank" rel="noreferrer" className={classes}>{body}</a>
  }
  return <Link to={href} className={classes}>{body}</Link>
}

function FlashFloor({
  items,
  scope,
  onScopeChange,
}: {
  items: FlashItem[]
  scope: 'active' | 'upcoming' | 'ended'
  onScopeChange: (scope: 'active' | 'upcoming' | 'ended') => void
}) {
  const { t, locale } = useI18n()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const targetAt = items.reduce(
    (min, item) => Math.min(min, new Date(scope === 'upcoming' ? item.startAt : item.endAt).getTime()),
    Number.POSITIVE_INFINITY,
  )
  const diff = Math.max(0, targetAt - now)
  const parts = [Math.floor(diff / 3_600_000), Math.floor((diff % 3_600_000) / 60_000), Math.floor((diff % 60_000) / 1000)]
    .map((value) => String(value).padStart(2, '0'))

  return (
    <section className="border-b border-border bg-card py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-lg font-semibold text-primary">{t('home.flashTitle')}</span>
          <div className="flex items-center gap-1 text-xs">
            {([
              ['active', t('home.flashActive')],
              ['upcoming', t('home.flashUpcoming')],
              ['ended', t('home.flashEnded')],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => onScopeChange(value)}
                className={cn(
                  'border px-2.5 py-1 transition',
                  scope === value ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:border-primary/50',
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {scope !== 'ended' ? (
            <>
              <span className="text-xs text-muted-foreground">{scope === 'upcoming' ? t('home.flashStarts') : t('home.flashEnds')}</span>
              <span className="flex items-center gap-1" aria-label={`${parts.join(':')}`}>
            {parts.map((part, index) => (
              <span key={index} className="rounded bg-foreground px-2 py-1 text-xs font-semibold tabular-nums text-background">
                {part}
              </span>
            ))}
          </span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">{t('home.flashEndedLabel')}</span>
          )}
        </div>
        <Link to="/deals" className="link-arrow text-xs">
          {t('home.flashMore')} →
        </Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
        {items.slice(0, 5).map((item) => {
          const image = coverUrl(item.cover)
          const soldPct = item.quota > 0 ? Math.min(100, Math.round((item.soldQty / item.quota) * 100)) : 0
          return (
            <Link key={item.id} to={item.productId ? `/p/${item.productId}` : '/deals'} className="group border border-border bg-background p-2 transition hover:border-primary/50">
              <div className="aspect-square overflow-hidden bg-muted">
                {image ? <img src={image} alt="" className="h-full w-full object-cover transition group-hover:scale-[1.03]" /> : null}
              </div>
              <p className="mt-2 line-clamp-2 text-xs leading-snug">{item.title}</p>
              <div className="mt-1 flex items-baseline gap-2">
                <Money minor={item.priceMinor} currency={item.currency} expert={item.currencyExpert} className="text-base font-semibold text-primary" />
                <span className="text-[10px] text-muted-foreground">{t('home.flashRemaining', { count: formatNumber(item.remaining, locale) })}</span>
              </div>
              <span className="mt-2 block h-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${soldPct}%` }} />
              </span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

function OfferCard({
  label,
  title,
  priceMinor,
  currency,
  expert,
  meta,
  href,
}: {
  label: string
  title: string
  priceMinor: number
  currency: string
  expert: number
  meta: string
  href: string
}) {
  return (
    <Link to={href} className="group flex flex-col justify-between border border-border p-5 transition hover:border-primary">
      <div>
        <p className="editorial-label text-primary">{label}</p>
        <h3 className="mt-3 line-clamp-2 text-sm font-medium leading-snug">{title}</h3>
      </div>
      <div className="mt-8 flex items-end justify-between gap-3 border-t border-border pt-4">
        <Money minor={priceMinor} currency={currency} expert={expert} className="text-base font-medium tabular-nums" />
        <span className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{meta}</span>
      </div>
    </Link>
  )
}

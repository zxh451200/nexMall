import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Loader2, PackageOpen, Search } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { fetchProductFacets, fetchProducts } from '@/api/mall'
import { ProductCard } from '@/components/product-card'
import { EmptyState, ErrorState, ProductGridSkeleton } from '@/components/states'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { useMarket } from '@/lib/market'
import { formatNumber } from '@/lib/money'
import { queryKeys } from '@/lib/queries'
import { usePageTitle } from '@/lib/use-page-title'

const PAGE_SIZE = 24

export function CatalogPage() {
  usePageTitle()
  const { t, locale } = useI18n()
  const market = useMarket()
  const [params, setParams] = useSearchParams()
  const keyword = (params.get('q') ?? '').trim()
  const category = params.get('cat') ?? ''
  const sort = params.get('sort') ?? ''
  const rawPage = Number(params.get('page') ?? '1')
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1
  const [draft, setDraft] = useState(keyword)
  const gridTopRef = useRef<HTMLDivElement>(null)

  useEffect(() => setDraft(keyword), [keyword])

  const facetsQuery = useQuery({
    queryKey: ['facets', keyword],
    queryFn: () => fetchProductFacets(keyword || undefined),
  })
  const categories = facetsQuery.data ?? []

  const productsQuery = useQuery({
    queryKey: queryKeys.products(page, keyword, market, category, sort),
    queryFn: () =>
      fetchProducts({
        page,
        pageSize: PAGE_SIZE,
        keyword: keyword || undefined,
        market,
        categoryId: category || undefined,
        sort: sort === 'price_asc' || sort === 'price_desc' ? sort : undefined,
      }),
    placeholderData: keepPreviousData,
  })

  const currentCategory = categories.find((item) => item.id === category)
  const data = productsQuery.data
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE))
  const hasItems = Boolean(data && data.list.length > 0)

  const setParam = (key: string, value: string) => {
    const search = new URLSearchParams(params)
    if (value) search.set(key, value)
    else search.delete(key)
    if (key !== 'page') search.delete('page')
    setParams(search)
  }

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setParam('q', draft.trim())
  }

  const goToPage = (next: number) => {
    const search = new URLSearchParams(params)
    if (next <= 1) search.delete('page')
    else search.set('page', String(next))
    setParams(search)
    window.requestAnimationFrame(() => gridTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 pb-20 pt-8 md:px-8 md:pt-12">
      <nav aria-label={t('common.breadcrumb')} className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        <Link to="/" className="transition hover:text-primary">{t('nav.home')}</Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">{currentCategory?.name || t('catalog.title')}</span>
      </nav>

      <div className="mt-6 flex flex-col justify-between gap-6 border-b border-border pb-8 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="editorial-label">{t('catalog.eyebrow')}</p>
          <h1 className="font-display mt-3 text-4xl tracking-[-0.04em] md:text-6xl">
            {currentCategory?.name || (keyword ? `“${keyword}”` : t('catalog.title'))}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{t('catalog.subtitle')}</p>
        </div>
        <form onSubmit={submitSearch} className="flex w-full max-w-md items-center border-b border-foreground/40 md:w-80" role="search">
          <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={t('header.searchPlaceholder')}
            aria-label={t('home.searchAria')}
            className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
          />
          <button type="submit" className="text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground transition hover:text-primary">
            {t('header.searchAction')}
          </button>
        </form>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-32 lg:self-start">
          <details className="group lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between border-b border-border pb-3 text-[11px] font-semibold uppercase tracking-[0.18em]">
              {t('catalog.filters')}
              <span className="text-muted-foreground">+</span>
            </summary>
            <div className="pt-4">
              <CategoryFilter categories={categories} category={category} onPick={(value) => setParam('cat', value)} t={t} locale={locale} />
              <SortFilter sort={sort} onPick={(value) => setParam('sort', value)} t={t} />
            </div>
          </details>

          <div className="hidden lg:block">
            <p className="editorial-label">{t('catalog.category')}</p>
            <CategoryFilter categories={categories} category={category} onPick={(value) => setParam('cat', value)} t={t} locale={locale} />
            <p className="editorial-label mt-10">{t('catalog.filters')}</p>
            <SortFilter sort={sort} onPick={(value) => setParam('sort', value)} t={t} />
            {keyword || category || sort ? (
              <button
                type="button"
                onClick={() => setParams(new URLSearchParams())}
                className="mt-8 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground underline underline-offset-4 transition hover:text-primary"
              >
                {t('home.clearSearch')}
              </button>
            ) : null}
          </div>
        </aside>

        <section ref={gridTopRef} className="scroll-mt-32">
          <div className="flex items-center justify-between border-b border-border pb-3 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <span>{data ? t('catalog.results', { count: formatNumber(data.total, locale) }) : t('home.updating')}</span>
            {productsQuery.isFetching && !productsQuery.isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-label={t('home.updating')} />
            ) : null}
          </div>

          <div className="mt-6">
            {productsQuery.isLoading ? (
              <ProductGridSkeleton />
            ) : productsQuery.isError ? (
              <ErrorState message={errorMessage(productsQuery.error)} onRetry={() => void productsQuery.refetch()} />
            ) : hasItems ? (
              <div
                className={cn(
                  'grid grid-cols-2 gap-x-4 gap-y-9 transition-opacity md:grid-cols-3 md:gap-x-6 md:gap-y-12 xl:grid-cols-4',
                  productsQuery.isFetching ? 'opacity-70' : 'opacity-100',
                )}
              >
                {data?.list.map((product) => <ProductCard key={product.id} product={product} />)}
              </div>
            ) : (
              <EmptyState
                icon={<PackageOpen className="h-6 w-6" aria-hidden="true" />}
                title={page > 1 ? t('home.emptyPageTitle') : keyword ? t('home.emptySearchTitle') : t('home.emptyTitle')}
                description={page > 1 ? t('home.emptyPageBody') : keyword ? t('home.emptySearchBody') : t('home.emptyBody')}
                action={
                  page > 1 || keyword ? (
                    <button
                      type="button"
                      onClick={() => (page > 1 ? goToPage(1) : setParams(new URLSearchParams()))}
                      className="inline-flex h-11 items-center bg-foreground px-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-background transition hover:bg-primary"
                    >
                      {page > 1 ? t('home.firstPage') : t('home.shopAll')}
                    </button>
                  ) : undefined
                }
              />
            )}
          </div>

          {data && data.total > PAGE_SIZE ? (
            <div className="mt-14 flex items-center justify-between border-t border-border pt-6">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => goToPage(page - 1)}
                className="text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground transition disabled:text-border hover:text-primary"
              >
                ← {t('home.prev')}
              </button>
              <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                {t('home.page', { page: formatNumber(page, locale), total: formatNumber(totalPages, locale) })}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => goToPage(page + 1)}
                className="text-[10px] font-semibold uppercase tracking-[0.18em] text-foreground transition disabled:text-border hover:text-primary"
              >
                {t('home.next')} →
              </button>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  )
}

function CategoryFilter({
  categories,
  category,
  onPick,
  t,
  locale,
}: {
  categories: { id: string; name: string; count: number }[]
  category: string
  onPick: (value: string) => void
  t: ReturnType<typeof useI18n>['t']
  locale: ReturnType<typeof useI18n>['locale']
}) {
  return (
    <div className="mt-4 flex flex-col items-stretch">
      <button
        type="button"
        onClick={() => onPick('')}
        className={cn(
          'flex items-center justify-between border-b border-border/60 py-2.5 text-start text-sm transition',
          !category ? 'text-primary' : 'text-foreground hover:text-primary',
        )}
      >
        <span>{t('catalog.allCategories')}</span>
      </button>
      {categories.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onPick(item.id)}
          className={cn(
            'flex items-center justify-between gap-3 border-b border-border/60 py-2.5 text-start text-sm transition',
            category === item.id ? 'text-primary' : 'text-foreground hover:text-primary',
          )}
        >
          <span className="truncate">{item.name}</span>
          <span className="text-[10px] tabular-nums text-muted-foreground">{formatNumber(item.count, locale)}</span>
        </button>
      ))}
    </div>
  )
}

function SortFilter({
  sort,
  onPick,
  t,
}: {
  sort: string
  onPick: (value: string) => void
  t: ReturnType<typeof useI18n>['t']
}) {
  const options = [
    { value: '', label: t('home.sortDefault') },
    { value: 'price_asc', label: t('home.sortPriceAsc') },
    { value: 'price_desc', label: t('home.sortPriceDesc') },
  ]
  return (
    <div className="mt-4 flex flex-col items-stretch">
      {options.map((item) => (
        <button
          key={item.value}
          type="button"
          onClick={() => onPick(item.value)}
          className={cn(
            'border-b border-border/60 py-2.5 text-start text-sm transition',
            sort === item.value ? 'text-primary' : 'text-foreground hover:text-primary',
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

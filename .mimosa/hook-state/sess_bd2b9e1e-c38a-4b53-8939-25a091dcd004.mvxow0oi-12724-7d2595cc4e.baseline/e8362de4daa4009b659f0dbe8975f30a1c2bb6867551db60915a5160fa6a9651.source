import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import { fetchArticles } from '@/api/content'
import { EmptyState, ErrorState } from '@/components/states'
import { useI18n } from '@/i18n'
import { errorMessage, isNotFound } from '@/lib/api'
import { formatDateTime } from '@/lib/date'
import { formatNumber } from '@/lib/money'
import { usePageTitle } from '@/lib/use-page-title'

const PAGE_SIZE = 10

export function ArticlesPage() {
  usePageTitle('articles.pageTitle')
  const { t, locale } = useI18n()
  const [params, setParams] = useSearchParams()

  const rawPage = Number(params.get('page') ?? '1')
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1

  const articlesQuery = useQuery({
    queryKey: ['articles', locale, page],
    queryFn: () => fetchArticles({ lang: locale, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    retry: 0,
  })

  const data = articlesQuery.data
  const items = data?.list ?? []
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE))
  const missing = articlesQuery.isError && isNotFound(articlesQuery.error)

  const goToPage = (next: number) => {
    const search = new URLSearchParams(params)
    if (next <= 1) search.delete('page')
    else search.set('page', String(next))
    setParams(search)
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 md:px-6 md:pt-10">
      <div>
        <p className="eyebrow text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">
          {t('articles.eyebrow')}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight md:text-3xl">
          {t('articles.title')}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">
          {t('articles.subtitle')}
        </p>
      </div>

      <div className="mt-6 md:mt-8">
        {articlesQuery.isLoading ? (
          <div className="grid gap-3 md:grid-cols-2 md:gap-4" aria-busy="true">
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="rounded-2xl border border-border bg-card p-4 md:rounded-3xl md:p-5"
              >
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                <div className="mt-3 h-3 w-full animate-pulse rounded bg-muted" />
                <div className="mt-2 h-3 w-5/6 animate-pulse rounded bg-muted" />
                <div className="mt-4 h-3 w-1/3 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : articlesQuery.isError && !missing ? (
          <ErrorState
            message={errorMessage(articlesQuery.error)}
            onRetry={() => void articlesQuery.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" aria-hidden="true" />}
            title={t('articles.emptyTitle')}
            description={t('articles.emptyBody')}
            action={
              <button
                type="button"
                onClick={() => void articlesQuery.refetch()}
                className="inline-flex h-11 items-center rounded-xl border border-border bg-card px-5 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary"
              >
                {t('common.retry')}
              </button>
            }
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 md:gap-4">
            {items.map((article) => (
              <Link
                key={article.id || article.slug}
                to={`/articles/${encodeURIComponent(article.slug)}`}
                className="group flex flex-col rounded-2xl border border-border bg-card p-4 transition duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card md:rounded-3xl md:p-5"
              >
                <h2 className="line-clamp-2 text-base font-semibold leading-snug text-foreground group-hover:text-primary md:text-lg">
                  {article.title || t('articles.untitled')}
                </h2>
                {article.summary ? (
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-muted-foreground">
                    {article.summary}
                  </p>
                ) : null}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs text-muted-foreground">
                  {article.publishedAt ? (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      <time dateTime={article.publishedAt}>
                        <bdi>
                          {formatDateTime(article.publishedAt, locale, {
                            dateStyle: 'medium',
                            calendar: 'gregory',
                          })}
                        </bdi>
                      </time>
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    {t('articles.readMore')}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {totalPages > 1 && items.length > 0 ? (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1}
            className="inline-flex h-11 items-center gap-1 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            {t('home.prev')}
          </button>
          <span className="text-sm tabular-nums text-muted-foreground">
            {t('home.page', {
              page: formatNumber(page, locale),
              total: formatNumber(totalPages, locale),
            })}
          </span>
          <button
            type="button"
            onClick={() => goToPage(page + 1)}
            disabled={page >= totalPages}
            className="inline-flex h-11 items-center gap-1 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground transition hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t('home.next')}
            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </button>
          {articlesQuery.isFetching && !articlesQuery.isLoading ? (
            <Loader2
              className="h-4 w-4 animate-spin text-muted-foreground"
              aria-label={t('home.updating')}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

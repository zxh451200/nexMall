import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, FileText } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { fetchArticle } from '@/api/content'
import { EmptyState, ErrorState } from '@/components/states'
import { useI18n } from '@/i18n'
import { errorMessage, isNotFound } from '@/lib/api'
import { formatDateTime } from '@/lib/date'
import { sanitizeHtml } from '@/lib/sanitize'
import { usePageTitle } from '@/lib/use-page-title'

export function ArticlePage() {
  const { t, locale } = useI18n()
  const { slug = '' } = useParams<{ slug: string }>()

  const articleQuery = useQuery({
    queryKey: ['article', slug, locale],
    queryFn: () => fetchArticle(slug, locale),
    enabled: Boolean(slug),
    retry: 0,
  })

  const article = articleQuery.data
  const title = article?.title?.trim() || ''
  usePageTitle(title || 'articles.pageTitle', title ? 'text' : 'key')

  const html = useMemo(() => sanitizeHtml(article?.bodyHtml), [article?.bodyHtml])
  const missing =
    !slug ||
    (articleQuery.isError && isNotFound(articleQuery.error)) ||
    (articleQuery.isSuccess && !article)

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 md:px-6 md:pt-10">
      <Link
        to="/articles"
        className="inline-flex h-11 items-center gap-1.5 rounded-full pe-2 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t('articles.backToList')}
      </Link>

      <div className="mt-4">
        {articleQuery.isLoading ? (
          <div className="rounded-3xl border border-border bg-card p-5 md:p-8" aria-busy="true">
            <div className="h-8 w-3/4 animate-pulse rounded bg-muted" />
            <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-muted" />
            <div className="mt-8 space-y-3">
              {[0, 1, 2, 3, 4].map((index) => (
                <div key={index} className="h-4 w-full animate-pulse rounded bg-muted" />
              ))}
            </div>
          </div>
        ) : missing ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" aria-hidden="true" />}
            title={t('articles.missingTitle')}
            description={t('articles.missingBody')}
            action={
              <Link
                to="/articles"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                {t('articles.backToList')}
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            }
          />
        ) : articleQuery.isError ? (
          <ErrorState
            message={errorMessage(articleQuery.error)}
            onRetry={() => void articleQuery.refetch()}
          />
        ) : article ? (
          <article className="rounded-3xl border border-border bg-card p-5 md:p-8">
            <header>
              <p className="eyebrow text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">
                {t('articles.eyebrow')}
              </p>
              <h1 className="mt-2 text-balance text-2xl font-semibold leading-tight tracking-tight md:text-3xl">
                {title || t('articles.untitled')}
              </h1>
              {article.publishedAt ? (
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  <time dateTime={article.publishedAt}>
                    <bdi>
                      {t('articles.publishedAt', {
                        date: formatDateTime(article.publishedAt, locale, {
                          dateStyle: 'medium',
                          calendar: 'gregory',
                        }),
                      })}
                    </bdi>
                  </time>
                </p>
              ) : null}
              {article.summary ? (
                <p className="mt-4 border-s-2 border-primary/30 ps-3 text-sm leading-7 text-muted-foreground">
                  {article.summary}
                </p>
              ) : null}
            </header>

            {html ? (
              <div
                className="rich-text mt-6 border-t border-border pt-6"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            ) : (
              <p className="mt-6 rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
                {t('articles.bodyEmpty')}
              </p>
            )}
          </article>
        ) : null}
      </div>
    </div>
  )
}

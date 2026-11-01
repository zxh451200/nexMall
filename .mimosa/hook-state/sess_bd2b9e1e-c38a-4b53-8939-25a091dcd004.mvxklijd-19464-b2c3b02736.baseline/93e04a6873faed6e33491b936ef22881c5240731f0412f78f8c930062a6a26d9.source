import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, FileWarning, ScrollText } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { fetchLegal } from '@/api/content'
import { EmptyState, ErrorState } from '@/components/states'
import { useI18n, type MessageKey } from '@/i18n'
import { errorMessage, isNotFound } from '@/lib/api'
import { formatDateTime } from '@/lib/date'
import { useMarket } from '@/lib/market'
import { sanitizeHtml } from '@/lib/sanitize'
import { usePageTitle } from '@/lib/use-page-title'
import type { LegalType } from '@/types/mall'

const LEGAL_TYPES: readonly LegalType[] = [
  'privacy',
  'terms',
  'returns',
  'shipping',
  'impressum',
]

const LEGAL_TITLE_KEYS: Record<LegalType, MessageKey> = {
  privacy: 'legal.type.privacy',
  terms: 'legal.type.terms',
  returns: 'legal.type.returns',
  shipping: 'legal.type.shipping',
  impressum: 'legal.type.impressum',
}

function isLegalType(value: string): value is LegalType {
  return LEGAL_TYPES.includes(value as LegalType)
}

export function LegalPage() {
  const { t, locale } = useI18n()
  const { type: rawType = '' } = useParams<{ type: string }>()
  const market = useMarket()

  const type = isLegalType(rawType) ? rawType : null
  const titleKey: MessageKey = type ? LEGAL_TITLE_KEYS[type] : 'legal.pageTitle'
  usePageTitle(titleKey)

  const legalQuery = useQuery({
    queryKey: ['legal', type, market, locale],
    queryFn: () => fetchLegal(type ?? 'privacy', market, locale),
    enabled: Boolean(type),
    retry: 0,
  })

  const legalDoc = legalQuery.data
  const html = useMemo(() => sanitizeHtml(legalDoc?.html), [legalDoc?.html])
  const unconfigured =
    !type ||
    (legalQuery.isError && isNotFound(legalQuery.error)) ||
    (legalQuery.isSuccess && !html.trim())

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 md:px-6 md:pt-10">
      <Link
        to="/"
        className="inline-flex h-11 items-center gap-1.5 rounded-full pe-2 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        {t('legal.backHome')}
      </Link>

      <div className="mt-4">
        <p className="eyebrow text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">
          {t('legal.eyebrow')}
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight md:text-3xl">
          {t(titleKey)}
        </h1>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{t('legal.subtitle')}</p>
      </div>

      <div className="mt-6">
        {legalQuery.isLoading ? (
          <div className="rounded-3xl border border-border bg-card p-5 md:p-8" aria-busy="true">
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
            <div className="mt-6 space-y-3">
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <div key={index} className="h-4 w-full animate-pulse rounded bg-muted" />
              ))}
            </div>
          </div>
        ) : unconfigured ? (
          <EmptyState
            icon={<FileWarning className="h-6 w-6" aria-hidden="true" />}
            title={t('legal.notConfiguredTitle')}
            description={t('legal.notConfiguredBody')}
            action={
              <Link
                to="/"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                {t('legal.backHome')}
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            }
          />
        ) : legalQuery.isError ? (
          <ErrorState
            message={errorMessage(legalQuery.error)}
            onRetry={() => void legalQuery.refetch()}
          />
        ) : legalDoc ? (
          <article className="rounded-3xl border border-border bg-card p-5 md:p-8">
            <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border pb-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 font-medium text-foreground">
                <ScrollText className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                <bdi>{t('legal.marketLabel', { market: legalDoc.market || market })}</bdi>
              </span>
              {legalDoc.version ? (
                <span>
                  <bdi>{t('legal.version', { version: legalDoc.version })}</bdi>
                </span>
              ) : null}
              {legalDoc.effectiveAt ? (
                <span>
                  <time dateTime={legalDoc.effectiveAt}>
                    <bdi>
                      {t('legal.effectiveAt', {
                        date: formatDateTime(legalDoc.effectiveAt, locale, {
                          dateStyle: 'medium',
                          calendar: 'gregory',
                        }),
                      })}
                    </bdi>
                  </time>
                </span>
              ) : null}
            </header>

            <div className="rich-text mt-5" dangerouslySetInnerHTML={{ __html: html }} />
          </article>
        ) : null}
      </div>
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Loader2, MessageSquare, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import { fetchProductReviews, submitProductReview } from '@/api/mall'
import { useToast } from '@/components/toast'
import { useI18n, type MessageKey } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { formatDateTime } from '@/lib/date'
import { formatNumber } from '@/lib/money'
import { useMemberToken } from '@/lib/session'

const RATING_VALUES = [1, 2, 3, 4, 5] as const
const MAX_CONTENT = 1000

function Stars({ value, label }: { value: number; label: string }) {
  const rounded = Math.round(value)
  return (
    <span role="img" aria-label={label} className="inline-flex items-center gap-0.5">
      {RATING_VALUES.map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn(
            'h-4 w-4',
            n <= rounded ? 'fill-current text-primary' : 'text-muted-foreground/30',
          )}
        />
      ))}
    </span>
  )
}

/**
 * 商品详情页的评价区：汇总 + 最新 20 条 + 发表入口。
 * 只有登录会员能看到表单；是否真的买过由后端校验，前端不重复实现购买判断。
 */
export function ReviewsCard({ productId }: { productId: string }) {
  const { t, locale } = useI18n()
  const token = useMemberToken()
  const { toast } = useToast()
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(0)
  const [content, setContent] = useState('')
  const [ratingError, setRatingError] = useState<MessageKey | null>(null)

  const reviewsQuery = useQuery({
    queryKey: ['reviews', productId],
    queryFn: () => fetchProductReviews(productId),
    enabled: Boolean(productId),
    staleTime: 30_000,
  })

  const submitMutation = useMutation({
    mutationFn: () => submitProductReview(productId, { rating, content: content.trim() }),
    onSuccess: () => {
      setRating(0)
      setContent('')
      setRatingError(null)
      toast(t('reviews.success'))
      void queryClient.invalidateQueries({ queryKey: ['reviews', productId] })
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitMutation.isPending) return
    if (rating < 1 || rating > 5) {
      setRatingError('reviews.errorRating')
      return
    }
    setRatingError(null)
    submitMutation.mutate()
  }

  const data = reviewsQuery.data
  const averageText = data
    ? new Intl.NumberFormat(locale, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      }).format(data.average)
    : ''

  return (
    <section className="mt-10 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
            {t('reviews.title')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('reviews.subtitle')}</p>
        </div>
        {data && data.count > 0 ? (
          <div className="flex items-center gap-2 rounded-2xl bg-primary/5 px-3 py-2">
            <Stars value={data.average} label={t('reviews.average', { rating: averageText })} />
            <span className="text-sm font-semibold text-primary">
              <bdi>{t('reviews.average', { rating: averageText })}</bdi>
            </span>
            <span className="text-xs text-muted-foreground">
              <bdi>{formatNumber(data.count, locale)}</bdi> {t('reviews.countLabel')}
            </span>
          </div>
        ) : null}
      </div>

      {data && data.count > 0 ? (
        <div className="mt-4 space-y-1.5" aria-label={t('reviews.title')}>
          {[5, 4, 3, 2, 1].map((n) => {
            const value = data.distribution[n - 1] ?? 0
            const pct = data.count > 0 ? Math.round((value / data.count) * 100) : 0
            return (
              <div key={n} className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="w-8 shrink-0 tabular-nums">{n}★</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </span>
                <span className="w-8 shrink-0 text-end tabular-nums">{formatNumber(value, locale)}</span>
              </div>
            )
          })}
        </div>
      ) : null}

      {reviewsQuery.isPending ? (
        <div className="mt-5 space-y-3">
          <div className="h-20 animate-pulse rounded-2xl bg-muted" />
          <div className="h-20 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : reviewsQuery.isError ? (
        <div className="mt-5 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="flex items-start gap-1.5 text-sm font-medium text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t('reviews.loadError')}
          </p>
          <p className="mt-1 break-words text-xs text-muted-foreground">
            {errorMessage(reviewsQuery.error)}
          </p>
          <button
            type="button"
            onClick={() => void reviewsQuery.refetch()}
            className="mt-3 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
          >
            {t('common.retry')}
          </button>
        </div>
      ) : data && data.items.length > 0 ? (
        <ul className="mt-5 space-y-4">
          {data.items.map((review) => (
            <li key={review.id} className="rounded-2xl border border-border bg-background/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    <bdi>{(review.authorName || '?').slice(0, 1)}</bdi>
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      <bdi>{review.authorName}</bdi>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {t('reviews.verified')} ·{' '}
                      {formatDateTime(review.createdAt, locale, { dateStyle: 'medium' })}
                    </p>
                  </div>
                </div>
                <Stars
                  value={review.rating}
                  label={t('reviews.average', { rating: review.rating })}
                />
              </div>
              {review.content ? (
                <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-foreground">
                  <bdi>{review.content}</bdi>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-5 rounded-2xl border border-dashed border-border bg-background/60 p-5 text-center">
          <p className="text-sm font-medium">{t('reviews.empty')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('reviews.emptyBody')}</p>
        </div>
      )}

      <div className="mt-6 border-t border-border pt-5">
        <h3 className="text-sm font-semibold text-foreground">{t('reviews.writeTitle')}</h3>
        {token ? (
          <form onSubmit={handleSubmit} className="mt-3">
            <fieldset>
              <legend className="text-xs text-muted-foreground">{t('reviews.ratingLabel')}</legend>
              <div role="radiogroup" aria-label={t('reviews.ratingLabel')} className="mt-2 flex flex-wrap gap-1.5">
                {RATING_VALUES.map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={t('reviews.star', { count: n })}
                    onClick={() => {
                      setRating(n)
                      setRatingError(null)
                    }}
                    className={cn(
                      'flex h-11 w-11 items-center justify-center rounded-xl border transition',
                      rating >= n
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:border-primary/50',
                    )}
                  >
                    <Star aria-hidden="true" className={cn('h-5 w-5', rating >= n && 'fill-current')} />
                  </button>
                ))}
              </div>
            </fieldset>
            {ratingError ? (
              <p className="mt-2 text-xs text-destructive" role="alert">
                {t(ratingError)}
              </p>
            ) : null}

            <label className="mt-4 block text-sm">
              <span className="text-xs text-muted-foreground">{t('reviews.contentLabel')}</span>
              <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={MAX_CONTENT}
                rows={4}
                placeholder={t('reviews.contentPlaceholder')}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-3 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </label>

            {submitMutation.isError ? (
              <p className="mt-2 text-xs text-destructive" role="alert">
                {errorMessage(submitMutation.error)}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitMutation.isPending}
              className="mt-3 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60"
            >
              {submitMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Star className="h-4 w-4" aria-hidden="true" />
              )}
              {t(submitMutation.isPending ? 'reviews.submitting' : 'reviews.submit')}
            </button>
          </form>
        ) : (
          <Link
            to="/account"
            className="mt-3 inline-flex h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:border-primary/50"
          >
            {t('reviews.signIn')}
          </Link>
        )}
      </div>
    </section>
  )
}

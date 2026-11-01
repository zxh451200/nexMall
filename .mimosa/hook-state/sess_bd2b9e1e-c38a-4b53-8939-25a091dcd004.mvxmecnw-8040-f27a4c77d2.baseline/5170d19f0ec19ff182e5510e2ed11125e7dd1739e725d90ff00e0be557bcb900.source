import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ChevronDown,
  Coins,
  Copy,
  Gift,
  Loader2,
} from 'lucide-react'

import { redeemPoints } from '@/api/member'
import { useToast } from '@/components/toast'
import { t as translate, useI18n, type MessageKey } from '@/i18n'
import { ApiError, errorMessage } from '@/lib/api'
import { formatDateTime } from '@/lib/date'
import { cn } from '@/lib/cn'
import { memberKeys, usePointsQuery } from '@/lib/member'
import { formatNumber } from '@/lib/money'
import { useMemberToken } from '@/lib/session'
import type { PointsEntry, PointsRedeemResult } from '@/types/mall'

const MIN_POINTS = 1
const MAX_POINTS = 100000

const REASON_KEYS: Record<string, MessageKey> = {
  order_earn: 'points.reason.orderEarn',
  redeem: 'points.reason.redeem',
}

/** 积分不足时后端返回 409（points.insufficient），其余错误沿用通用文案。 */
function redeemErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const message = error.message?.trim().toLowerCase() ?? ''
    if (
      error.status === 409 ||
      error.code === 409 ||
      message.includes('points.insufficient')
    ) {
      return translate('points.insufficient')
    }
  }
  return errorMessage(error)
}

/** 剪贴板不可用（http、旧浏览器）时退回临时 textarea + execCommand。 */
async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 继续尝试兼容方案
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(area)
    return copied
  } catch {
    return false
  }
}

function deltaClass(delta: number): string {
  if (delta > 0) return 'text-primary'
  if (delta < 0) return 'text-destructive'
  return 'text-muted-foreground'
}

export function PointsCard() {
  const { t, locale } = useI18n()
  const token = useMemberToken()
  const pointsQuery = usePointsQuery()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [amount, setAmount] = useState('')
  const [formError, setFormError] = useState<MessageKey | null>(null)
  const [redeemed, setRedeemed] = useState<PointsRedeemResult | null>(null)
  const [recentOpen, setRecentOpen] = useState(false)

  const redeemMutation = useMutation({
    mutationFn: (points: number) => redeemPoints(points),
    onSuccess: (data) => {
      setRedeemed(data)
      setAmount('')
      void queryClient.invalidateQueries({ queryKey: memberKeys.points(token) })
    },
  })

  const points = pointsQuery.data
  const recent: PointsEntry[] = points?.recent ?? []

  const reasonLabel = (reason: string): string => {
    const key = REASON_KEYS[reason.trim().toLowerCase()]
    if (key) return t(key)
    return reason.trim() || '—'
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (redeemMutation.isPending) return
    const value = Number(amount)
    if (
      !amount.trim() ||
      !Number.isInteger(value) ||
      value < MIN_POINTS ||
      value > MAX_POINTS
    ) {
      setFormError('points.invalidAmount')
      return
    }
    setFormError(null)
    redeemMutation.mutate(value)
  }

  const handleCopy = async (code: string) => {
    if (!code) return
    const copied = await copyText(code)
    toast(t(copied ? 'points.codeCopied' : 'points.copyFailed'))
  }

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Coins className="h-4 w-4 text-primary" aria-hidden="true" />
            {t('points.title')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('points.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => setRecentOpen((open) => !open)}
          aria-expanded={recentOpen}
          aria-controls="points-recent"
          className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:border-primary/50"
        >
          {t('points.recent')}
          <ChevronDown
            className={cn('h-4 w-4 transition-transform', recentOpen && 'rotate-180')}
            aria-hidden="true"
          />
        </button>
      </div>

      {pointsQuery.isPending ? (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 h-20 animate-pulse rounded-2xl bg-muted sm:col-span-1" />
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
            <div className="h-20 animate-pulse rounded-2xl bg-muted" />
          </div>
          <div className="h-28 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : pointsQuery.isError || !points ? (
        <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="flex items-start gap-1.5 text-sm font-medium text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t('points.loadError')}
          </p>
          <p className="mt-1 break-words text-xs text-muted-foreground">
            {pointsQuery.isError ? errorMessage(pointsQuery.error) : ''}
          </p>
          <button
            type="button"
            onClick={() => void pointsQuery.refetch()}
            className="mt-3 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
          >
            {t('common.retry')}
          </button>
        </div>
      ) : (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="col-span-2 rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:col-span-1">
              <dt className="text-xs text-muted-foreground">{t('points.balance')}</dt>
              <dd className="mt-1 text-2xl font-semibold text-primary">
                <bdi>{formatNumber(points.balance, locale)}</bdi>
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-background/70 p-4">
              <dt className="text-xs text-muted-foreground">{t('points.earned')}</dt>
              <dd className="mt-1 text-lg font-semibold">
                <bdi>{formatNumber(points.earnedTotal, locale)}</bdi>
              </dd>
            </div>
            <div className="rounded-2xl border border-border bg-background/70 p-4">
              <dt className="text-xs text-muted-foreground">{t('points.used')}</dt>
              <dd className="mt-1 text-lg font-semibold">
                <bdi>{formatNumber(points.usedTotal, locale)}</bdi>
              </dd>
            </div>
          </dl>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-4 rounded-2xl border border-border bg-background/70 p-4"
          >
            <label
              htmlFor="points-redeem-amount"
              className="flex items-center gap-1.5 text-sm font-medium"
            >
              <Gift className="h-4 w-4 text-primary" aria-hidden="true" />
              {t('points.redeemTitle')}
            </label>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {t('points.redeemHint')}
            </p>
            <div className="mt-2 flex gap-2">
              <input
                id="points-redeem-amount"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value.replace(/[^\d]/g, '').slice(0, 6))
                  if (formError) setFormError(null)
                  if (redeemMutation.isError) redeemMutation.reset()
                }}
                placeholder={t('points.redeemLabel')}
                maxLength={6}
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? 'points-redeem-error' : undefined}
                className={cn(
                  'h-11 min-w-0 flex-1 rounded-xl border bg-card px-3 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2',
                  formError
                    ? 'border-destructive focus:border-destructive focus:ring-destructive/20'
                    : 'border-border focus:border-primary focus:ring-primary/20',
                )}
              />
              <button
                type="submit"
                disabled={redeemMutation.isPending}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {redeemMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                {redeemMutation.isPending
                  ? t('points.redeeming')
                  : t('points.redeemAction')}
              </button>
            </div>

            {formError ? (
              <p
                id="points-redeem-error"
                className="mt-2 flex items-start gap-1.5 text-xs text-destructive"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t(formError)}
              </p>
            ) : null}

            {redeemMutation.isError ? (
              <p
                className="mt-2 flex items-start gap-1.5 text-xs text-destructive"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {redeemErrorMessage(redeemMutation.error)}
              </p>
            ) : null}
          </form>

          {redeemed ? (
            <div
              className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 p-4"
              role="status"
            >
              <p className="text-xs font-semibold text-primary">
                {t('points.redeemSuccess')}
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                {t('points.codeLabel')}
              </p>
              <div className="mt-1.5 flex gap-2">
                <code className="min-w-0 flex-1 truncate rounded-xl border border-border bg-card px-3 py-2.5 font-mono text-sm font-semibold tracking-wider text-foreground">
                  <bdi>{redeemed.code || '—'}</bdi>
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopy(redeemed.code)}
                  disabled={!redeemed.code}
                  className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  {t('points.copyCode')}
                </button>
              </div>
              <p className="mt-2 text-sm font-medium text-primary">
                {t('points.useAtCheckout')}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('points.newBalance', {
                  balance: formatNumber(redeemed.balance, locale),
                })}
              </p>
            </div>
          ) : null}

          {recentOpen ? (
            <div
              id="points-recent"
              className="mt-4 rounded-2xl border border-border bg-background/70 p-4"
            >
              {recent.length === 0 ? (
                <div className="py-4 text-center">
                  <p className="text-sm font-medium">{t('points.recentEmpty')}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t('points.recentEmptyBody')}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {recent.map((entry, index) => (
                    <li
                      key={`${entry.createdAt}-${index}`}
                      className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{reasonLabel(entry.reason)}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {entry.createdAt ? (
                            <time dateTime={entry.createdAt}>
                              <bdi>{formatDateTime(entry.createdAt, locale)}</bdi>
                            </time>
                          ) : (
                            '—'
                          )}
                        </p>
                      </div>
                      <div className="shrink-0 text-end">
                        <p
                          className={cn(
                            'text-sm font-semibold tabular-nums',
                            deltaClass(entry.delta),
                          )}
                        >
                          <bdi>
                            {entry.delta > 0 ? '+' : ''}
                            {formatNumber(entry.delta, locale)}
                          </bdi>
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {t('points.balanceAfter', {
                            balance: formatNumber(entry.balanceAfter, locale),
                          })}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </>
      )}
    </section>
  )
}

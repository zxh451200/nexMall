import { useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, Loader2, TicketPercent } from 'lucide-react'

import { claimCoupon } from '@/api/member'
import { useToast } from '@/components/toast'
import { useI18n, type Locale, type MessageKey } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { MARKET_CURRENCY } from '@/lib/countries'
import { formatDateTime } from '@/lib/date'
import { useMarket } from '@/lib/market'
import { memberKeys, useWalletQuery } from '@/lib/member'
import { formatMoney, formatNumber } from '@/lib/money'
import { useMemberToken } from '@/lib/session'
import type { WalletCoupon, WalletCouponState } from '@/types/mall'

/** 券面额按当前市场币种的两位小数展示（与等级 / 积分的展示口径一致）。 */
const DEFAULT_EXPERT = 2

const STATE_KEYS: Record<WalletCouponState, MessageKey> = {
  available: 'wallet.state.available',
  used: 'wallet.state.used',
  expired: 'wallet.state.expired',
  disabled: 'wallet.state.disabled',
  not_started: 'wallet.state.notStarted',
}

function stateClass(state: WalletCouponState): string {
  return state === 'available'
    ? 'bg-primary/10 text-primary'
    : 'bg-muted text-muted-foreground'
}

function percentLabel(value: number, locale: Locale): string {
  const bp = Number.isFinite(value) && value > 0 ? value : 0
  try {
    return new Intl.NumberFormat(locale, {
      style: 'percent',
      maximumFractionDigits: 1,
    }).format(bp / 10000)
  } catch {
    return `${(bp / 100).toFixed(1)}%`
  }
}

function normalizeCode(value: string): string {
  return value.trim().replace(/\s+/g, '').toUpperCase()
}

function couponValue(coupon: WalletCoupon, currency: string, locale: Locale): string {
  if (coupon.type === 'percent') {
    return percentLabel(coupon.value, locale)
  }
  return formatMoney(coupon.value, currency, DEFAULT_EXPERT, locale)
}

/**
 * 账户页的卡包：领取公开券码并列出已领取的券。
 * 券的可用状态以后端为准（有效期 / 停用 / 已用完），前端只负责展示，避免两边算法漂移。
 */
export function WalletCard() {
  const { t, locale } = useI18n()
  const market = useMarket()
  const currency = MARKET_CURRENCY[market]
  const token = useMemberToken()
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const [code, setCode] = useState('')
  const [formError, setFormError] = useState<MessageKey | null>(null)
  const [claimError, setClaimError] = useState('')

  const walletQuery = useWalletQuery()

  const claimMutation = useMutation({
    mutationFn: (value: string) => claimCoupon(value),
    onSuccess: () => {
      setCode('')
      setClaimError('')
      toast(t('wallet.claimSuccess'))
      void queryClient.invalidateQueries({ queryKey: memberKeys.wallet(token) })
    },
    onError: (error) => setClaimError(errorMessage(error)),
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (claimMutation.isPending) return
    const normalized = normalizeCode(code)
    if (!normalized) {
      setFormError('wallet.claimError')
      return
    }
    setFormError(null)
    setClaimError('')
    claimMutation.mutate(normalized)
  }

  const wallet = walletQuery.data ?? []

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <TicketPercent className="h-4 w-4 text-primary" aria-hidden="true" />
            {t('wallet.title')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('wallet.subtitle')}</p>
        </div>
        {wallet.length > 0 ? (
          <span className="inline-flex shrink-0 items-center rounded-full bg-muted px-3 py-1 text-[11px] font-semibold text-muted-foreground">
            <bdi>{formatNumber(wallet.length, locale)}</bdi>
          </span>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="min-w-0 flex-1 text-sm">
          <span className="text-xs text-muted-foreground">{t('wallet.claimLabel')}</span>
          <input
            value={code}
            onChange={(event) => {
              setCode(event.target.value)
              setFormError(null)
            }}
            placeholder={t('wallet.claimPlaceholder')}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            className="mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-base uppercase tracking-wide text-foreground placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </label>
        <button
          type="submit"
          disabled={claimMutation.isPending}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90 disabled:opacity-60"
        >
          {claimMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <TicketPercent className="h-4 w-4" aria-hidden="true" />
          )}
          {t(claimMutation.isPending ? 'wallet.claiming' : 'wallet.claimAction')}
        </button>
      </form>

      {formError ? (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {t(formError)}
        </p>
      ) : null}
      {claimError ? (
        <p className="mt-2 text-xs text-destructive" role="alert">
          {claimError}
        </p>
      ) : null}

      {walletQuery.isPending ? (
        <div className="mt-4 space-y-3">
          <div className="h-24 animate-pulse rounded-2xl bg-muted" />
          <div className="h-24 animate-pulse rounded-2xl bg-muted" />
        </div>
      ) : walletQuery.isError ? (
        <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="flex items-start gap-1.5 text-sm font-medium text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {t('wallet.loadError')}
          </p>
          <p className="mt-1 break-words text-xs text-muted-foreground">
            {errorMessage(walletQuery.error)}
          </p>
          <button
            type="button"
            onClick={() => void walletQuery.refetch()}
            className="mt-3 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
          >
            {t('common.retry')}
          </button>
        </div>
      ) : wallet.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-border bg-background/60 p-5 text-center">
          <p className="text-sm font-medium">{t('wallet.empty')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('wallet.emptyBody')}</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {wallet.map((coupon) => (
            <li
              key={coupon.couponId || coupon.code}
              className="rounded-2xl border border-border bg-background/70 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-base font-semibold">
                    <bdi>{coupon.name || coupon.code}</bdi>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    <bdi>{coupon.code}</bdi>
                  </p>
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[11px] font-semibold',
                    stateClass(coupon.state),
                  )}
                >
                  {t(STATE_KEYS[coupon.state])}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                <span className="font-semibold text-primary">
                  <bdi>{couponValue(coupon, currency, locale)}</bdi>
                </span>
                {coupon.state === 'available' ? (
                  <span className="text-xs text-muted-foreground">
                    {t('wallet.availableCount', {
                      count: formatNumber(coupon.availableQty, locale),
                    })}
                  </span>
                ) : null}
                {coupon.minSubtotalMinor > 0 ? (
                  <span className="text-xs text-muted-foreground">
                    {t('wallet.minSpend', {
                      amount: formatMoney(coupon.minSubtotalMinor, currency, DEFAULT_EXPERT, locale),
                    })}
                  </span>
                ) : null}
                <span className="text-xs text-muted-foreground">
                  {coupon.endsAt
                    ? t('wallet.expires', {
                        date: formatDateTime(coupon.endsAt, locale, { dateStyle: 'medium' }),
                      })
                    : t('wallet.noExpiry')}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

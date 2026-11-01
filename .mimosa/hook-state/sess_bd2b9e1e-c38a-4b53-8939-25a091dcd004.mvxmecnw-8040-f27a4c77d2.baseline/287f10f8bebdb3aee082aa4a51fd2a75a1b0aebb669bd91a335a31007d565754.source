import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import { useI18n, type MessageKey } from '@/i18n'
import { api, errorMessage, isNotFound, isRateLimited } from '@/lib/api'
import { formatMoney } from '@/lib/money'

interface LookupItem {
  title: string
  qty: number
  totalMinor: number
}

interface LookupOrder {
  orderNo: string
  status: string
  totalMinor: number
  items: LookupItem[]
}

interface LookupGroup {
  groupNo: string
  status: string
  payStatus: string
  totalMinor: number
  currency: string
  currencyExpert: number
  createdAt: string
  orders: LookupOrder[]
}

interface Shipment {
  carrier: string
  trackingNo: string
  status: string
  shippedAt?: string | null
  deliveredAt?: string | null
}

const STATUS_KEYS: Record<string, MessageKey> = {
  pending: 'status.pending',
  paid: 'status.paid',
  shipped: 'status.shipped',
  completed: 'status.completed',
  cancelled: 'status.cancelled',
  refunded: 'status.refunded',
  closed: 'status.closed',
  created: 'lookup.shipmentStatus.created',
  in_transit: 'lookup.shipmentStatus.inTransit',
  delivered: 'lookup.shipmentStatus.delivered',
}

type LookupError = 'notFound' | 'rateLimited' | 'failed' | null

const STEPS: Array<{ value: string; key: MessageKey }> = [
  { value: 'created', key: 'lookup.shipmentStatus.created' },
  { value: 'in_transit', key: 'lookup.shipmentStatus.inTransit' },
  { value: 'delivered', key: 'lookup.shipmentStatus.delivered' },
]

export function OrderLookupPage() {
  const { t, locale } = useI18n()
  const [params] = useSearchParams()
  const [groupNo, setGroupNo] = useState(params.get('groupNo') ?? '')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [fieldError, setFieldError] = useState<{ groupNo?: string; email?: string }>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<LookupError>(null)
  const [result, setResult] = useState<LookupGroup | null>(null)
  const [shipments, setShipments] = useState<Record<string, Shipment[] | 'failed'>>({})
  const [errorText, setErrorText] = useState('')

  const dateTime = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }),
    [locale],
  )

  const label = (status: string) => {
    const key = STATUS_KEYS[status]
    return key ? t(key) : status
  }

  useEffect(() => {
    if (!result && params.get('groupNo')) {
      setGroupNo(params.get('groupNo') ?? '')
      setEmail(params.get('email') ?? '')
    }
  }, [params, result])

  const submit = async () => {
    const next: { groupNo?: string; email?: string } = {}
    if (!groupNo.trim()) next.groupNo = t('lookup.errGroupNo')
    if (!email.trim()) next.email = t('lookup.errEmailRequired')
    else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) next.email = t('lookup.errEmailInvalid')
    setFieldError(next)
    if (Object.keys(next).length > 0) return

    setLoading(true)
    setError(null)
    setErrorText('')
    setResult(null)
    setShipments({})
    try {
      const group = await api.get<LookupGroup>('/mall/orders/lookup', {
        groupNo: groupNo.trim(),
        email: email.trim(),
      })
      setResult(group)
      const entries = await Promise.all(
        group.orders.map(async (order) => {
          try {
            const list = await api.get<Shipment[]>('/mall/shipments/lookup', {
              orderNo: order.orderNo,
              email: email.trim(),
            })
            return [order.orderNo, list] as const
          } catch {
            return [order.orderNo, 'failed'] as const
          }
        }),
      )
      setShipments(Object.fromEntries(entries))
    } catch (err) {
      if (isNotFound(err)) setError('notFound')
      else if (isRateLimited(err)) setError('rateLimited')
      else {
        setError('failed')
        setErrorText(errorMessage(err))
      }
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setResult(null)
    setShipments({})
    setError(null)
    setFieldError({})
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 md:px-6 md:py-12">
      <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">{t('lookup.eyebrow')}</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{t('lookup.title')}</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('lookup.hint')}</p>

      <form
        className="mt-6 grid gap-4 rounded-2xl border border-border bg-card p-4 md:p-6"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t('lookup.groupNo')}</span>
          <input
            className="min-h-11 rounded-xl border border-border bg-background px-3 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
            value={groupNo}
            onChange={(e) => setGroupNo(e.target.value)}
            placeholder={t('lookup.groupNoPlaceholder')}
            autoComplete="off"
            aria-invalid={Boolean(fieldError.groupNo)}
          />
          {fieldError.groupNo ? (
            <span className="text-xs text-destructive">{fieldError.groupNo}</span>
          ) : null}
        </label>

        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{t('lookup.email')}</span>
          <input
            className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('lookup.emailPlaceholder')}
            inputMode="email"
            autoComplete="email"
            aria-invalid={Boolean(fieldError.email)}
          />
          {fieldError.email ? (
            <span className="text-xs text-destructive">{fieldError.email}</span>
          ) : null}
        </label>

        <p className="text-xs leading-5 text-muted-foreground">{t('lookup.rateHint')}</p>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition disabled:opacity-60"
        >
          {loading ? t('lookup.submitting') : t('lookup.submit')}
        </button>
      </form>

      {error ? (
        <div className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">
            {error === 'notFound'
              ? t('lookup.notFound')
              : error === 'rateLimited'
                ? t('lookup.tooMany')
                : t('lookup.failed')}
          </p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            {error === 'notFound'
              ? t('lookup.notFoundHint')
              : error === 'rateLimited'
                ? t('lookup.tooManyHint')
                : errorText}
          </p>
          <button
            type="button"
            onClick={() => void submit()}
            className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium"
          >
            {t('lookup.submit')}
          </button>
        </div>
      ) : null}

      {!result && !error ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border p-6 text-center">
          <p className="text-sm font-medium">{t('lookup.emptyTitle')}</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
            {t('lookup.emptyBody')}
          </p>
        </div>
      ) : null}

      {result ? (
        <section className="mt-6 grid gap-4">
          <div className="rounded-2xl border border-border bg-card p-4 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">{t('lookup.groupTitle')}</p>
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                {label(result.status)}
              </span>
            </div>
            <p className="mt-3 font-mono text-sm">
              <bdi>{result.groupNo}</bdi>
            </p>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-muted-foreground">{t('lookup.groupTotal')}</dt>
                <dd className="mt-0.5 font-semibold">
                  <bdi>{formatMoney(result.totalMinor, result.currency, result.currencyExpert)}</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('lookup.createdAt')}</dt>
                <dd className="mt-0.5">
                  <bdi>{dateTime.format(new Date(result.createdAt))}</bdi>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">{t('lookup.payStatus')}</dt>
                <dd className="mt-0.5">{label(result.payStatus)}</dd>
              </div>
            </dl>
          </div>

          <h2 className="text-sm font-semibold">{t('lookup.ordersTitle')}</h2>
          {result.orders.map((order) => {
            const flow = shipments[order.orderNo]
            return (
              <article key={order.orderNo} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-sm">
                    <bdi>{order.orderNo}</bdi>
                  </p>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs">{label(order.status)}</span>
                </div>
                <ul className="mt-3 grid gap-1.5 text-sm">
                  {order.items.map((item, index) => (
                    <li key={`${order.orderNo}-${index}`} className="flex items-start justify-between gap-3">
                      <span className="min-w-0 truncate">
                        {item.title} × {item.qty}
                      </span>
                      <bdi className="shrink-0 text-muted-foreground">
                        {formatMoney(item.totalMinor, result.currency, result.currencyExpert)}
                      </bdi>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex items-center justify-between border-t border-border pt-2 text-sm">
                  <span className="text-muted-foreground">{t('lookup.orderTotal')}</span>
                  <bdi className="font-semibold">
                    {formatMoney(order.totalMinor, result.currency, result.currencyExpert)}
                  </bdi>
                </p>

                <div className="mt-4 rounded-xl bg-muted/50 p-3">
                  <p className="text-xs font-medium text-muted-foreground">{t('lookup.shipment')}</p>
                  {flow === undefined ? (
                    <p className="mt-1 text-xs text-muted-foreground">{t('lookup.shipment.empty')}</p>
                  ) : flow === 'failed' ? (
                    <p className="mt-1 text-xs text-destructive">{t('lookup.shipment.failed')}</p>
                  ) : flow.length === 0 ? (
                    <div className="mt-1">
                      <p className="text-xs font-medium">{t('lookup.shipment.empty')}</p>
                      <p className="text-xs text-muted-foreground">{t('lookup.shipment.emptyBody')}</p>
                    </div>
                  ) : (
                    flow.map((shipment) => (
                      <div key={shipment.trackingNo} className="mt-2 text-xs">
                        <p className="flex flex-wrap gap-x-4 gap-y-1">
                          <span>
                            {t('lookup.shipment.carrier')}: {shipment.carrier}
                          </span>
                          <span>
                            {t('lookup.shipment.trackingNo')}: <bdi>{shipment.trackingNo}</bdi>
                          </span>
                        </p>
                        <ol className="mt-2 flex flex-wrap items-center gap-2" aria-label={t('lookup.timeline')}>
                          {STEPS.map((step) => {
                            const reached =
                              STEPS.findIndex((s) => s.value === shipment.status) >=
                              STEPS.findIndex((s) => s.value === step.value)
                            return (
                              <li
                                key={step.value}
                                className={`rounded-full px-2.5 py-1 ${
                                  reached ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {t(step.key)}
                              </li>
                            )
                          })}
                        </ol>
                      </div>
                    ))
                  )}
                </div>
              </article>
            )
          })}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium"
            >
              {t('lookup.newSearch')}
            </button>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium"
            >
              {t('header.home')}
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  )
}

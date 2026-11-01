import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import { useI18n } from '@/i18n'
import { api } from '@/lib/api'
import { formatMoney } from '@/lib/money'

interface FlashItem {
  id: string
  productId?: string
  title: string
  priceMinor: number
  currency: string
  currencyExpert: number
  endAt: string
  quota: number
  soldQty: number
  remaining: number
}

interface GroupItem {
  id: string
  productId?: string
  title: string
  priceMinor: number
  currency: string
  currencyExpert: number
  minMembers: number
  endAt: string
  quota: number
  soldQty: number
  remaining: number
  activities?: Array<{ id: string; joined: number; target: number; expireAt: string }>
}

export function DealsPage() {
  const { t, locale } = useI18n()

  const flashes = useQuery({
    queryKey: ['deals', 'flash'],
    queryFn: () => api.get<{ items: FlashItem[] }>('/mall/flash-sales'),
  })
  const groups = useQuery({
    queryKey: ['deals', 'groupbuy'],
    queryFn: () => api.get<{ items: GroupItem[] }>('/mall/groupbuys'),
  })

  const card = (kind: 'flash' | 'group', item: FlashItem | GroupItem) => {
    const group = kind === 'group' ? (item as GroupItem) : null
    const act = group?.activities?.[0]
    return (
      <article key={item.id} className="flex flex-col justify-between border border-border bg-card p-6 transition hover:border-primary">
        <p className="editorial-label text-primary">
          {kind === 'flash' ? t('deals.flash') : t('deals.groupbuy')}
        </p>
        <h3 className="font-display mt-3 line-clamp-2 text-2xl leading-tight tracking-[-0.02em]">{item.title}</h3>
        <p className="mt-4 text-xl font-medium tabular-nums text-foreground">
          <bdi>{formatMoney(item.priceMinor, item.currency, item.currencyExpert)}</bdi>
        </p>
        {group ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {act
              ? `${t('deals.progress')}: ${act.joined}/${act.target}`
              : `${t('deals.minMembers')}: ${group.minMembers}`}
          </p>
        ) : (
          <p className="mt-1 text-xs text-muted-foreground">
            {item.remaining === -1 ? t('deals.unlimited') : `${t('deals.remaining')} ${item.remaining}`}
          </p>
        )}
        <p className="mt-1 text-xs text-muted-foreground">
          {t('deals.endsAt')}: <bdi>{new Date(item.endAt).toLocaleString(locale)}</bdi>
        </p>
        {item.productId ? (
          <Link
            to={`/p/${item.productId}`}
            className="link-arrow mt-6 self-start"
          >
            {t('deals.view')}
          </Link>
        ) : null}
      </article>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-5 py-10 md:px-8 md:py-16">
      <p className="editorial-label">{t('deals.eyebrow')}</p>
      <h1 className="font-display mt-3 text-4xl tracking-[-0.04em] md:text-6xl">{t('deals.title')}</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">{t('deals.description')}</p>

      <section className="mt-8">
        <h2 className="font-display text-3xl tracking-[-0.03em]">{t('deals.flashTitle')}</h2>
        {flashes.isLoading ? (
          <p className="mt-3 text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : (flashes.data?.items.length ?? 0) === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {t('deals.emptyFlash')}
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {flashes.data?.items.map((item) => card('flash', item))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-3xl tracking-[-0.03em]">{t('deals.groupTitle')}</h2>
        {groups.isLoading ? (
          <p className="mt-3 text-sm text-muted-foreground">{t('common.loading')}</p>
        ) : (groups.data?.items.length ?? 0) === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {t('deals.emptyGroup')}
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {groups.data?.items.map((item) => card('group', item))}
          </div>
        )}
      </section>
    </div>
  )
}

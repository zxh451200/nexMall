import { useMemo, useState } from 'react'
import { CreditCard, Eye, MousePointerClick, Package, RefreshCw, ShoppingBag } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { DataTable, type Column } from '@/framework/components/DataTable'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { StatCard } from '@/framework/components/StatCard'
import { TrendChart, type TrendSeries } from '@/framework/components/TrendChart'
import { Button } from '@/framework/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/framework/ui/card'
import { useEventList, useEventSummary, type AnalyticsEvent } from './api'

const DAY_OPTIONS = [7, 30, 90] as const
const EVENT_NAMES = ['page_view', 'product_view', 'add_to_cart', 'begin_checkout', 'purchase'] as const

function dayKey(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export default function AnalyticsPage() {
  const { t, i18n } = useTranslation()
  const [days, setDays] = useState<number>(7)
  const [name, setName] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const summary = useEventSummary(days)
  const list = useEventList({ name: name || undefined, page, pageSize })
  const items = summary.data?.items ?? []

  const totals = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of items) map[item.name] = (map[item.name] ?? 0) + item.count
    return map
  }, [items])

  const chartData = useMemo(() => {
    const byDay = new Map<string, Record<string, string | number>>()
    const today = new Date()
    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
      const key = dayKey(date)
      const row: Record<string, string | number> = { day: key }
      for (const event of EVENT_NAMES) row[event] = 0
      byDay.set(key, row)
    }
    for (const item of items) {
      const row = byDay.get(item.day)
      if (row) row[item.name] = (row[item.name] as number ?? 0) + item.count
    }
    return [...byDay.values()]
  }, [items, days])

  const series: TrendSeries[] = EVENT_NAMES.map((event) => ({
    key: event,
    label: t(`analytics.event.${event}`),
  }))

  const total = Object.values(totals).reduce((sum, value) => sum + value, 0)
  const productViews = totals.product_view ?? 0
  const purchases = totals.purchase ?? 0
  const conversion = productViews > 0 ? `${((purchases / productViews) * 100).toFixed(1)}%` : '—'

  const eventLabel = (value: string) => t(`analytics.event.${value}`, { defaultValue: value })

  const columns: Column<AnalyticsEvent>[] = [
    {
      key: 'name',
      title: t('analytics.table.name'),
      mobile: 'title',
      render: (row) => <span className="font-medium">{eventLabel(row.name)}</span>,
    },
    {
      key: 'path',
      title: t('analytics.table.path'),
      mobile: 'sub',
      render: (row) => <span className="break-all text-muted-foreground">{row.path || '—'}</span>,
    },
    {
      key: 'productId',
      title: t('analytics.table.product'),
      render: (row) => <span className="tabular-nums">{row.productId && row.productId !== '0' ? row.productId : '—'}</span>,
    },
    {
      key: 'memberId',
      title: t('analytics.table.member'),
      render: (row) => <span className="tabular-nums">{row.memberId && row.memberId !== '0' ? row.memberId : '—'}</span>,
    },
    {
      key: 'createdAt',
      title: t('analytics.table.time'),
      render: (row) => new Date(row.createdAt).toLocaleString(i18n.language),
    },
  ]

  const refresh = () => {
    void summary.refetch()
    void list.refetch()
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('analytics.menu')}
        description={t('analytics.description')}
        actions={
          <Button variant="outline" className="h-11 md:h-9" onClick={refresh}>
            <RefreshCw aria-hidden="true" />
            {t('analytics.action.refresh')}
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard title={t('analytics.kpi.total')} value={total} icon={<MousePointerClick />} />
        <StatCard title={t('analytics.kpi.pageView')} value={totals.page_view ?? 0} icon={<Eye />} />
        <StatCard title={t('analytics.kpi.productView')} value={productViews} icon={<Package />} />
        <StatCard title={t('analytics.kpi.addToCart')} value={totals.add_to_cart ?? 0} icon={<ShoppingBag />} />
        <StatCard title={t('analytics.kpi.purchase')} value={purchases} icon={<CreditCard />} />
        <StatCard title={t('analytics.kpi.conversion')} value={conversion} icon={<MousePointerClick />} />
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>{t('analytics.chart.title')}</CardTitle>
          <div className="flex items-center gap-2">
            <label htmlFor="analytics-days" className="text-xs text-muted-foreground">
              {t('analytics.range.label')}
            </label>
            <select
              id="analytics-days"
              className="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-9"
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
            >
              {DAY_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {t(`analytics.range.${value}`)}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {summary.isError ? (
            <p className="py-6 text-sm text-destructive">{t('analytics.loadFailed')}</p>
          ) : total === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">{t('analytics.chart.empty')}</p>
          ) : (
            <TrendChart data={chartData} series={series} xKey="day" type="bar" height={320} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>{t('analytics.table.title')}</CardTitle>
          <select
            className="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-9"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setPage(1)
            }}
            aria-label={t('analytics.table.name')}
          >
            <option value="">{t('analytics.filter.all')}</option>
            {EVENT_NAMES.map((event) => (
              <option key={event} value={event}>
                {eventLabel(event)}
              </option>
            ))}
          </select>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            data={list.data?.list ?? []}
            rowKey="id"
            loading={list.isLoading}
            columnSettingsKey="analytics-events"
            pagination={{
              page,
              pageSize,
              total: list.data?.total ?? 0,
              onChange: (nextPage, nextSize) => {
                setPage(nextPage)
                setPageSize(nextSize)
              },
            }}
            emptyText={t('analytics.table.empty')}
          />
        </CardContent>
      </Card>
    </PageContainer>
  )
}

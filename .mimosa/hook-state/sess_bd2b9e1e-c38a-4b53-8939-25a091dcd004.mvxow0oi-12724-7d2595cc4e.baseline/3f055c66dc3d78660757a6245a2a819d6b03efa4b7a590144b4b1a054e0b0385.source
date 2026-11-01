import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Truck, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { ChartCard } from '@/framework/components/ChartCard'
import { StatCard } from '@/framework/components/StatCard'
import { TrendChart } from '@/framework/components/TrendChart'
import type { DashboardCard } from '@/framework/modules/dashboard/types'
import { api } from '@/framework/request/http'
import { Skeleton } from '@/framework/ui/skeleton'

/** 订单状态计数；后端没返回的键按「数据缺失」处理，卡片显示占位符而不是 0。 */
type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'refunded' | 'cancelled'

/**
 * GET /orders/stats 的响应。
 *
 * 字段全部可选：接口灰度期间、旧版本后端或部分字段缺失时，卡片退化为「—」，
 * 不要把 undefined 当成 0 展示，也不让单张卡片抛错拖垮工作台。
 */
interface OrderStats {
  currency?: string
  currencyExpert?: number
  mixedCurrency?: boolean
  ordersByStatus?: Partial<Record<OrderStatus, number>>
  paidAmountMinor?: number
  todayPaidMinor?: number
  last7d?: { date?: string; amountMinor?: number; count?: number }[]
}

/** 三张卡共用一次请求（queryKey 相同，react-query 自动去重）。 */
const STATS_KEY = ['trade', 'cards', 'order-stats'] as const

/** 同一次会话只留一条告警，避免三张卡各报一遍刷满控制台。 */
const warned = new Set<string>()

function warnOnce(scope: string, error: unknown) {
  if (warned.has(scope)) return
  warned.add(scope)
  console.warn(`[dashboard:${scope}] 数据加载失败，卡片显示占位符`, error)
}

/** silent 关掉全局错误 toast：工作台不该因为一个统计接口失败就弹窗。 */
function useOrderStats() {
  const query = useQuery({
    queryKey: STATS_KEY,
    queryFn: () => api.get<OrderStats>('/orders/stats', undefined, { silent: true }),
    staleTime: 60_000,
  })
  useEffect(() => {
    if (query.isError) warnOnce('trade-order-stats', query.error)
  }, [query.isError, query.error])
  return query
}

/** 与后端约定：金额是最小货币单位 + currencyExpert，转主单位后再交给 Intl 格式化。 */
function currencyExponent(expert: unknown): number {
  if (typeof expert !== 'number' || !Number.isFinite(expert)) return 2
  // Intl 最多支持 20 位小数；后端字段异常时也不要让整张卡崩溃。
  return Math.min(20, Math.max(0, Math.trunc(expert)))
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function formatMinor(minor: unknown, currency: unknown, expert: unknown, lang: string): string {
  const exp = currencyExponent(expert)
  const value = (isNumber(minor) ? minor : 0) / 10 ** exp
  const code = typeof currency === 'string' && currency ? currency.toUpperCase() : 'USD'
  try {
    return new Intl.NumberFormat(lang, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: exp,
      maximumFractionDigits: exp,
    }).format(value)
  } catch {
    // 币种代码非法（非 ISO 4217）时 Intl 会抛错，退回「数字 + 代码」。
    return `${value.toFixed(exp)} ${code}`
  }
}

function TodayPaidCard() {
  const { t, i18n } = useTranslation()
  const { data } = useOrderStats()
  const value = isNumber(data?.todayPaidMinor)
    ? formatMinor(data.todayPaidMinor, data?.currency, data?.currencyExpert, i18n.language)
    : '—'
  return (
    <StatCard
      title={t('trade.cards.todayPaid')}
      value={value}
      hint={data?.mixedCurrency ? t('trade.cards.mixedCurrency') : undefined}
      icon={<Wallet aria-hidden="true" />}
    />
  )
}

function PendingShipCard() {
  const { t } = useTranslation()
  const { data } = useOrderStats()
  const count = data?.ordersByStatus?.paid
  const shown = isNumber(count) ? count : null
  return (
    <Link
      to="/trade"
      title={t('trade.cards.openOrders')}
      className="block min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <StatCard
        title={t('trade.cards.pendingShip')}
        value={shown ?? '—'}
        hint={shown === null ? undefined : t('trade.cards.pendingUnit', { count: shown })}
        icon={<Truck aria-hidden="true" />}
      />
    </Link>
  )
}

function Revenue7dCard() {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useOrderStats()
  const exp = currencyExponent(data?.currencyExpert)
  // 图表按主单位展示（最小货币单位除以 10^expert），否则纵轴是「分」，读不出量级。
  const points = (data?.last7d ?? []).flatMap((point) =>
    typeof point?.date === 'string' && isNumber(point?.amountMinor)
      ? [{ date: point.date, amount: point.amountMinor / 10 ** exp }]
      : [],
  )
  const currency = typeof data?.currency === 'string' && data.currency ? data.currency.toUpperCase() : 'USD'

  return (
    <ChartCard
      title={t('trade.cards.revenue7d')}
      actions={
        data ? (
          <span className="text-xs text-muted-foreground">
            {data.mixedCurrency ? t('trade.cards.mixedCurrency') : currency}
          </span>
        ) : undefined
      }
    >
      {isLoading ? (
        <Skeleton className="h-72 w-full" />
      ) : isError ? (
        <div
          role="status"
          aria-label={t('trade.cards.unavailable')}
          className="flex h-72 items-center justify-center text-sm text-muted-foreground"
        >
          —
        </div>
      ) : (
        <TrendChart
          data={points}
          xKey="date"
          type="area"
          series={[{ key: 'amount', label: t('trade.cards.revenueSeries', { currency }) }]}
        />
      )}
    </ChartCard>
  )
}

export const cards: DashboardCard[] = [
  { id: 'trade-today-paid', title: 'trade.cards.todayPaid', perm: 'trade:list', size: 'sm', order: 80, component: TodayPaidCard },
  { id: 'trade-pending-ship', title: 'trade.cards.pendingShip', perm: 'trade:list', size: 'sm', order: 81, component: PendingShipCard },
  { id: 'trade-revenue-7d', title: 'trade.cards.revenue7d', perm: 'trade:list', size: 'lg', order: 82, component: Revenue7dCard },
]

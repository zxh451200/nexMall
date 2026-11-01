import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { DashboardCard } from '@/framework/modules/dashboard/types'
import { api } from '@/framework/request/http'
import type { Page } from '@/framework/request/types'
import { Card, CardContent } from '@/framework/ui/card'
import { Skeleton } from '@/framework/ui/skeleton'
import type { Settlement } from './api'
import { formatDateOnly, formatMoney } from './format'

/** 只取待确认（draft）的第一页第一条：total 用来数数量，list[0] 用来展示最近一张。 */
const DRAFT_QUERY = { page: 1, pageSize: 1, status: 'draft' } as const
const DRAFT_KEY = ['settlement', 'cards', 'draft'] as const

let warned = false

function warnOnce(error: unknown) {
  if (warned) return
  warned = true
  console.warn('[dashboard:settlement-drafts] 数据加载失败，卡片显示占位符', error)
}

function OpenSettlementCard() {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError, error } = useQuery({
    queryKey: DRAFT_KEY,
    // silent：工作台里一个统计接口失败不该弹全局错误 toast。
    queryFn: () => api.get<Page<Settlement>>('/settlements', DRAFT_QUERY, { silent: true }),
    staleTime: 60_000,
  })
  useEffect(() => {
    if (isError) warnOnce(error)
  }, [isError, error])

  const total = typeof data?.total === 'number' && Number.isFinite(data.total) ? data.total : null
  const latest = data?.list?.[0]

  return (
    <Link
      to="/settlement"
      title={t('settlement.cards.openHint')}
      className="block min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0">
        <CardContent className="space-y-3 p-3 md:p-5">
          {isLoading ? (
            <>
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-3/4" />
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 md:gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs text-muted-foreground md:text-sm">{t('settlement.cards.open')}</p>
                  <p className="mt-1 flex items-baseline gap-1.5">
                    <span className="num text-xl font-semibold tracking-tight md:text-3xl">{total ?? '—'}</span>
                    {total !== null ? (
                      <span className="text-xs text-muted-foreground md:text-sm">{t('settlement.cards.unit', { count: total })}</span>
                    ) : null}
                  </p>
                </div>
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient text-primary-foreground shadow-sm md:size-11 [&_svg]:size-4 md:[&_svg]:size-5">
                  <Wallet aria-hidden="true" />
                </div>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div className="min-w-0 space-y-0.5 text-xs text-muted-foreground">
                  {latest ? (
                    <>
                      <p className="truncate">
                        {t('settlement.cards.period', {
                          start: formatDateOnly(latest.periodStart, i18n.language),
                          end: formatDateOnly(latest.periodEnd, i18n.language),
                        })}
                      </p>
                      <p className="num truncate">
                        {t('settlement.cards.net', {
                          amount: formatMoney(latest.netMinor, latest.currency, latest.currencyExpert, i18n.language),
                        })}
                      </p>
                    </>
                  ) : (
                    <p className="truncate">{isError ? '—' : total === 0 ? t('settlement.cards.empty') : '—'}</p>
                  )}
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}

export const cards: DashboardCard[] = [
  { id: 'settlement-open', title: 'settlement.cards.open', perm: 'settlement:list', size: 'sm', order: 83, component: OpenSettlementCard },
]

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { FilterBar } from '@/framework/components/FilterBar'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Can } from '@/framework/auth/Can'
import { downloadOrdersCSV, useOrderList, useReturnList, useSetOrderStatus, type Order, type ReturnRequest } from './api'
import { OrderDetailDialog } from './OrderDetailDialog'
import { ReturnDecideDialog } from './ReturnDecideDialog'

const STATUSES = ['pending', 'paid', 'shipped', 'completed', 'cancelled', 'refunded'] as const
const RETURN_STATUSES = ['requested', 'approved', 'rejected', 'cancelled'] as const

function formatMoney(minor: number, currency: string, expert: number) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / 10 ** expert)
  } catch {
    return `${minor} ${currency}`
  }
}

export default function TradePage() {
  const { t } = useTranslation()
  const [draft, setDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [returnStatus, setReturnStatus] = useState<string>('requested')
  const [returnPage, setReturnPage] = useState(1)
  const [returnPageSize, setReturnPageSize] = useState(10)
  const [returnDetail, setReturnDetail] = useState<ReturnRequest | null>(null)
  const { data, isLoading } = useOrderList({
    keyword: keyword || undefined,
    status: status || undefined,
    page,
    pageSize,
  })
  const returns = useReturnList({
    status: returnStatus || undefined,
    page: returnPage,
    pageSize: returnPageSize,
  })
  const setOrderStatus = useSetOrderStatus()

  const statusLabel = (value: string) => t(`trade.status.${value}`, { defaultValue: value })

  const change = async (id: string, next: string) => {
    try {
      await setOrderStatus.mutateAsync({ id, status: next })
      toast.success(t('common.operateSuccess'))
    } catch {
      toast.error(t('trade.illegalTransition', { defaultValue: '当前状态不允许该操作' }))
    }
  }

  const columns: Column<Order>[] = [
    { key: 'orderNo', title: t('trade.field.orderNo'), mobile: 'title' },
    {
      key: 'status',
      title: t('trade.field.status'),
      mobile: 'sub',
      render: (r) => statusLabel(r.status),
    },
    {
      key: 'totalMinor',
      title: t('trade.field.totalMinor'),
      render: (r) => formatMoney(r.totalMinor, r.currency, r.currencyExpert),
    },
    {
      key: 'createdAt',
      title: t('common.createdAt'),
      render: (r) => new Date(r.createdAt).toLocaleString(),
    },
  ]

  const returnLabel = (value: string) =>
    t(`trade.returns.status.${value}`, { defaultValue: value })

  const returnColumns: Column<ReturnRequest>[] = [
    { key: 'orderNo', title: t('trade.returns.field.orderNo'), mobile: 'title' },
    {
      key: 'reason',
      title: t('trade.returns.field.reason'),
      mobile: 'sub',
      render: (r) => <span className="line-clamp-2">{r.reason}</span>,
    },
    {
      key: 'amountMinor',
      title: t('trade.returns.field.amount'),
      render: (r) => formatMoney(r.amountMinor, r.currency, r.currencyExpert),
    },
    {
      key: 'status',
      title: t('trade.field.status'),
      render: (r) => returnLabel(r.status),
    },
    {
      key: 'createdAt',
      title: t('trade.returns.field.createdAt'),
      render: (r) => new Date(r.createdAt).toLocaleString(),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title={t('trade.menu')}
        description={t('trade.description')}
        actions={
          <Can perm="trade:list">
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await downloadOrdersCSV(status ? { status } : undefined)
                } catch {
                  toast.error(t('common.operateFailed'))
                }
              }}
            >
              {t('trade.action.export')}
            </Button>
          </Can>
        }
      />
      <FilterBar
        onSearch={() => {
          setKeyword(draft.trim())
          setPage(1)
        }}
        onReset={() => {
          setDraft('')
          setKeyword('')
          setStatus('')
          setPage(1)
        }}
      >
        <Input
          className="md:w-56"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t('trade.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-9"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          aria-label={t('trade.field.status')}
        >
          <option value="">{t('trade.filter.allStatus')}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value)}
            </option>
          ))}
        </select>
      </FilterBar>
      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="trade-list"
        pagination={{ page, pageSize, total: data?.total ?? 0, onChange: (p, s) => { setPage(p); setPageSize(s) } }}
        emptyText={t('trade.empty')}
        onRowClick={(r) => setDetailId(r.id)}
        rowActions={(r) => (
          <>
            {r.status === 'paid' ? (
              <Button variant="ghost" size="sm" onClick={() => change(r.id, 'shipped')}>
                {t('trade.action.ship')}
              </Button>
            ) : null}
            {r.status === 'shipped' ? (
              <Button variant="ghost" size="sm" onClick={() => change(r.id, 'completed')}>
                {t('trade.action.complete')}
              </Button>
            ) : null}
            {r.status === 'pending' ? (
              <Button variant="ghost" size="sm" className="text-destructive" onClick={() => change(r.id, 'cancelled')}>
                {t('trade.action.cancel')}
              </Button>
            ) : null}
          </>
        )}
      />
      <section className="mt-8 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{t('trade.returns.title')}</h2>
          <select
            className="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-9"
            value={returnStatus}
            onChange={(event) => {
              setReturnStatus(event.target.value)
              setReturnPage(1)
            }}
            aria-label={t('trade.returns.field.status')}
          >
            <option value="">{t('trade.filter.allStatus')}</option>
            {RETURN_STATUSES.map((value) => (
              <option key={value} value={value}>
                {t(`trade.returns.status.${value}`, { defaultValue: value })}
              </option>
            ))}
          </select>
        </div>
        <DataTable
          columns={returnColumns}
          data={returns.data?.list ?? []}
          rowKey="id"
          loading={returns.isLoading}
          columnSettingsKey="trade-returns"
          pagination={{
            page: returnPage,
            pageSize: returnPageSize,
            total: returns.data?.total ?? 0,
            onChange: (nextPage, nextSize) => {
              setReturnPage(nextPage)
              setReturnPageSize(nextSize)
            },
          }}
          emptyText={t('trade.returns.empty')}
          rowActions={(row) =>
            row.status === 'requested' ? (
              <Can perm="trade:edit">
                <Button variant="outline" size="sm" onClick={() => setReturnDetail(row)}>
                  {t('trade.returns.action.decide')}
                </Button>
              </Can>
            ) : (
              <span className="text-xs text-muted-foreground">
                {row.decisionNote || returnLabel(row.status)}
              </span>
            )
          }
        />
      </section>
      <ReturnDecideDialog
        request={returnDetail}
        onOpenChange={(open) => {
          if (!open) setReturnDetail(null)
        }}
      />
      <OrderDetailDialog
        orderId={detailId}
        onOpenChange={(open) => {
          if (!open) setDetailId(null)
        }}
      />
    </PageContainer>
  )
}

import { useState } from 'react'
import { Eye } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { FilterBar } from '@/framework/components/FilterBar'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import {
  useSettlementList,
  useUpdateSettlementStatus,
  type Settlement,
  type SettlementQuery,
  type SettlementTargetStatus,
} from './api'
import {
  canConfirmSettlement,
  canPaySettlement,
  formatDateOnly,
  formatMoney,
  settlementStatusVariant,
} from './format'
import { SettlementDetailDialog } from './SettlementDetailDialog'

const STATUSES = ['draft', 'confirmed', 'paid'] as const

export function SettlementsPanel() {
  const { t, i18n } = useTranslation()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<SettlementQuery>({})
  const [filters, setFilters] = useState<SettlementQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useSettlementList({ ...filters, page, pageSize })
  const update = useUpdateSettlementStatus()
  const [detailId, setDetailId] = useState<string | null>(null)

  const statusLabel = (value: string) => t(`settlement.status.${value}`, { defaultValue: value })
  const money = (row: Settlement, minor: number) =>
    formatMoney(minor, row.currency, row.currencyExpert, i18n.language)

  const advance = async (row: Settlement, status: SettlementTargetStatus) => {
    const ok = await confirm({
      description: status === 'confirmed' ? t('settlement.confirmHint') : t('settlement.payHint'),
      confirmText:
        status === 'confirmed' ? t('settlement.action.confirmSettlement') : t('settlement.action.markPaid'),
    })
    if (!ok) return
    try {
      await update.mutateAsync({ id: row.id, status })
      toast.success(t('common.operateSuccess'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  const columns: Column<Settlement>[] = [
    {
      key: 'periodStart',
      title: t('settlement.field.period'),
      mobile: 'title',
      render: (r) => (
        <span className="tabular-nums">
          {formatDateOnly(r.periodStart, i18n.language)} ~ {formatDateOnly(r.periodEnd, i18n.language)}
        </span>
      ),
    },
    {
      key: 'status',
      title: t('settlement.field.status'),
      mobile: 'sub',
      render: (r) => (
        <Badge variant={settlementStatusVariant(r.status)}>{statusLabel(r.status)}</Badge>
      ),
    },
    {
      key: 'grossMinor',
      title: t('settlement.field.gross'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{money(r, r.grossMinor)}</span>,
    },
    {
      key: 'commissionMinor',
      title: t('settlement.field.commission'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{money(r, r.commissionMinor)}</span>,
    },
    {
      key: 'refundMinor',
      title: t('settlement.field.refund'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{money(r, r.refundMinor)}</span>,
    },
    {
      key: 'netMinor',
      title: t('settlement.field.net'),
      align: 'end',
      render: (r) => <span className="font-medium tabular-nums text-primary">{money(r, r.netMinor)}</span>,
    },
    {
      key: 'orderCount',
      title: t('settlement.field.orderCount'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{r.orderCount}</span>,
    },
    {
      key: 'currency',
      title: t('settlement.field.currency'),
      render: (r) => <span className="font-mono text-sm">{r.currency}</span>,
    },
  ]

  return (
    <div className="flex flex-col gap-3">
      <FilterBar
        onSearch={() => {
          setFilters(draft)
          setPage(1)
        }}
        onReset={() => {
          setDraft({})
          setFilters({})
          setPage(1)
        }}
      >
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-base md:h-9 md:w-48 md:text-sm"
          value={draft.status ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value || undefined }))}
          aria-label={t('settlement.field.status')}
        >
          <option value="">{t('settlement.filter.allStatus')}</option>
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
        columnSettingsKey="settlement-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        onRowClick={(r) => setDetailId(r.id)}
        emptyText={t('settlement.empty')}
        rowActions={(r) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 md:h-9 md:w-9"
              aria-label={t('settlement.action.detail')}
              onClick={() => setDetailId(r.id)}
            >
              <Eye aria-hidden="true" />
            </Button>
            {canConfirmSettlement(r.status) ? (
              <Can perm="settlement:edit">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-11 md:h-9"
                  disabled={update.isPending}
                  onClick={() => advance(r, 'confirmed')}
                >
                  {t('settlement.action.confirmSettlement')}
                </Button>
              </Can>
            ) : canPaySettlement(r.status) ? (
              <Can perm="settlement:edit">
                <Button
                  size="sm"
                  className="h-11 md:h-9"
                  disabled={update.isPending}
                  onClick={() => advance(r, 'paid')}
                >
                  {t('settlement.action.markPaid')}
                </Button>
              </Can>
            ) : null}
          </>
        )}
      />

      <SettlementDetailDialog
        settlementId={detailId}
        onOpenChange={(open) => {
          if (!open) setDetailId(null)
        }}
      />
    </div>
  )
}

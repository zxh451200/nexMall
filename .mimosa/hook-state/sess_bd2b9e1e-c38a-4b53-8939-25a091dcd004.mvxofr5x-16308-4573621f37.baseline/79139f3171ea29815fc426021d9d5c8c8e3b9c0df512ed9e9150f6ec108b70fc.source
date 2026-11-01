import { useEffect, useState } from 'react'
import { Eye, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Checkbox } from '@/framework/ui/checkbox'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { Textarea } from '@/framework/ui/textarea'
import {
  useCancelPayout,
  useCreatePayout,
  usePayPayout,
  usePayoutDetail,
  usePayoutList,
  useSettlementList,
  type PayoutBatch,
} from './api'
import { formatDateOnly, formatMoney } from './format'

const BATCH_STATUSES = ['draft', 'paid', 'cancelled'] as const

export function PayoutsPanel() {
  const { t, i18n } = useTranslation()
  const confirm = useConfirm()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [status, setStatus] = useState('')
  const { data, isLoading } = usePayoutList({ status: status || undefined, page, pageSize })
  const cancel = useCancelPayout()
  const [detailId, setDetailId] = useState<string | null>(null)
  const [payTarget, setPayTarget] = useState<PayoutBatch | null>(null)
  const [createOpen, setCreateOpen] = useState(false)

  const money = (row: PayoutBatch, minor: number) =>
    formatMoney(minor, row.currency, row.currencyExpert, i18n.language)
  const statusLabel = (value: string) => t(`settlement.payout.status.${value}`, { defaultValue: value })
  const variant = (value: string): 'success' | 'info' | 'secondary' =>
    value === 'paid' ? 'success' : value === 'draft' ? 'info' : 'secondary'

  const columns: Column<PayoutBatch>[] = [
    { key: 'batchNo', title: t('settlement.payout.field.batchNo'), mobile: 'title' },
    {
      key: 'status',
      title: t('settlement.payout.field.status'),
      mobile: 'sub',
      render: (row) => <Badge variant={variant(row.status)}>{statusLabel(row.status)}</Badge>,
    },
    {
      key: 'settlementCount',
      title: t('settlement.payout.field.count'),
      align: 'end',
      render: (row) => <span className="tabular-nums">{row.settlementCount}</span>,
    },
    {
      key: 'totalMinor',
      title: t('settlement.payout.field.total'),
      align: 'end',
      render: (row) => <span className="tabular-nums">{money(row, row.totalMinor)}</span>,
    },
    {
      key: 'createdAt',
      title: t('settlement.payout.field.createdAt'),
      render: (row) => new Date(row.createdAt).toLocaleString(),
    },
  ]

  const remove = async (row: PayoutBatch) => {
    const ok = await confirm({
      description: t('settlement.payout.cancelHint'),
      confirmText: t('settlement.payout.action.cancel'),
    })
    if (!ok) return
    try {
      await cancel.mutateAsync(row.id)
      toast.success(t('settlement.payout.success'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settlement.payout.failed'))
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-9"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          aria-label={t('settlement.payout.field.status')}
        >
          <option value="">{t('settlement.filter.allStatus')}</option>
          {BATCH_STATUSES.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value)}
            </option>
          ))}
        </select>
        <Can perm="settlement:edit">
          <Button className="h-11 md:h-9" onClick={() => setCreateOpen(true)}>
            <Plus aria-hidden="true" />
            {t('settlement.payout.action.create')}
          </Button>
        </Can>
      </div>

      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="settlement-payouts"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (nextPage, nextSize) => {
            setPage(nextPage)
            setPageSize(nextSize)
          },
        }}
        emptyText={t('settlement.payout.empty')}
        rowActions={(row) => (
          <>
            <Button variant="ghost" size="sm" onClick={() => setDetailId(row.id)}>
              <Eye aria-hidden="true" />
              {t('settlement.payout.action.detail')}
            </Button>
            {row.status === 'draft' ? (
              <Can perm="settlement:edit">
                <Button variant="ghost" size="sm" onClick={() => setPayTarget(row)}>
                  {t('settlement.payout.action.pay')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => void remove(row)}
                >
                  {t('settlement.payout.action.cancel')}
                </Button>
              </Can>
            ) : null}
          </>
        )}
      />

      <CreatePayoutDialog open={createOpen} onOpenChange={setCreateOpen} />
      <PayPayoutDialog batch={payTarget} onOpenChange={(open) => { if (!open) setPayTarget(null) }} />
      <PayoutDetailDialog id={detailId} onOpenChange={(open) => { if (!open) setDetailId(null) }} />
    </div>
  )
}

function CreatePayoutDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t, i18n } = useTranslation()
  const { data, isLoading } = useSettlementList({ status: 'confirmed', page: 1, pageSize: 100 })
  const create = useCreatePayout()
  const [selected, setSelected] = useState<string[]>([])
  const [method, setMethod] = useState('bank')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (open) {
      setSelected([])
      setMethod('bank')
      setNote('')
    }
  }, [open])

  const toggle = (id: string, checked: boolean) => {
    setSelected((current) => (checked ? [...current, id] : current.filter((item) => item !== id)))
  }

  const submit = async () => {
    if (selected.length === 0) {
      toast.error(t('settlement.payout.create.empty'))
      return
    }
    try {
      await create.mutateAsync({ settlementIds: selected, method: method.trim() || undefined, note: note.trim() || undefined })
      toast.success(t('settlement.payout.success'))
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settlement.payout.failed'))
    }
  }

  const items = data?.list ?? []

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('settlement.payout.create.title')}
      description={t('settlement.payout.create.description')}
      size="lg"
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
          <Button
            type="button"
            className="h-11 md:h-9"
            disabled={create.isPending || selected.length === 0}
            onClick={() => void submit()}
          >
            {t('settlement.payout.create.submit')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex max-h-64 flex-col gap-2 overflow-y-auto rounded-md border border-border p-2">
          {isLoading ? <p className="p-2 text-sm text-muted-foreground">{t('common.loading')}</p> : null}
          {!isLoading && items.length === 0 ? (
            <p className="p-2 text-sm text-muted-foreground">{t('settlement.payout.create.empty')}</p>
          ) : null}
          {items.map((item) => (
            <label
              key={item.id}
              className="flex min-h-11 cursor-pointer flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2"
            >
              <Checkbox
                checked={selected.includes(item.id)}
                onCheckedChange={(checked) => toggle(item.id, checked === true)}
              />
              <span className="min-w-0 flex-1 text-sm tabular-nums">
                {formatDateOnly(item.periodStart, i18n.language)} ~ {formatDateOnly(item.periodEnd, i18n.language)}
                <span className="ms-2 text-muted-foreground">{item.orderCount} 单</span>
              </span>
              <span className="text-sm font-medium tabular-nums">
                {formatMoney(item.netMinor, item.currency, item.currencyExpert, i18n.language)}
              </span>
            </label>
          ))}
        </div>

        <div>
          <Label htmlFor="payout-method">{t('settlement.payout.create.method')}</Label>
          <Input
            id="payout-method"
            className="mt-1.5"
            value={method}
            placeholder={t('settlement.payout.create.methodPlaceholder')}
            onChange={(event) => setMethod(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="payout-note">{t('settlement.payout.create.note')}</Label>
          <Textarea
            id="payout-note"
            className="mt-1.5"
            rows={2}
            maxLength={255}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>
    </ResponsiveDialog>
  )
}

function PayPayoutDialog({ batch, onOpenChange }: { batch: PayoutBatch | null; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation()
  const pay = usePayPayout()
  const [receiptNo, setReceiptNo] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    if (batch) {
      setReceiptNo('')
      setNote('')
    }
  }, [batch?.id])

  const submit = async () => {
    if (!batch) return
    if (!receiptNo.trim()) {
      toast.error(t('settlement.payout.pay.receiptRequired'))
      return
    }
    try {
      await pay.mutateAsync({ id: batch.id, receiptNo: receiptNo.trim(), note: note.trim() || undefined })
      toast.success(t('settlement.payout.success'))
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('settlement.payout.failed'))
    }
  }

  return (
    <ResponsiveDialog
      open={!!batch}
      onOpenChange={onOpenChange}
      title={t('settlement.payout.pay.title')}
      description={batch?.batchNo}
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
          <Button type="button" className="h-11 md:h-9" disabled={pay.isPending} onClick={() => void submit()}>
            {t('settlement.payout.pay.submit')}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <Label htmlFor="payout-receipt">{t('settlement.payout.pay.receipt')}</Label>
          <Input
            id="payout-receipt"
            className="mt-1.5"
            value={receiptNo}
            placeholder={t('settlement.payout.pay.receiptPlaceholder')}
            onChange={(event) => setReceiptNo(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="payout-pay-note">{t('settlement.payout.pay.note')}</Label>
          <Textarea
            id="payout-pay-note"
            className="mt-1.5"
            rows={2}
            maxLength={255}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </div>
      </div>
    </ResponsiveDialog>
  )
}

function PayoutDetailDialog({ id, onOpenChange }: { id: string | null; onOpenChange: (open: boolean) => void }) {
  const { t, i18n } = useTranslation()
  const { data, isLoading } = usePayoutDetail(id)

  return (
    <ResponsiveDialog
      open={!!id}
      onOpenChange={onOpenChange}
      title={t('settlement.payout.detail.title')}
      description={data?.batchNo}
      size="lg"
      footer={
        <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
          {t('common.close')}
        </Button>
      }
    >
      {isLoading || !data ? (
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3 text-sm">
            <span>{t('settlement.payout.field.count')}: {data.settlementCount}</span>
            <span>{t('settlement.payout.field.total')}: {formatMoney(data.totalMinor, data.currency, data.currencyExpert, i18n.language)}</span>
            {data.receiptNo ? <span>{t('settlement.payout.pay.receipt')}: {data.receiptNo}</span> : null}
          </div>
          {!data.items || data.items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('settlement.payout.detail.empty')}</p>
          ) : (
            <div className="overflow-x-auto rounded-md border border-border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-start">{t('settlement.payout.detail.period')}</th>
                    <th className="px-3 py-2 text-end">{t('settlement.payout.detail.amount')}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.settlementId} className="border-t border-border">
                      <td className="px-3 py-2 tabular-nums">
                        {formatDateOnly(item.periodStart, i18n.language)} ~ {formatDateOnly(item.periodEnd, i18n.language)}
                      </td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {formatMoney(item.amountMinor, item.currency, item.currencyExpert, i18n.language)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </ResponsiveDialog>
  )
}

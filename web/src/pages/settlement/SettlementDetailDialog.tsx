import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { ApiError } from '@/framework/request/http'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import {
  downloadReconciliationCSV,
  useReconciliation,
  useSettlement,
  useUpdateSettlementStatus,
  type SettlementItem,
  type SettlementTargetStatus,
} from './api'
import {
  canConfirmSettlement,
  canPaySettlement,
  formatDateOnly,
  formatDateTime,
  formatMoney,
  settlementStatusVariant,
} from './format'

export interface SettlementDetailDialogProps {
  /** null 表示关闭。 */
  settlementId: string | null
  onOpenChange: (open: boolean) => void
}

export function SettlementDetailDialog({ settlementId, onOpenChange }: SettlementDetailDialogProps) {
  const { t, i18n } = useTranslation()
  const confirm = useConfirm()
  const open = !!settlementId
  const { data: detail, isLoading, isError } = useSettlement(open ? settlementId : null)
  const update = useUpdateSettlementStatus()
  const recon = useReconciliation(open ? settlementId : null)
  const [exporting, setExporting] = useState(false)

  // 409 = 对账不平：后端 message 带具体原因，这里原样展示在错误条里
  const conflict =
    recon.error instanceof ApiError && (recon.error.status === 409 || recon.error.code === 409)
  const conflictMessage = recon.error instanceof Error ? recon.error.message : ''

  const statusLabel = (value: string) => t(`settlement.status.${value}`, { defaultValue: value })

  const advance = async (status: SettlementTargetStatus) => {
    if (!detail) return
    const ok = await confirm({
      description: status === 'confirmed' ? t('settlement.confirmHint') : t('settlement.payHint'),
      confirmText:
        status === 'confirmed' ? t('settlement.action.confirmSettlement') : t('settlement.action.markPaid'),
    })
    if (!ok) return
    try {
      await update.mutateAsync({ id: detail.id, status })
      toast.success(t('common.operateSuccess'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  const money = (minor: number | null | undefined) =>
    formatMoney(minor, detail?.currency, detail?.currencyExpert, i18n.language)

  // 对账摘要用对账接口自己的币种/小数位，避免与详情字段不一致时金额错位
  const reconMoney = (minor: number | null | undefined) =>
    formatMoney(
      minor,
      recon.data?.currency ?? detail?.currency,
      recon.data?.currencyExpert ?? detail?.currencyExpert,
      i18n.language,
    )

  const exportCsv = async () => {
    if (!detail || exporting) return
    setExporting(true)
    try {
      await downloadReconciliationCSV(detail.id)
      toast.success(t('settlement.recon.exported'))
    } catch (error) {
      // 下载走带令牌的请求，失败必须明确提示，不能静默
      toast.error(
        error instanceof Error && error.message ? error.message : t('settlement.recon.exportFailed'),
      )
    } finally {
      setExporting(false)
    }
  }

  const columns: Column<SettlementItem>[] = [
    { key: 'orderNo', title: t('settlement.field.orderNo'), mobile: 'title' },
    {
      key: 'grossMinor',
      title: t('settlement.field.gross'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{money(r.grossMinor)}</span>,
    },
    {
      key: 'commissionMinor',
      title: t('settlement.field.commission'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{money(r.commissionMinor)}</span>,
    },
    {
      key: 'refundedMinor',
      title: t('settlement.field.refunded'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{money(r.refundedMinor)}</span>,
    },
    {
      key: 'netMinor',
      title: t('settlement.field.net'),
      align: 'end',
      render: (r) => <span className="font-medium tabular-nums">{money(r.netMinor)}</span>,
    },
  ]

  const canAct = !!detail && (canConfirmSettlement(detail.status) || canPaySettlement(detail.status))
  const nextStatus: SettlementTargetStatus = detail && canPaySettlement(detail.status) ? 'paid' : 'confirmed'
  // 详情没带明细时退回对账行；两者字段一致（对账行多一个 orderId）
  const items: SettlementItem[] = detail?.items?.length ? detail.items : (recon.data?.lines ?? [])

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('settlement.detail.title')}
      description={detail ? `${detail.periodStart} ~ ${detail.periodEnd}` : undefined}
      size="xl"
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
          {canAct ? (
            <Can perm="settlement:edit">
              <Button
                type="button"
                className="h-11 md:h-9"
                disabled={update.isPending}
                onClick={() => advance(nextStatus)}
              >
                {nextStatus === 'confirmed'
                  ? t('settlement.action.confirmSettlement')
                  : t('settlement.action.markPaid')}
              </Button>
            </Can>
          ) : null}
        </>
      }
    >
      {isLoading ? (
        <p className="py-6 text-sm text-muted-foreground">{t('common.loading')}</p>
      ) : isError || !detail ? (
        <p className="py-6 text-sm text-destructive" role="alert">
          {t('settlement.detail.loadFailed')}
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={settlementStatusVariant(detail.status)}>{statusLabel(detail.status)}</Badge>
              <span className="text-xs text-muted-foreground">
                {t('settlement.detail.orders', { count: detail.orderCount })}
              </span>
              <span className="ms-auto text-xs text-muted-foreground">
                {formatDateOnly(detail.periodStart, i18n.language)} ~{' '}
                {formatDateOnly(detail.periodEnd, i18n.language)}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">{t('settlement.field.gross')}</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                  {money(detail.grossMinor)}
                </dd>
              </div>
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">{t('settlement.field.commission')}</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                  {money(detail.commissionMinor)}
                </dd>
              </div>
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">{t('settlement.field.refund')}</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                  {money(detail.refundMinor)}
                </dd>
              </div>
              <div className="rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">{t('settlement.field.net')}</dt>
                <dd className="mt-1 text-sm font-semibold tabular-nums text-primary">{money(detail.netMinor)}</dd>
              </div>
            </dl>
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">{t('settlement.recon.title')}</h3>
              {recon.data ? (
                <span className="text-xs text-muted-foreground">
                  {t('settlement.recon.generatedAt', {
                    time: formatDateTime(recon.data.generatedAt, i18n.language),
                  })}
                </span>
              ) : null}
              <Can perm="settlement:list">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="ms-auto h-11 md:h-9"
                  disabled={exporting || conflict}
                  onClick={() => void exportCsv()}
                >
                  {t('settlement.recon.exportCsv')}
                </Button>
              </Can>
            </div>
            {recon.data && (recon.data.discrepancyCount ?? 0) > 0 ? (
              <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3">
                <p className="text-sm font-semibold text-destructive">
                  {t('settlement.recon.discrepancyTitle', { count: recon.data.discrepancyCount })}
                </p>
                <ul className="mt-2 grid gap-1 text-xs">
                  {(recon.data.discrepancies ?? []).slice(0, 10).map((d, i) => (
                    <li key={`${d.type}-${d.orderNo ?? i}`} className="flex flex-wrap gap-x-3 gap-y-0.5">
                      <span className="font-medium">{t(`settlement.recon.discrepancyType.${d.type}`, { defaultValue: d.type })}</span>
                      {d.orderNo ? <bdi className="font-mono">{d.orderNo}</bdi> : null}
                      <span className="text-muted-foreground">
                        {reconMoney(d.expectedMinor ?? 0)} → {reconMoney(d.actualMinor ?? 0)}
                      </span>
                      {d.detail ? <span className="text-muted-foreground">{d.detail}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {recon.isLoading ? (
              <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
            ) : conflict ? (
              <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3">
                <p className="text-sm font-semibold text-destructive">
                  {t('settlement.recon.mismatchTitle')}
                </p>
                {conflictMessage ? (
                  <p className="mt-1 break-words text-xs text-destructive">{conflictMessage}</p>
                ) : null}
              </div>
            ) : !recon.data ? (
              <p className="text-sm text-muted-foreground">{t('settlement.recon.unavailable')}</p>
            ) : (
              <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs text-muted-foreground">{t('settlement.field.gross')}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {reconMoney(recon.data.grossMinor)}
                  </dd>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs text-muted-foreground">{t('settlement.field.commission')}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {reconMoney(recon.data.commissionMinor)}
                  </dd>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs text-muted-foreground">{t('settlement.field.refund')}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {reconMoney(recon.data.refundMinor)}
                  </dd>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs text-muted-foreground">{t('settlement.field.net')}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-primary">
                    {reconMoney(recon.data.netMinor)}
                  </dd>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <dt className="text-xs text-muted-foreground">{t('settlement.field.orderCount')}</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {recon.data.orderCount}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-foreground">{t('settlement.detail.items')}</h3>
            <DataTable
              columns={columns}
              data={items}
              rowKey="orderNo"
              pagination={false}
              emptyText={t('settlement.detail.noItems')}
            />
          </section>
        </div>
      )}
    </ResponsiveDialog>
  )
}

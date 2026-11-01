import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { DataTable, type Column } from '@/framework/components/DataTable'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Label } from '@/framework/ui/label'
import { Textarea } from '@/framework/ui/textarea'
import { useAdminKYCList, useReviewKYC, type MerchantKYC } from '@/pages/kyc/api'

const STATUSES = ['pending', 'approved', 'rejected'] as const

export default function AdminKYCPage() {
  const { t } = useTranslation()
  const [status, setStatus] = useState('pending')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [detail, setDetail] = useState<MerchantKYC | null>(null)
  const { data, isLoading } = useAdminKYCList({ status: status || undefined, page, pageSize })

  const statusLabel = (value: string) => t(`kyc.status.${value}`, { defaultValue: value })
  const variant = (value: string) =>
    value === 'approved' ? 'success' : value === 'pending' ? 'info' : value === 'rejected' ? 'destructive' : 'secondary'

  const columns: Column<MerchantKYC>[] = [
    { key: 'legalName', title: t('kyc.field.legalName'), mobile: 'title' },
    {
      key: 'status',
      title: t('kyc.field.status'),
      mobile: 'sub',
      render: (row) => <Badge variant={variant(row.status)}>{statusLabel(row.status)}</Badge>,
    },
    {
      key: 'tenantId',
      title: t('kyc.field.tenantId'),
      render: (row) => <span className="font-mono text-xs">{row.tenantId}</span>,
    },
    {
      key: 'registrationNo',
      title: t('kyc.field.registrationNo'),
      render: (row) => <span className="tabular-nums">{row.registrationNo || '—'}</span>,
    },
    {
      key: 'submittedAt',
      title: t('kyc.field.submittedAt'),
      render: (row) => (row.submittedAt ? new Date(row.submittedAt).toLocaleString() : '—'),
    },
  ]

  return (
    <PageContainer>
      <PageHeader title={t('kyc.adminMenu')} description={t('kyc.adminDescription')} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-sm md:h-9"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            setPage(1)
          }}
          aria-label={t('kyc.field.status')}
        >
          <option value="">{t('kyc.filter.all')}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {statusLabel(value)}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="admin-kyc-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (nextPage, nextSize) => {
            setPage(nextPage)
            setPageSize(nextSize)
          },
        }}
        emptyText={t('kyc.adminEmpty')}
        onRowClick={(row) => setDetail(row)}
        rowActions={(row) => (
          <Button variant="outline" size="sm" onClick={() => setDetail(row)}>
            {row.status === 'pending' ? t('kyc.action.review') : t('kyc.action.view')}
          </Button>
        )}
      />

      <ReviewDialog kyc={detail} onOpenChange={(open) => { if (!open) setDetail(null) }} />
    </PageContainer>
  )
}

function ReviewDialog({ kyc, onOpenChange }: { kyc: MerchantKYC | null; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation()
  const review = useReviewKYC()
  const [note, setNote] = useState('')

  useEffect(() => {
    if (kyc) setNote(kyc.reviewNote ?? '')
  }, [kyc?.id])

  const submit = async (action: 'approve' | 'reject') => {
    if (!kyc) return
    if (action === 'reject' && !note.trim()) {
      toast.error(t('kyc.noteRequired'))
      return
    }
    try {
      await review.mutateAsync({ id: kyc.id, action, note: note.trim() })
      toast.success(t('kyc.reviewDone'))
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('kyc.failed'))
    }
  }

  const pending = kyc?.status === 'pending'

  return (
    <ResponsiveDialog
      open={!!kyc}
      onOpenChange={onOpenChange}
      title={t('kyc.reviewTitle')}
      description={kyc ? `${kyc.legalName} · ${kyc.tenantId}` : undefined}
      size="lg"
      footer={
        pending ? (
          <>
            <Button type="button" variant="outline" className="h-11 md:h-9" disabled={review.isPending} onClick={() => void submit('reject')}>
              {t('kyc.action.reject')}
            </Button>
            <Button type="button" className="h-11 md:h-9" disabled={review.isPending} onClick={() => void submit('approve')}>
              {t('kyc.action.approve')}
            </Button>
          </>
        ) : (
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.close')}
          </Button>
        )
      }
    >
      {kyc ? (
        <div className="flex flex-col gap-4 text-sm">
          <dl className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Field label={t('kyc.field.legalName')} value={kyc.legalName} />
            <Field label={t('kyc.field.registrationNo')} value={kyc.registrationNo} />
            <Field label={t('kyc.field.country')} value={kyc.country} />
            <Field label={t('kyc.field.businessType')} value={kyc.businessType} />
            <Field label={t('kyc.field.contactName')} value={kyc.contactName} />
            <Field label={t('kyc.field.contactPhone')} value={kyc.contactPhone} />
            <Field label={t('kyc.field.contactEmail')} value={kyc.contactEmail} />
            <Field label={t('kyc.field.docType')} value={t(`kyc.docType.${kyc.docType}`, { defaultValue: kyc.docType })} />
            <Field label={t('kyc.field.docNo')} value={kyc.docNo} />
            <Field label={t('kyc.field.payoutBankName')} value={kyc.payoutBankName} />
            <Field label={t('kyc.field.payoutAccountName')} value={kyc.payoutAccountName} />
            <Field label={t('kyc.field.payoutAccountNo')} value={kyc.payoutAccountNo} />
          </dl>

          <div>
            <Label>{t('kyc.field.documents')}</Label>
            {kyc.documents.length === 0 ? (
              <p className="mt-1 text-muted-foreground">—</p>
            ) : (
              <ul className="mt-1 list-disc space-y-1 ps-5">
                {kyc.documents.map((url) => (
                  <li key={url} className="break-all">
                    <a className="text-primary underline" href={url} target="_blank" rel="noreferrer noopener">
                      {url}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <Label htmlFor="kyc-review-note">{t('kyc.reviewNote')}</Label>
            <Textarea
              id="kyc-review-note"
              className="mt-1.5"
              rows={3}
              maxLength={255}
              value={note}
              disabled={!pending}
              placeholder={t('kyc.notePlaceholder')}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
        </div>
      ) : null}
    </ResponsiveDialog>
  )
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 break-all font-medium">{value || '—'}</dd>
    </div>
  )
}

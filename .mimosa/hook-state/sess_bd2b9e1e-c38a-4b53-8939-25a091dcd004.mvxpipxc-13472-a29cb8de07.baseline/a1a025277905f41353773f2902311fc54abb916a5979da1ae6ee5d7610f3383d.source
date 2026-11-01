import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { FilterBar } from '@/framework/components/FilterBar'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { useCouponList, useDeleteCoupons, type Coupon, type CouponQuery } from './api'
import { CouponFormDialog } from './CouponFormDialog'

const STATUSES = ['active', 'disabled'] as const

export default function CouponPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<CouponQuery>({})
  const [filters, setFilters] = useState<CouponQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useCouponList({ ...filters, page, pageSize })
  const remove = useDeleteCoupons()
  const [selected, setSelected] = useState<string[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Coupon | null>(null)

  const openForm = (row: Coupon | null) => {
    setEditing(row)
    setFormOpen(true)
  }

  const onDelete = async (ids: string[]) => {
    if (!(await confirm({ destructive: true, description: t('common.deleteConfirm') }))) return
    try {
      await remove.mutateAsync(ids)
      setSelected((s) => s.filter((x) => !ids.includes(x)))
      toast.success(t('common.operateSuccess'))
    } catch {
      toast.error(t('common.operateFailed'))
    }
  }

  const statusLabel = (value: string) => t(`promo.status.${value}`, { defaultValue: value })
  const statusVariant = (value: string): 'success' | 'secondary' | 'outline' =>
    value === 'active' ? 'success' : value === 'disabled' ? 'secondary' : 'outline'
  const typeLabel = (value: string) => t(`promo.type.${value}`, { defaultValue: value })
  const percent = (value: number) => `${(value / 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`
  const minor = (value: number) => (
    <>
      <span className="tabular-nums">{value.toLocaleString()}</span>
      <span className="ms-1 text-xs text-muted-foreground">{t('promo.unit.minor')}</span>
    </>
  )

  const columns: Column<Coupon>[] = [
    {
      key: 'code',
      title: t('promo.field.code'),
      mobile: 'title',
    },
    {
      key: 'name',
      title: t('promo.field.name'),
      mobile: 'sub',
    },
    {
      key: 'type',
      title: t('promo.field.type'),
      render: (r) => typeLabel(r.type),
    },
    {
      key: 'value',
      title: t('promo.field.value'),
      render: (r) =>
        r.type === 'percent' ? <span className="tabular-nums">{percent(r.value)}</span> : minor(r.value),
    },
    {
      key: 'minSubtotalMinor',
      title: t('promo.field.minSubtotalMinor'),
      render: (r) => minor(r.minSubtotalMinor),
    },
    {
      key: 'usedQty',
      title: t('promo.field.usage'),
      render: (r) => (
        <span className="tabular-nums">
          {r.usedQty} / {r.totalQty}
        </span>
      ),
    },
    {
      key: 'status',
      title: t('promo.field.status'),
      render: (r) => <Badge variant={statusVariant(r.status)}>{statusLabel(r.status)}</Badge>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title={t('promo.menu')}
        description={t('promo.description')}
        actions={
          <Can perm="promo:edit">
            <Button className="h-11 md:h-9" onClick={() => openForm(null)}>
              <Plus aria-hidden="true" />
              {t('promo.action.add')}
            </Button>
          </Can>
        }
      />

      <FilterBar
        onSearch={() => {
          setFilters(draft)
          setPage(1)
          setSelected([])
        }}
        onReset={() => {
          setDraft({})
          setFilters({})
          setPage(1)
          setSelected([])
        }}
      >
        <Input
          className="h-11 md:h-9 md:w-56"
          value={draft.keyword ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, keyword: e.target.value }))}
          placeholder={t('promo.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-base md:h-9 md:text-sm"
          value={draft.status ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value || undefined }))}
          aria-label={t('promo.field.status')}
        >
          <option value="">{t('promo.filter.allStatus')}</option>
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
        columnSettingsKey="promo-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        selection={{ selected, onChange: setSelected }}
        batchActions={(ids) => (
          <Can perm="promo:delete">
            <Button variant="destructive" size="sm" className="h-11 md:h-9" onClick={() => onDelete(ids)}>
              <Trash2 aria-hidden="true" />
              {t('common.delete')}
            </Button>
          </Can>
        )}
        emptyText={t('promo.empty')}
        rowActions={(r) => (
          <>
            <Can perm="promo:edit">
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 md:h-9 md:w-9"
                aria-label={t('common.edit')}
                onClick={() => openForm(r)}
              >
                <Pencil aria-hidden="true" />
              </Button>
            </Can>
            <Can perm="promo:delete">
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-destructive md:h-9 md:w-9"
                aria-label={t('common.delete')}
                onClick={() => onDelete([r.id])}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </Can>
          </>
        )}
      />

      <CouponFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        editing={editing}
      />
    </PageContainer>
  )
}

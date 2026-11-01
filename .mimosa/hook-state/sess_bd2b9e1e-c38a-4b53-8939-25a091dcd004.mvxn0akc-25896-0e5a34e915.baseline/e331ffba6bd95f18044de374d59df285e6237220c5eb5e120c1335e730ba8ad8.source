import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { useCountryNames } from '@/framework/components/CountrySelect'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { useDeleteShipTemplates, useShipTemplateList, type ShipTemplate } from './api'
import { ShipTemplateFormDialog } from './ShipTemplateFormDialog'

export default function FulfillmentPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const countryName = useCountryNames()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useShipTemplateList({ page, pageSize })
  const remove = useDeleteShipTemplates()
  const [selected, setSelected] = useState<string[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ShipTemplate | null>(null)

  const openForm = (row: ShipTemplate | null) => {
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

  const statusLabel = (value: string) => t(`fulfillment.status.${value}`, { defaultValue: value })
  const statusVariant = (value: string): 'success' | 'secondary' | 'outline' =>
    value === 'active' ? 'success' : value === 'disabled' ? 'secondary' : 'outline'
  const minor = (value: number) => (
    <>
      <span className="tabular-nums">{value.toLocaleString()}</span>
      <span className="ms-1 text-xs text-muted-foreground">{t('fulfillment.unit.minor')}</span>
    </>
  )

  const columns: Column<ShipTemplate>[] = [
    {
      key: 'name',
      title: t('fulfillment.field.name'),
      mobile: 'title',
    },
    {
      key: 'country',
      title: t('fulfillment.field.country'),
      mobile: 'sub',
      render: (r) => (r.country ? countryName(r.country) : <span className="text-muted-foreground">-</span>),
    },
    {
      key: 'baseMinor',
      title: t('fulfillment.field.baseMinor'),
      render: (r) => minor(r.baseMinor),
    },
    {
      key: 'perKgMinor',
      title: t('fulfillment.field.perKgMinor'),
      render: (r) => minor(r.perKgMinor),
    },
    {
      key: 'freeOverMinor',
      title: t('fulfillment.field.freeOverMinor'),
      render: (r) => minor(r.freeOverMinor),
    },
    {
      key: 'status',
      title: t('fulfillment.field.status'),
      render: (r) => <Badge variant={statusVariant(r.status)}>{statusLabel(r.status)}</Badge>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title={t('fulfillment.menu')}
        description={t('fulfillment.description')}
        actions={
          <Can perm="fulfillment:edit">
            <Button className="h-11 md:h-9" onClick={() => openForm(null)}>
              <Plus aria-hidden="true" />
              {t('fulfillment.action.add')}
            </Button>
          </Can>
        }
      />

      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="fulfillment-ship-templates"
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
          <Can perm="fulfillment:delete">
            <Button variant="destructive" size="sm" className="h-11 md:h-9" onClick={() => onDelete(ids)}>
              <Trash2 aria-hidden="true" />
              {t('common.delete')}
            </Button>
          </Can>
        )}
        emptyText={t('fulfillment.empty')}
        rowActions={(r) => (
          <>
            <Can perm="fulfillment:edit">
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
            <Can perm="fulfillment:delete">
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

      <ShipTemplateFormDialog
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

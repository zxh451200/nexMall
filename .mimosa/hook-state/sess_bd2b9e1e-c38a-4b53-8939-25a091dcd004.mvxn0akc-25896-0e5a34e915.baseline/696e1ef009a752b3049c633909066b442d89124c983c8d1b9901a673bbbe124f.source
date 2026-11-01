import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/framework/auth/Can'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { FilterBar } from '@/framework/components/FilterBar'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { useHsCodeList, type HsCode, type HsCodeQuery } from './api'
import { HsCodeFormDialog } from './HsCodeFormDialog'

export default function CustomsPage() {
  const { t, i18n } = useTranslation()
  const [draft, setDraft] = useState<HsCodeQuery>({})
  const [filters, setFilters] = useState<HsCodeQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useHsCodeList({ ...filters, page, pageSize })
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<HsCode | null>(null)

  const openForm = (row: HsCode | null) => {
    setEditing(row)
    setFormOpen(true)
  }

  const percent = (bp: number | null | undefined) =>
    new Intl.NumberFormat(i18n.language, { style: 'percent', maximumFractionDigits: 2 }).format(
      (bp ?? 0) / 10000,
    )

  const statusLabel = (value: string) => t(`customs.status.${value}`, { defaultValue: value })
  const statusVariant = (value: string): 'success' | 'secondary' | 'outline' =>
    value === 'active' ? 'success' : value === 'disabled' ? 'secondary' : 'outline'

  const columns: Column<HsCode>[] = [
    {
      key: 'code',
      title: t('customs.field.code'),
      mobile: 'title',
      render: (r) => <span className="font-mono text-sm tabular-nums">{r.code}</span>,
    },
    {
      key: 'descEn',
      title: t('customs.field.descEn'),
      mobile: 'sub',
    },
    {
      key: 'parentCode',
      title: t('customs.field.parentCode'),
      render: (r) =>
        r.parentCode ? (
          <span className="font-mono text-sm tabular-nums">{r.parentCode}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'dutyDefaultBp',
      title: t('customs.field.duty'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{percent(r.dutyDefaultBp)}</span>,
    },
    {
      key: 'restricted',
      title: t('customs.field.restricted'),
      render: (r) =>
        r.restricted ? (
          <Badge variant="warning">{t('customs.restricted.yes')}</Badge>
        ) : (
          <Badge variant="secondary">{t('customs.restricted.no')}</Badge>
        ),
    },
    {
      key: 'status',
      title: t('customs.field.status'),
      render: (r) => <Badge variant={statusVariant(r.status)}>{statusLabel(r.status)}</Badge>,
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title={t('customs.menu')}
        description={t('customs.description')}
        actions={
          <Can perm="customs:edit">
            <Button className="h-11 md:h-9" onClick={() => openForm(null)}>
              <Plus aria-hidden="true" />
              {t('customs.action.add')}
            </Button>
          </Can>
        }
      />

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
        <Input
          className="h-11 md:h-9 md:w-64"
          value={draft.keyword ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, keyword: e.target.value }))}
          placeholder={t('customs.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
      </FilterBar>

      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="customs-hs-code-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('customs.empty')}
        rowActions={(r) => (
          <Can perm="customs:edit">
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
        )}
      />

      <HsCodeFormDialog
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

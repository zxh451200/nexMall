import { useState } from 'react'
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { usePermission } from '@/framework/auth/usePermission'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { FilterBar } from '@/framework/components/FilterBar'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { useDeleteCatalogs, useCatalogList, useReindexSearch, type Catalog, type CatalogQuery } from './api'
import { CatalogFormDialog } from './CatalogFormDialog'

export default function CatalogPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { isSuper } = usePermission()
  const [draft, setDraft] = useState<CatalogQuery>({})
  const [filters, setFilters] = useState<CatalogQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useCatalogList({ ...filters, page, pageSize })
  const remove = useDeleteCatalogs()
  const reindex = useReindexSearch()
  const [selected, setSelected] = useState<string[]>([])
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const onReindex = async () => {
    if (!(await confirm({ description: t('catalog.reindexConfirm') }))) return
    try {
      const res = await reindex.mutateAsync()
      toast.success(t('catalog.reindexDone', { count: res.indexed }))
    } catch {
      toast.error(t('catalog.reindexFailed'))
    }
  }

  const openForm = (row: Catalog | null) => {
    setEditingId(row?.id ?? null)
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

  const columns: Column<Catalog>[] = [
    {
      key: 'title',
      title: t('catalog.field.title'),
      mobile: 'title',
    },
    {
      key: 'status',
      title: t('catalog.field.status'),
      mobile: 'sub',
    },
    {
      key: 'categoryId',
      title: t('catalog.field.categoryId'),
    },
    {
      key: 'cover',
      title: t('catalog.field.cover'),
      render: (r) =>
        r.cover[0] ? (
          <img src={r.cover[0].url} alt={r.cover[0].name} className="size-10 rounded-md border border-border object-cover" />
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'baseAmount',
      title: t('catalog.field.baseAmount'),
    },
    {
      key: 'currency',
      title: t('catalog.field.currency'),
    },
  ]

  return (
    <PageContainer>
      <PageHeader
        title={t('catalog.menu')}
        description={t('catalog.description')}
        actions={
          <>
            {isSuper ? (
              <Button variant="outline" onClick={onReindex} disabled={reindex.isPending}>
                <RefreshCw aria-hidden="true" className={reindex.isPending ? 'animate-spin' : undefined} />
                {t('catalog.action.reindex')}
              </Button>
            ) : null}
            <Can perm="catalog:edit">
              <Button onClick={() => openForm(null)}>
                <Plus aria-hidden="true" />
                {t('catalog.action.add')}
              </Button>
            </Can>
          </>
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
          className="md:w-56"
          value={draft.keyword ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, keyword: e.target.value }))}
          placeholder={t('catalog.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
      </FilterBar>

      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="catalog-list"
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
          <Can perm="catalog:delete">
            <Button variant="destructive" size="sm" onClick={() => onDelete(ids)}>
              <Trash2 aria-hidden="true" />
              {t('common.delete')}
            </Button>
          </Can>
        )}
        emptyText={t('catalog.empty')}
        rowActions={(r) => (
          <>
            <Can perm="catalog:edit">
              <Button variant="ghost" size="icon" aria-label={t('common.edit')} onClick={() => openForm(r)}>
                <Pencil aria-hidden="true" />
              </Button>
            </Can>
            <Can perm="catalog:delete">
              <Button variant="ghost" size="icon" className="text-destructive" aria-label={t('common.delete')} onClick={() => onDelete([r.id])}>
                <Trash2 aria-hidden="true" />
              </Button>
            </Can>
          </>
        )}
      />

      <CatalogFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingId(null)
        }}
        editingId={editingId}
      />
    </PageContainer>
  )
}

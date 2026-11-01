import { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { FilterBar } from '@/framework/components/FilterBar'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { useArticleList, useDeleteArticle, type Article, type ArticleQuery } from './api'
import { formatDateTime } from './format'

export interface ArticlesPanelProps {
  onEdit: (article: Article) => void
}

export function ArticlesPanel({ onEdit }: ArticlesPanelProps) {
  const { t, i18n } = useTranslation()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<ArticleQuery>({})
  const [filters, setFilters] = useState<ArticleQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useArticleList({ ...filters, page, pageSize })
  const remove = useDeleteArticle()

  const statusLabel = (value: string) => t(`content.articleStatus.${value}`, { defaultValue: value })
  const titleOf = (row: Article) => {
    const lang = row.langs?.find((l) => l.lang === 'zh-CN') ?? row.langs?.[0]
    return lang?.title?.trim() || row.slug
  }

  const onDelete = async (row: Article) => {
    if (!(await confirm({ destructive: true, description: t('content.article.deleteConfirm') }))) return
    try {
      await remove.mutateAsync(row.id)
      toast.success(t('common.operateSuccess'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  const columns: Column<Article>[] = [
    {
      key: 'title',
      title: t('content.field.title'),
      mobile: 'title',
      render: (r) => <span className="font-medium">{titleOf(r)}</span>,
    },
    {
      key: 'slug',
      title: t('content.field.slug'),
      mobile: 'sub',
      render: (r) => <span className="font-mono text-sm">{r.slug}</span>,
    },
    {
      key: 'status',
      title: t('content.field.status'),
      render: (r) => (
        <Badge variant={r.status === 'published' ? 'success' : r.status === 'draft' ? 'secondary' : 'outline'}>
          {statusLabel(r.status)}
        </Badge>
      ),
    },
    {
      key: 'updatedAt',
      title: t('common.updatedAt'),
      render: (r) => (
        <span className="text-sm text-muted-foreground">
          {r.updatedAt ? formatDateTime(r.updatedAt, i18n.language) : '-'}
        </span>
      ),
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
        <Input
          className="h-11 md:h-9 md:w-64"
          value={draft.keyword ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, keyword: e.target.value }))}
          placeholder={t('content.article.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
      </FilterBar>

      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="content-article-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('content.article.empty')}
        rowActions={(r) => (
          <>
            <Can perm="content:edit">
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 md:h-9 md:w-9"
                aria-label={t('common.edit')}
                onClick={() => onEdit(r)}
              >
                <Pencil aria-hidden="true" />
              </Button>
            </Can>
            <Can perm="content:edit">
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-destructive md:h-9 md:w-9"
                aria-label={t('common.delete')}
                onClick={() => onDelete(r)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </Can>
          </>
        )}
      />
    </div>
  )
}

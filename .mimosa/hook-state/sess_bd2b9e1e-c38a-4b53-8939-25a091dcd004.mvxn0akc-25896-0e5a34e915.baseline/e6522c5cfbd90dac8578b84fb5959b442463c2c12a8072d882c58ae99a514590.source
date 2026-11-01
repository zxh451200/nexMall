import { useState } from 'react'
import { Eye, EyeOff, Trash2 } from 'lucide-react'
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
import {
  useDeleteReview,
  useReviewList,
  useSetReviewStatus,
  type Review,
  type ReviewQuery,
  type ReviewStatus,
} from './api'

const STATUSES: ReviewStatus[] = ['published', 'hidden']

export default function ReviewPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<ReviewQuery>({})
  const [filters, setFilters] = useState<ReviewQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useReviewList({ ...filters, page, pageSize })
  const setStatus = useSetReviewStatus()
  const remove = useDeleteReview()

  const statusLabel = (value: string) => t(`review.status.${value}`, { defaultValue: value })

  const onToggle = async (row: Review) => {
    const next: ReviewStatus = row.status === 'published' ? 'hidden' : 'published'
    try {
      await setStatus.mutateAsync({ id: row.id, status: next })
      toast.success(t('common.operateSuccess'))
    } catch {
      toast.error(t('common.operateFailed'))
    }
  }

  const onDelete = async (row: Review) => {
    if (!(await confirm({ destructive: true, description: t('common.deleteConfirm') }))) return
    try {
      await remove.mutateAsync(row.id)
      toast.success(t('common.operateSuccess'))
    } catch {
      toast.error(t('common.operateFailed'))
    }
  }

  const columns: Column<Review>[] = [
    {
      key: 'rating',
      title: t('review.field.rating'),
      render: (r) => (
        <span className="whitespace-nowrap text-amber-500" aria-label={String(r.rating)}>
          {'★'.repeat(r.rating)}
          {'☆'.repeat(5 - r.rating)}
        </span>
      ),
    },
    {
      key: 'content',
      title: t('review.field.content'),
      mobile: 'title',
      render: (r) => (
        <span className="line-clamp-2 max-w-md whitespace-pre-wrap">{r.content || '—'}</span>
      ),
    },
    {
      key: 'authorName',
      title: t('review.field.author'),
      mobile: 'sub',
    },
    {
      key: 'productId',
      title: t('review.field.product'),
      render: (r) => <span className="tabular-nums">{r.productId}</span>,
    },
    {
      key: 'status',
      title: t('review.field.status'),
      render: (r) => (
        <Badge variant={r.status === 'published' ? 'success' : 'secondary'}>
          {statusLabel(r.status)}
        </Badge>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader title={t('review.menu')} description={t('review.description')} />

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
          className="h-11 md:h-9 md:w-56"
          value={draft.productId ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, productId: e.target.value || undefined }))}
          placeholder={t('review.searchPlaceholder')}
          aria-label={t('review.field.product')}
        />
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-base md:h-9 md:text-sm"
          value={draft.status ?? ''}
          onChange={(e) =>
            setDraft((d) => ({ ...d, status: (e.target.value || undefined) as ReviewQuery['status'] }))
          }
          aria-label={t('review.field.status')}
        >
          <option value="">{t('review.filter.allStatus')}</option>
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
        columnSettingsKey="review-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('review.empty')}
        rowActions={(r) => (
          <>
            <Can perm="review:edit">
              {r.status === 'published' ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 md:h-9 md:w-9"
                  aria-label={t('review.action.hide')}
                  onClick={() => void onToggle(r)}
                >
                  <EyeOff aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-11 w-11 md:h-9 md:w-9"
                  aria-label={t('review.action.show')}
                  onClick={() => void onToggle(r)}
                >
                  <Eye aria-hidden="true" />
                </Button>
              )}
            </Can>
            <Can perm="review:edit">
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-destructive md:h-9 md:w-9"
                aria-label={t('common.delete')}
                onClick={() => void onDelete(r)}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </Can>
          </>
        )}
      />
    </PageContainer>
  )
}

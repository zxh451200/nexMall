import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { useBannerList, useDeleteBanner, type Banner } from './api'
import { formatDateTime } from './format'

export interface BannersPanelProps {
  onEdit: (banner: Banner) => void
}

export function BannersPanel({ onEdit }: BannersPanelProps) {
  const { t, i18n } = useTranslation()
  const confirm = useConfirm()
  const { data, isLoading } = useBannerList()
  const remove = useDeleteBanner()

  const statusLabel = (value: string) => t(`content.bannerStatus.${value}`, { defaultValue: value })
  const rows = [...(data ?? [])].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))

  const onDelete = async (row: Banner) => {
    if (!(await confirm({ destructive: true, description: t('content.banner.deleteConfirm') }))) return
    try {
      await remove.mutateAsync(row.id)
      toast.success(t('common.operateSuccess'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  const columns: Column<Banner>[] = [
    { key: 'title', title: t('content.field.title'), mobile: 'title' },
    {
      key: 'marketCode',
      title: t('content.field.marketCode'),
      mobile: 'sub',
      render: (r) => <span className="font-mono text-sm">{r.marketCode}</span>,
    },
    {
      key: 'image',
      title: t('content.field.image'),
      render: (r) =>
        r.image ? (
          <img
            src={r.image}
            alt={r.title}
            className="h-10 w-20 rounded-md border border-border object-cover"
          />
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'link',
      title: t('content.field.link'),
      render: (r) =>
        r.link ? (
          <span className="block max-w-48 truncate text-sm text-muted-foreground">{r.link}</span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      key: 'sort',
      title: t('content.field.sort'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{r.sort}</span>,
    },
    {
      key: 'status',
      title: t('content.field.status'),
      render: (r) => (
        <Badge variant={r.status === 'active' ? 'success' : r.status === 'disabled' ? 'secondary' : 'outline'}>
          {statusLabel(r.status)}
        </Badge>
      ),
    },
    {
      key: 'startAt',
      title: t('content.field.period'),
      mobile: 'hidden',
      render: (r) => (
        <span className="text-sm text-muted-foreground">
          {formatDateTime(r.startAt, i18n.language)} ~ {formatDateTime(r.endAt, i18n.language)}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={rows}
      rowKey="id"
      loading={isLoading}
      columnSettingsKey="content-banner-list"
      pagination={false}
      emptyText={t('content.banner.empty')}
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
  )
}

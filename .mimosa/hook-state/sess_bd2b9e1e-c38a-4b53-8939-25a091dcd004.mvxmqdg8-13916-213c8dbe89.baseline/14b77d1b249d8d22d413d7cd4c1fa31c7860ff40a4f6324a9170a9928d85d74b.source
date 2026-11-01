import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { Button } from '@/framework/ui/button'
import { useDeleteLegalDoc, useLegalDocList, type LegalDoc } from './api'
import { formatDateTime } from './format'

export function LegalPanel() {
  const { t, i18n } = useTranslation()
  const confirm = useConfirm()
  const { data, isLoading } = useLegalDocList()
  const remove = useDeleteLegalDoc()

  const typeLabel = (value: string) => t(`content.legalType.${value}`, { defaultValue: value })

  const onDelete = async (row: LegalDoc) => {
    if (!(await confirm({ destructive: true, description: t('content.legal.deleteConfirm') }))) return
    try {
      await remove.mutateAsync(row.id)
      toast.success(t('common.operateSuccess'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  const columns: Column<LegalDoc>[] = [
    {
      key: 'market',
      title: t('content.field.market'),
      mobile: 'title',
      render: (r) => <span className="font-mono text-sm">{r.market}</span>,
    },
    {
      key: 'type',
      title: t('content.field.legalType'),
      mobile: 'sub',
      render: (r) => typeLabel(r.type),
    },
    {
      key: 'lang',
      title: t('content.field.lang'),
      render: (r) => <span className="font-mono text-sm">{r.lang}</span>,
    },
    {
      key: 'version',
      title: t('content.field.version'),
      render: (r) => <span className="tabular-nums">{r.version}</span>,
    },
    {
      key: 'effectiveAt',
      title: t('content.field.effectiveAt'),
      render: (r) => (
        <span className="text-sm text-muted-foreground">
          {r.effectiveAt ? formatDateTime(r.effectiveAt, i18n.language) : '-'}
        </span>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={data ?? []}
      rowKey="id"
      loading={isLoading}
      columnSettingsKey="content-legal-list"
      pagination={false}
      emptyText={t('content.legal.empty')}
      rowActions={(r) => (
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
      )}
    />
  )
}

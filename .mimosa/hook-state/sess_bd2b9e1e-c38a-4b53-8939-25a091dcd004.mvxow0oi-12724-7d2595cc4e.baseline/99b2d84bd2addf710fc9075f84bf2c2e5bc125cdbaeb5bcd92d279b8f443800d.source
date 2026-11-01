import { useState } from 'react'
import { Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { Button } from '@/framework/ui/button'
import {
  downloadNewsletterSubscribersCSV,
  useNewsletterSubscribers,
  type NewsletterSubscriber,
} from './api'
import { formatDateTime } from './format'

export function NewsletterPanel() {
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useNewsletterSubscribers(page, pageSize)

  const onExport = async () => {
    try {
      await downloadNewsletterSubscribersCSV()
      toast.success(t('content.newsletter.exportDone'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  const columns: Column<NewsletterSubscriber>[] = [
    {
      key: 'email',
      title: t('content.field.email'),
      mobile: 'title',
      render: (r) => <span className="font-mono text-sm">{r.email}</span>,
    },
    {
      key: 'market',
      title: t('content.field.market'),
      render: (r) => (r.market ? <span className="font-mono text-sm">{r.market}</span> : '-'),
    },
    {
      key: 'locale',
      title: t('content.field.locale'),
      render: (r) => (r.locale ? <span className="font-mono text-sm">{r.locale}</span> : '-'),
    },
    {
      key: 'source',
      title: t('content.field.source'),
      render: (r) => (r.source ? <span className="font-mono text-sm">{r.source}</span> : '-'),
    },
    {
      key: 'createdAt',
      title: t('content.field.createdAt'),
      render: (r) => (
        <span className="text-sm text-muted-foreground">{formatDateTime(r.createdAt, i18n.language)}</span>
      ),
    },
  ]

  return (
    <>
      <div className="mb-3 flex items-center justify-end">
        <Button variant="outline" className="h-11 md:h-9" onClick={() => void onExport()}>
          <Download aria-hidden="true" />
          {t('content.newsletter.export')}
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="content-newsletter-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('content.newsletter.empty')}
      />
    </>
  )
}

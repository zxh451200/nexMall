import { useTranslation } from 'react-i18next'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { useMarketList, type Market } from './api'

export default function PricingPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useMarketList()

  const columns: Column<Market>[] = [
    { key: 'code', title: t('pricing.field.code'), mobile: 'title' },
    { key: 'name', title: t('pricing.field.name'), mobile: 'sub' },
    { key: 'baseCurrency', title: t('pricing.field.currency') },
    {
      key: 'priceDisplay',
      title: t('pricing.field.priceDisplay'),
      render: (r) => (r.priceDisplay === 'tax_inclusive' ? '含税展示' : '不含税展示'),
    },
    { key: 'markupBp', title: t('pricing.field.markupBp'), render: (r) => `${(r.markupBp / 100).toFixed(2)}%` },
    { key: 'roundingStep', title: t('pricing.field.roundingStep') },
    { key: 'timezone', title: t('pricing.field.timezone') },
    { key: 'status', title: t('pricing.field.status') },
  ]

  return (
    <PageContainer>
      <PageHeader title={t('pricing.menu')} description={t('pricing.description')} />
      <DataTable
        columns={columns}
        data={data ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="pricing-list"
        pagination={false}
        emptyText={t('pricing.empty')}
      />
    </PageContainer>
  )
}

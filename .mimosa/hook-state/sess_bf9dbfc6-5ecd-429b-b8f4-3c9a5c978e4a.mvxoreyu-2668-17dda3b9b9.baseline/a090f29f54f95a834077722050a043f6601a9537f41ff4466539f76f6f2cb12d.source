import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Can } from '@/framework/auth/Can'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { useCommissionRules, type CommissionRule } from './api'
import { formatBp, formatMoney, currencyExpertOf } from './format'

export interface CommissionRulesPanelProps {
  onEdit: (rule: CommissionRule) => void
}

export function CommissionRulesPanel({ onEdit }: CommissionRulesPanelProps) {
  const { t, i18n } = useTranslation()
  const { data, isLoading } = useCommissionRules()

  const ruleStatusLabel = (value: string) => t(`settlement.ruleStatus.${value}`, { defaultValue: value })

  const columns: Column<CommissionRule>[] = [
    { key: 'categoryId', title: t('settlement.field.categoryId'), mobile: 'title' },
    {
      key: 'rateBp',
      title: t('settlement.field.rate'),
      align: 'end',
      render: (r) => <span className="tabular-nums">{formatBp(r.rateBp, i18n.language)}</span>,
    },
    {
      key: 'fixedMinor',
      title: t('settlement.field.fixedCommission'),
      align: 'end',
      render: (r) => (
        <span className="tabular-nums">
          {formatMoney(r.fixedMinor, r.currency, currencyExpertOf(r.currency), i18n.language)}
        </span>
      ),
    },
    {
      key: 'currency',
      title: t('settlement.field.currency'),
      render: (r) => <span className="font-mono text-sm">{r.currency}</span>,
    },
    {
      key: 'status',
      title: t('settlement.field.status'),
      render: (r) => (
        <Badge variant={r.status === 'active' ? 'success' : r.status === 'disabled' ? 'secondary' : 'outline'}>
          {ruleStatusLabel(r.status)}
        </Badge>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={data ?? []}
      rowKey="id"
      loading={isLoading}
      columnSettingsKey="settlement-commission-rules"
      pagination={false}
      emptyText={t('settlement.rule.empty')}
      rowActions={(r) => (
        <Can perm="settlement:edit">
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
      )}
    />
  )
}

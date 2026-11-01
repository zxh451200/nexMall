import { useState } from 'react'
import { ShieldBan, ShieldCheck } from 'lucide-react'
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
  useMemberList,
  useSetMemberStatus,
  type MallMember,
  type MemberQuery,
  type MemberStatus,
} from './api'

const STATUSES: MemberStatus[] = ['active', 'disabled']

export default function MemberPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<MemberQuery>({})
  const [filters, setFilters] = useState<MemberQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = useMemberList({ ...filters, page, pageSize })
  const setStatus = useSetMemberStatus()

  const statusLabel = (value: string) => t(`member.status.${value}`, { defaultValue: value })

  const onToggle = async (row: MallMember) => {
    const next: MemberStatus = row.status === 'active' ? 'disabled' : 'active'
    const description =
      next === 'disabled'
        ? t('member.confirmDisable', { email: row.email })
        : t('member.confirmEnable', { email: row.email })
    if (!(await confirm({ description }))) return
    try {
      await setStatus.mutateAsync({ id: row.id, status: next })
      toast.success(t('common.operateSuccess'))
    } catch {
      toast.error(t('common.operateFailed'))
    }
  }

  const columns: Column<MallMember>[] = [
    {
      key: 'email',
      title: t('member.field.email'),
      mobile: 'title',
    },
    {
      key: 'nickname',
      title: t('member.field.nickname'),
      mobile: 'sub',
      render: (r) => r.nickname || '—',
    },
    {
      key: 'phone',
      title: t('member.field.phone'),
      render: (r) => r.phone || '—',
    },
    {
      key: 'spendMinor',
      title: t('member.field.spend'),
      render: (r) => <span className="tabular-nums">{(r.spendMinor / 100).toFixed(2)}</span>,
    },
    {
      key: 'emailVerified',
      title: t('member.field.verified'),
      render: (r) =>
        r.emailVerified ? (
          <Badge variant="success">{t('member.verified.yes')}</Badge>
        ) : (
          <Badge variant="secondary">{t('member.verified.no')}</Badge>
        ),
    },
    {
      key: 'status',
      title: t('member.field.status'),
      render: (r) => (
        <Badge variant={r.status === 'active' ? 'success' : 'destructive'}>
          {statusLabel(r.status)}
        </Badge>
      ),
    },
  ]

  return (
    <PageContainer>
      <PageHeader title={t('member.menu')} description={t('member.description')} />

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
          value={draft.keyword ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, keyword: e.target.value || undefined }))}
          placeholder={t('member.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-base md:h-9 md:text-sm"
          value={draft.status ?? ''}
          onChange={(e) =>
            setDraft((d) => ({ ...d, status: (e.target.value || undefined) as MemberQuery['status'] }))
          }
          aria-label={t('member.field.status')}
        >
          <option value="">{t('member.filter.allStatus')}</option>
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
        columnSettingsKey="mall-member-list"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('member.empty')}
        rowActions={(r) => (
          <Can perm="member:edit">
            {r.status === 'active' ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-destructive md:h-9 md:w-9"
                aria-label={t('member.action.disable')}
                onClick={() => void onToggle(r)}
              >
                <ShieldBan aria-hidden="true" />
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 md:h-9 md:w-9"
                aria-label={t('member.action.enable')}
                onClick={() => void onToggle(r)}
              >
                <ShieldCheck aria-hidden="true" />
              </Button>
            )}
          </Can>
        )}
      />
    </PageContainer>
  )
}

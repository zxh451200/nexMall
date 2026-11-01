import { useState } from 'react'
import { Pencil, Plus, Trash2, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { FilterBar } from '@/framework/components/FilterBar'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Checkbox } from '@/framework/ui/checkbox'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/framework/ui/tabs'
import { Textarea } from '@/framework/ui/textarea'
import {
  useClosePaymentOrder,
  useDeletePaymentChannel,
  usePaymentCallbacks,
  usePaymentChannels,
  usePaymentOrders,
  usePaymentProviders,
  usePaymentRefunds,
  useSavePaymentChannel,
  type PaymentCallback,
  type PaymentCallbackQuery,
  type PaymentChannel,
  type PaymentChannelForm,
  type PaymentOrder,
  type PaymentOrderQuery,
  type PaymentRefund,
  type PaymentRefundQuery,
} from './api'

const ORDER_STATUSES = ['pending', 'paid', 'failed', 'closed', 'refunding', 'partially_refunded', 'refunded'] as const
const REFUND_STATUSES = ['pending', 'succeeded', 'failed'] as const

export default function PaymentPage() {
  const { t } = useTranslation()
  return (
    <PageContainer>
      <PageHeader title={t('payment.menu')} description={t('payment.description')} />
      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">{t('payment.tab.orders')}</TabsTrigger>
          <TabsTrigger value="channels">{t('payment.tab.channels')}</TabsTrigger>
          <TabsTrigger value="refunds">{t('payment.tab.refunds')}</TabsTrigger>
          <TabsTrigger value="callbacks">{t('payment.tab.callbacks')}</TabsTrigger>
        </TabsList>
        <TabsContent value="orders">
          <OrdersTab />
        </TabsContent>
        <TabsContent value="channels">
          <ChannelsTab />
        </TabsContent>
        <TabsContent value="refunds">
          <RefundsTab />
        </TabsContent>
        <TabsContent value="callbacks">
          <CallbacksTab />
        </TabsContent>
      </Tabs>
    </PageContainer>
  )
}

function OrdersTab() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const [draft, setDraft] = useState<PaymentOrderQuery>({})
  const [filters, setFilters] = useState<PaymentOrderQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = usePaymentOrders({ ...filters, page, pageSize })
  const close = useClosePaymentOrder()

  const onClose = async (row: PaymentOrder) => {
    if (!(await confirm({ description: t('payment.closeConfirm', { no: row.paymentNo }) }))) return
    try {
      await close.mutateAsync(row.paymentNo)
      toast.success(t('common.operateSuccess'))
    } catch {
      toast.error(t('common.operateFailed'))
    }
  }

  const statusVariant = (status: string): 'success' | 'secondary' | 'destructive' | 'outline' => {
    if (status === 'paid') return 'success'
    if (status === 'pending') return 'outline'
    if (status === 'failed' || status === 'closed') return 'destructive'
    return 'secondary'
  }

  const columns: Column<PaymentOrder>[] = [
    { key: 'paymentNo', title: t('payment.field.paymentNo'), mobile: 'title' },
    { key: 'subject', title: t('payment.field.subject'), mobile: 'sub' },
    {
      key: 'bizNo',
      title: t('payment.field.bizNo'),
      render: (r) => (
        <span className="tabular-nums">
          {r.bizType}/{r.bizNo}
        </span>
      ),
    },
    {
      key: 'amountMinor',
      title: t('payment.field.amount'),
      render: (r) => (
        <span className="tabular-nums">
          {(r.amountMinor / 100).toFixed(2)} {r.currency}
        </span>
      ),
    },
    { key: 'channel', title: t('payment.field.channel') },
    {
      key: 'status',
      title: t('payment.field.status'),
      render: (r) => (
        <Badge variant={statusVariant(r.status)}>
          {t(`payment.status.${r.status}`, { defaultValue: r.status })}
        </Badge>
      ),
    },
  ]

  return (
    <>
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
          placeholder={t('payment.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-base md:h-9 md:text-sm"
          value={draft.status ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value || undefined }))}
          aria-label={t('payment.field.status')}
        >
          <option value="">{t('payment.filter.allStatus')}</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`payment.status.${value}`, { defaultValue: value })}
            </option>
          ))}
        </select>
      </FilterBar>
      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="payment-orders"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('payment.empty.orders')}
        rowActions={(r) => (
          <Can perm="payment:edit">
            {r.status === 'pending' ? (
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 text-destructive md:h-9 md:w-9"
                aria-label={t('payment.action.close')}
                onClick={() => void onClose(r)}
              >
                <XCircle aria-hidden="true" />
              </Button>
            ) : null}
          </Can>
        )}
      />
    </>
  )
}

function ChannelsTab() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { data, isLoading } = usePaymentChannels()
  const { data: providers } = usePaymentProviders()
  const save = useSavePaymentChannel()
  const remove = useDeletePaymentChannel()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<PaymentChannel | null>(null)

  const [form, setForm] = useState<PaymentChannelForm>({ code: '', name: '', enabled: true, sort: 0, config: {} })
  const [configText, setConfigText] = useState('{}')

  const openForm = (row: PaymentChannel | null) => {
    setEditing(row)
    if (row) {
      setForm({ code: row.code, name: row.name, enabled: row.enabled, sort: row.sort, config: {} })
    } else {
      setForm({ code: '', name: '', enabled: true, sort: 0, config: {} })
    }
    setConfigText('{}')
    setOpen(true)
  }

  const submit = async () => {
    let config: Record<string, string> = {}
    try {
      const parsed = JSON.parse(configText || '{}') as Record<string, unknown>
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') config[k] = v
      }
    } catch {
      toast.error(t('payment.configInvalid'))
      return
    }
    try {
      await save.mutateAsync({
        id: editing?.id,
        data: { ...form, code: form.code.trim(), name: form.name.trim(), config },
      })
      toast.success(t('common.operateSuccess'))
      setOpen(false)
    } catch {
      toast.error(t('common.operateFailed'))
    }
  }

  const onDelete = async (row: PaymentChannel) => {
    if (!(await confirm({ destructive: true, description: t('payment.deleteChannelConfirm', { name: row.name }) }))) return
    try {
      await remove.mutateAsync(row.id)
      toast.success(t('common.operateSuccess'))
    } catch {
      toast.error(t('common.operateFailed'))
    }
  }

  const columns: Column<PaymentChannel>[] = [
    { key: 'code', title: t('payment.field.code'), mobile: 'title' },
    { key: 'name', title: t('payment.field.name'), mobile: 'sub' },
    {
      key: 'enabled',
      title: t('payment.field.enabled'),
      render: (r) =>
        r.enabled ? (
          <Badge variant="success">{t('payment.enabled.yes')}</Badge>
        ) : (
          <Badge variant="secondary">{t('payment.enabled.no')}</Badge>
        ),
    },
    { key: 'sort', title: t('payment.field.sort'), render: (r) => <span className="tabular-nums">{r.sort}</span> },
    {
      key: 'hasConfig',
      title: t('payment.field.hasConfig'),
      render: (r) => (r.hasConfig ? t('payment.enabled.yes') : '—'),
    },
  ]

  return (
    <>
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <p className="text-sm text-muted-foreground">
          {t('payment.providersHint')}：{(providers ?? []).join(' / ') || '—'}
        </p>
        <Can perm="payment:channel">
          <Button className="h-11 md:h-9" onClick={() => openForm(null)}>
            <Plus aria-hidden="true" />
            {t('payment.action.addChannel')}
          </Button>
        </Can>
      </div>
      <DataTable
        columns={columns}
        data={data ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="payment-channels"
        emptyText={t('payment.empty.channels')}
        rowActions={(r) => (
          <Can perm="payment:channel">
            <Button
              variant="ghost"
              size="icon"
              className="h-11 w-11 md:h-9 md:w-9"
              aria-label={t('common.edit')}
              onClick={() => openForm(r)}
            >
              <Pencil aria-hidden="true" />
            </Button>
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
        )}
      />

      <ResponsiveDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? t('payment.dialog.editChannel') : t('payment.dialog.addChannel')}
      >
        <div className="grid gap-4 py-2">
          <div className="grid gap-2">
            <Label htmlFor="payment-channel-code">{t('payment.field.code')}</Label>
            <Input
              id="payment-channel-code"
              value={form.code}
              disabled={Boolean(editing)}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              placeholder="mock / wechat / stripe"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="payment-channel-name">{t('payment.field.name')}</Label>
            <Input
              id="payment-channel-name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="payment-channel-enabled"
              checked={form.enabled}
              onCheckedChange={(v) => setForm((f) => ({ ...f, enabled: v === true }))}
            />
            <Label htmlFor="payment-channel-enabled">{t('payment.field.enabled')}</Label>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="payment-channel-sort">{t('payment.field.sort')}</Label>
            <Input
              id="payment-channel-sort"
              type="number"
              value={form.sort}
              onChange={(e) => setForm((f) => ({ ...f, sort: Number(e.target.value) || 0 }))}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="payment-channel-config">{t('payment.field.config')}</Label>
            <Textarea
              id="payment-channel-config"
              className="font-mono"
              rows={5}
              value={configText}
              onChange={(e) => setConfigText(e.target.value)}
              placeholder='{"app_id":"...","secret":"..."}'
            />
            <p className="text-xs text-muted-foreground">{t('payment.configHint')}</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="h-11 md:h-9" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button className="h-11 md:h-9" disabled={save.isPending} onClick={() => void submit()}>
              {t('common.save')}
            </Button>
          </div>
        </div>
      </ResponsiveDialog>
    </>
  )
}

function RefundsTab() {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<PaymentRefundQuery>({})
  const [filters, setFilters] = useState<PaymentRefundQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = usePaymentRefunds({ ...filters, page, pageSize })

  const columns: Column<PaymentRefund>[] = [
    { key: 'refundNo', title: t('payment.field.refundNo'), mobile: 'title' },
    { key: 'paymentNo', title: t('payment.field.paymentNo'), mobile: 'sub' },
    {
      key: 'amountMinor',
      title: t('payment.field.amount'),
      render: (r) => (
        <span className="tabular-nums">
          {(r.amountMinor / 100).toFixed(2)} {r.currency}
        </span>
      ),
    },
    {
      key: 'status',
      title: t('payment.field.status'),
      render: (r) => (
        <Badge variant={r.status === 'succeeded' ? 'success' : r.status === 'failed' ? 'destructive' : 'outline'}>
          {t(`payment.refundStatus.${r.status}`, { defaultValue: r.status })}
        </Badge>
      ),
    },
    { key: 'reason', title: t('payment.field.reason'), render: (r) => r.reason || '—' },
    { key: 'operator', title: t('payment.field.operator'), render: (r) => r.operator || '—' },
  ]

  return (
    <>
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
          placeholder={t('payment.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
        <select
          className="h-11 rounded-md border border-input bg-background px-3 text-base md:h-9 md:text-sm"
          value={draft.status ?? ''}
          onChange={(e) => setDraft((d) => ({ ...d, status: e.target.value || undefined }))}
          aria-label={t('payment.field.status')}
        >
          <option value="">{t('payment.filter.allStatus')}</option>
          {REFUND_STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`payment.refundStatus.${value}`, { defaultValue: value })}
            </option>
          ))}
        </select>
      </FilterBar>
      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="payment-refunds"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('payment.empty.refunds')}
      />
    </>
  )
}

function CallbacksTab() {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<PaymentCallbackQuery>({})
  const [filters, setFilters] = useState<PaymentCallbackQuery>({})
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const { data, isLoading } = usePaymentCallbacks({ ...filters, page, pageSize })

  const columns: Column<PaymentCallback>[] = [
    { key: 'channel', title: t('payment.field.channel'), mobile: 'title' },
    { key: 'paymentNo', title: t('payment.field.paymentNo'), mobile: 'sub' },
    {
      key: 'ok',
      title: t('payment.field.ok'),
      render: (r) =>
        r.ok ? (
          <Badge variant="success">{t('payment.callback.ok')}</Badge>
        ) : (
          <Badge variant="destructive">{t('payment.callback.failed')}</Badge>
        ),
    },
    { key: 'result', title: t('payment.field.result') },
  ]

  return (
    <>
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
          placeholder={t('payment.searchPlaceholder')}
          aria-label={t('common.keyword')}
        />
      </FilterBar>
      <DataTable
        columns={columns}
        data={data?.list ?? []}
        rowKey="id"
        loading={isLoading}
        columnSettingsKey="payment-callbacks"
        pagination={{
          page,
          pageSize,
          total: data?.total ?? 0,
          onChange: (p, s) => {
            setPage(p)
            setPageSize(s)
          },
        }}
        emptyText={t('payment.empty.callbacks')}
      />
    </>
  )
}

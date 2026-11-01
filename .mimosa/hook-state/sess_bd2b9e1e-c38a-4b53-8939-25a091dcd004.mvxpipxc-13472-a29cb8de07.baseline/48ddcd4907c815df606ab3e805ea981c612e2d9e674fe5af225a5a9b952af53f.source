import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Can } from '@/framework/auth/Can'
import { useConfirm } from '@/framework/components/ConfirmDialog'
import { DataTable, type Column } from '@/framework/components/DataTable'
import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import {
  useActivities,
  useDeleteFlash,
  useDeleteGroupbuy,
  useFlashList,
  useGroupbuyList,
  useSaveFlash,
  useSaveGroupbuy,
  type Activity,
  type FlashForm,
  type FlashSale,
  type Groupbuy,
  type GroupbuyForm,
} from './api'

type Tab = 'flash' | 'groupbuy'

const emptyFlash = (): FlashForm => ({
  skuId: '',
  title: '',
  priceMinor: 0,
  startAt: '',
  endAt: '',
  quota: 0,
  perOrderLimit: 1,
})

const emptyGroup = (): GroupbuyForm => ({
  skuId: '',
  title: '',
  priceMinor: 0,
  minMembers: 2,
  perOrderLimit: 1,
  startAt: '',
  endAt: '',
  quota: 0,
})

function toIso(value: string): string {
  if (!value) return ''
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '' : d.toISOString()
}

function toLocal(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function money(minor: number, currency: string, expert: number) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / 10 ** expert)
  } catch {
    return `${minor} ${currency}`
  }
}

export default function MarketingPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const [tab, setTab] = useState<Tab>('flash')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const flashes = useFlashList({ page, pageSize })
  const groups = useGroupbuyList({ page, pageSize })
  const saveFlash = useSaveFlash()
  const saveGroup = useSaveGroupbuy()
  const delFlash = useDeleteFlash()
  const delGroup = useDeleteGroupbuy()

  const [flashOpen, setFlashOpen] = useState(false)
  const [flashEditing, setFlashEditing] = useState<FlashSale | null>(null)
  const [flashForm, setFlashForm] = useState<FlashForm>(emptyFlash())

  const [groupOpen, setGroupOpen] = useState(false)
  const [groupEditing, setGroupEditing] = useState<Groupbuy | null>(null)
  const [groupForm, setGroupForm] = useState<GroupbuyForm>(emptyGroup())

  const [activityFor, setActivityFor] = useState<Groupbuy | null>(null)
  const activities = useActivities(activityFor?.id ?? null)

  const openFlash = (row: FlashSale | null) => {
    setFlashEditing(row)
    setFlashForm(
      row
        ? {
            skuId: row.skuId,
            title: row.title,
            priceMinor: row.priceMinor,
            startAt: toLocal(row.startAt),
            endAt: toLocal(row.endAt),
            quota: row.quota,
            perOrderLimit: row.perOrderLimit,
          }
        : emptyFlash(),
    )
    setFlashOpen(true)
  }

  const openGroup = (row: Groupbuy | null) => {
    setGroupEditing(row)
    setGroupForm(
      row
        ? {
            skuId: row.skuId,
            title: row.title,
            priceMinor: row.priceMinor,
            minMembers: row.minMembers,
            perOrderLimit: row.perOrderLimit,
            startAt: toLocal(row.startAt),
            endAt: toLocal(row.endAt),
            quota: row.quota,
          }
        : emptyGroup(),
    )
    setGroupOpen(true)
  }

  const submitFlash = async () => {
    const payload = { ...flashForm, startAt: toIso(flashForm.startAt), endAt: toIso(flashForm.endAt) }
    if (!payload.skuId.trim() || payload.priceMinor <= 0 || !payload.startAt || !payload.endAt) {
      toast.error(t('marketing.invalid'))
      return
    }
    try {
      await saveFlash.mutateAsync({ id: flashEditing?.id, data: payload })
      toast.success(t('common.operateSuccess'))
      setFlashOpen(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('common.operateFailed'))
    }
  }

  const submitGroup = async () => {
    const payload = { ...groupForm, startAt: toIso(groupForm.startAt), endAt: toIso(groupForm.endAt) }
    if (!payload.skuId.trim() || payload.priceMinor <= 0 || !payload.startAt || !payload.endAt) {
      toast.error(t('marketing.invalid'))
      return
    }
    try {
      await saveGroup.mutateAsync({ id: groupEditing?.id, data: payload })
      toast.success(t('common.operateSuccess'))
      setGroupOpen(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('common.operateFailed'))
    }
  }

  const flashColumns: Column<FlashSale>[] = [
    { key: 'title', title: t('marketing.field.title'), mobile: 'title' },
    { key: 'skuId', title: t('marketing.field.skuId'), mobile: 'sub' },
    {
      key: 'priceMinor',
      title: t('marketing.field.price'),
      render: (r) => money(r.priceMinor, r.currency, r.currencyExpert),
    },
    {
      key: 'soldQty',
      title: t('marketing.field.sold'),
      render: (r) => (r.quota > 0 ? `${r.soldQty}/${r.quota}` : String(r.soldQty)),
    },
    { key: 'perOrderLimit', title: t('marketing.field.perOrder') },
    { key: 'endAt', title: t('marketing.field.endAt'), render: (r) => new Date(r.endAt).toLocaleString() },
    { key: 'status', title: t('marketing.field.status') },
  ]

  const groupColumns: Column<Groupbuy>[] = [
    { key: 'title', title: t('marketing.field.title'), mobile: 'title' },
    { key: 'skuId', title: t('marketing.field.skuId'), mobile: 'sub' },
    {
      key: 'priceMinor',
      title: t('marketing.field.price'),
      render: (r) => money(r.priceMinor, r.currency, r.currencyExpert),
    },
    { key: 'minMembers', title: t('marketing.field.minMembers') },
    {
      key: 'soldQty',
      title: t('marketing.field.sold'),
      render: (r) => (r.quota > 0 ? `${r.soldQty}/${r.quota}` : String(r.soldQty)),
    },
    { key: 'status', title: t('marketing.field.status') },
  ]

  const activityColumns: Column<Activity>[] = [
    { key: 'id', title: t('marketing.field.activity'), mobile: 'title' },
    { key: 'joined', title: t('marketing.field.progress'), render: (r) => `${r.joined}/${r.target}` },
    { key: 'status', title: t('marketing.field.status') },
    { key: 'expireAt', title: t('marketing.field.expireAt'), render: (r) => new Date(r.expireAt).toLocaleString() },
  ]

  return (
    <PageContainer>
      <PageHeader title={t('marketing.title')} description={t('marketing.description')} />

      <div className="flex flex-wrap gap-2">
        <Button variant={tab === 'flash' ? 'default' : 'outline'} onClick={() => setTab('flash')}>
          {t('marketing.tab.flash')}
        </Button>
        <Button variant={tab === 'groupbuy' ? 'default' : 'outline'} onClick={() => setTab('groupbuy')}>
          {t('marketing.tab.groupbuy')}
        </Button>
      </div>

      {tab === 'flash' ? (
        <>
          <div className="flex justify-end">
            <Can perm="pricing:edit">
              <Button onClick={() => openFlash(null)}>{t('marketing.action.addFlash')}</Button>
            </Can>
          </div>
          <DataTable
            columns={flashColumns}
            data={flashes.data?.list ?? []}
            rowKey="id"
            loading={flashes.isLoading}
            columnSettingsKey="marketing-flash"
            pagination={{
              page,
              pageSize,
              total: flashes.data?.total ?? 0,
              onChange: (p, s) => {
                setPage(p)
                setPageSize(s)
              },
            }}
            rowActions={(r) => (
              <>
                <Can perm="pricing:edit">
                  <Button variant="ghost" size="sm" onClick={() => openFlash(r)}>
                    {t('common.edit')}
                  </Button>
                </Can>
                <Can perm="pricing:delete">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={async () => {
                      if (!(await confirm({ destructive: true, description: t('common.deleteConfirm') }))) return
                      try {
                        await delFlash.mutateAsync(r.id)
                        toast.success(t('common.operateSuccess'))
                      } catch {
                        toast.error(t('common.operateFailed'))
                      }
                    }}
                  >
                    {t('common.delete')}
                  </Button>
                </Can>
              </>
            )}
            emptyText={t('marketing.empty')}
          />
        </>
      ) : (
        <>
          <div className="flex justify-end">
            <Can perm="trade:edit">
              <Button onClick={() => openGroup(null)}>{t('marketing.action.addGroup')}</Button>
            </Can>
          </div>
          <DataTable
            columns={groupColumns}
            data={groups.data?.list ?? []}
            rowKey="id"
            loading={groups.isLoading}
            columnSettingsKey="marketing-groupbuy"
            pagination={{
              page,
              pageSize,
              total: groups.data?.total ?? 0,
              onChange: (p, s) => {
                setPage(p)
                setPageSize(s)
              },
            }}
            rowActions={(r) => (
              <>
                <Can perm="trade:list">
                  <Button variant="ghost" size="sm" onClick={() => setActivityFor(r)}>
                    {t('marketing.action.activities')}
                  </Button>
                </Can>
                <Can perm="trade:edit">
                  <Button variant="ghost" size="sm" onClick={() => openGroup(r)}>
                    {t('common.edit')}
                  </Button>
                </Can>
                <Can perm="trade:edit">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive"
                    onClick={async () => {
                      if (!(await confirm({ destructive: true, description: t('common.deleteConfirm') }))) return
                      try {
                        await delGroup.mutateAsync(r.id)
                        toast.success(t('common.operateSuccess'))
                      } catch {
                        toast.error(t('common.operateFailed'))
                      }
                    }}
                  >
                    {t('common.delete')}
                  </Button>
                </Can>
              </>
            )}
            emptyText={t('marketing.empty')}
          />
        </>
      )}

      <ResponsiveDialog
        open={flashOpen}
        onOpenChange={setFlashOpen}
        title={flashEditing ? t('marketing.action.editFlash') : t('marketing.action.addFlash')}
        footer={
          <Button onClick={() => void submitFlash()} disabled={saveFlash.isPending}>
            {t('common.save')}
          </Button>
        }
      >
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.skuId')}</span>
            <Input value={flashForm.skuId} onChange={(e) => setFlashForm((f) => ({ ...f, skuId: e.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.title')}</span>
            <Input value={flashForm.title} onChange={(e) => setFlashForm((f) => ({ ...f, title: e.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.priceMinor')}</span>
            <Input
              type="number"
              value={flashForm.priceMinor}
              onChange={(e) => setFlashForm((f) => ({ ...f, priceMinor: Number(e.target.value) }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.startAt')}</span>
            <Input
              type="datetime-local"
              value={flashForm.startAt}
              onChange={(e) => setFlashForm((f) => ({ ...f, startAt: e.target.value }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.endAt')}</span>
            <Input
              type="datetime-local"
              value={flashForm.endAt}
              onChange={(e) => setFlashForm((f) => ({ ...f, endAt: e.target.value }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.quota')}</span>
            <Input
              type="number"
              value={flashForm.quota}
              onChange={(e) => setFlashForm((f) => ({ ...f, quota: Number(e.target.value) }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.perOrder')}</span>
            <Input
              type="number"
              value={flashForm.perOrderLimit}
              onChange={(e) => setFlashForm((f) => ({ ...f, perOrderLimit: Number(e.target.value) }))}
            />
          </label>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={groupOpen}
        onOpenChange={setGroupOpen}
        title={groupEditing ? t('marketing.action.editGroup') : t('marketing.action.addGroup')}
        footer={
          <Button onClick={() => void submitGroup()} disabled={saveGroup.isPending}>
            {t('common.save')}
          </Button>
        }
      >
        <div className="grid gap-3">
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.skuId')}</span>
            <Input value={groupForm.skuId} onChange={(e) => setGroupForm((f) => ({ ...f, skuId: e.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.title')}</span>
            <Input value={groupForm.title} onChange={(e) => setGroupForm((f) => ({ ...f, title: e.target.value }))} />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.priceMinor')}</span>
            <Input
              type="number"
              value={groupForm.priceMinor}
              onChange={(e) => setGroupForm((f) => ({ ...f, priceMinor: Number(e.target.value) }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.minMembers')}</span>
            <Input
              type="number"
              value={groupForm.minMembers}
              onChange={(e) => setGroupForm((f) => ({ ...f, minMembers: Number(e.target.value) }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.startAt')}</span>
            <Input
              type="datetime-local"
              value={groupForm.startAt}
              onChange={(e) => setGroupForm((f) => ({ ...f, startAt: e.target.value }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.endAt')}</span>
            <Input
              type="datetime-local"
              value={groupForm.endAt}
              onChange={(e) => setGroupForm((f) => ({ ...f, endAt: e.target.value }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.quota')}</span>
            <Input
              type="number"
              value={groupForm.quota}
              onChange={(e) => setGroupForm((f) => ({ ...f, quota: Number(e.target.value) }))}
            />
          </label>
          <label className="grid gap-1 text-sm">
            <span>{t('marketing.field.perOrder')}</span>
            <Input
              type="number"
              value={groupForm.perOrderLimit}
              onChange={(e) => setGroupForm((f) => ({ ...f, perOrderLimit: Number(e.target.value) }))}
            />
          </label>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={!!activityFor}
        onOpenChange={(open) => {
          if (!open) setActivityFor(null)
        }}
        title={t('marketing.action.activities')}
        size="lg"
      >
        <DataTable
          columns={activityColumns}
          data={activities.data ?? []}
          rowKey="id"
          loading={activities.isLoading}
          pagination={false}
          emptyText={t('marketing.noActivities')}
        />
      </ResponsiveDialog>
    </PageContainer>
  )
}

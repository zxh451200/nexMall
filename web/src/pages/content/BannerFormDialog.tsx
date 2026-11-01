import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FormGrid, FormGridFull, FormLayout } from '@/framework/components/FormLayout'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { useSaveBanner, type Banner, type BannerForm } from './api'
import { fromLocalInput, toLocalInput } from './format'

export interface BannerFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 编辑的 Banner；null / undefined 表示新增。 */
  editing?: Banner | null
}

const STATUSES = ['active', 'disabled'] as const
const FORM_ID = 'content-banner-form'
const MARKET_RE = /^[A-Z0-9-]{2,16}$/

interface FormState {
  marketCode: string
  title: string
  image: string
  link: string
  sort: string
  status: string
  startAt: string
  endAt: string
}

type Errors = Partial<
  Record<'marketCode' | 'title' | 'image' | 'sort' | 'endAt', string>
>

const empty: FormState = {
  marketCode: 'GLOBAL',
  title: '',
  image: '',
  link: '',
  sort: '0',
  status: 'active',
  startAt: '',
  endAt: '',
}

function toState(row: Banner): FormState {
  return {
    marketCode: row.marketCode ?? '',
    title: row.title ?? '',
    image: row.image ?? '',
    link: row.link ?? '',
    sort: String(row.sort ?? 0),
    status: row.status || 'active',
    startAt: toLocalInput(row.startAt),
    endAt: toLocalInput(row.endAt),
  }
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="text-xs text-destructive" role="alert">
      {message}
    </p>
  )
}

export function BannerFormDialog({ open, onOpenChange, editing }: BannerFormDialogProps) {
  const { t } = useTranslation()
  const save = useSaveBanner()
  const isEdit = !!editing
  const [form, setForm] = useState<FormState>(empty)
  const [errors, setErrors] = useState<Errors>({})

  const statusOptions = useMemo(() => {
    const list = new Set<string>(STATUSES)
    if (editing?.status) list.add(editing.status)
    return [...list]
  }, [editing])

  useEffect(() => {
    if (!open) return
    setForm(editing ? toState(editing) : empty)
    setErrors({})
  }, [open, editing])

  const patch = (next: Partial<FormState>) => {
    setForm((cur) => ({ ...cur, ...next }))
    setErrors({})
  }

  const validate = (): Errors => {
    const next: Errors = {}
    const market = form.marketCode.trim().toUpperCase()
    if (!market) next.marketCode = t('content.validation.marketRequired')
    else if (!MARKET_RE.test(market)) next.marketCode = t('content.validation.marketInvalid')
    if (!form.title.trim()) next.title = t('content.validation.titleRequired')
    if (!form.image.trim()) next.image = t('content.validation.imageRequired')
    if (!/^\d+$/.test(form.sort.trim())) next.sort = t('content.validation.sortInvalid')
    const start = fromLocalInput(form.startAt)
    const end = fromLocalInput(form.endAt)
    if (start && end && new Date(end).getTime() <= new Date(start).getTime()) {
      next.endAt = t('content.validation.timeRangeInvalid')
    }
    return next
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate()
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }
    const body: BannerForm = {
      marketCode: form.marketCode.trim().toUpperCase(),
      title: form.title.trim(),
      image: form.image.trim(),
      link: form.link.trim(),
      sort: Number(form.sort.trim()),
      status: form.status,
      startAt: fromLocalInput(form.startAt),
      endAt: fromLocalInput(form.endAt),
    }
    try {
      await save.mutateAsync({ id: editing?.id, data: body })
      toast.success(t('common.operateSuccess'))
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.operateFailed'))
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t('content.banner.edit') : t('content.banner.add')}
      description={t('content.banner.description')}
      size="lg"
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={FORM_ID} className="h-11 md:h-9" disabled={save.isPending}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <FormLayout id={FORM_ID} onSubmit={onSubmit} showRequiredHint>
        <FormGrid cols={2}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-banner-market">{t('content.field.marketCode')}</Label>
            <Input
              id="content-banner-market"
              className="h-11 md:h-9"
              value={form.marketCode}
              onChange={(e) => patch({ marketCode: e.target.value.toUpperCase() })}
              maxLength={16}
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={!!errors.marketCode}
            />
            <p className="text-xs text-muted-foreground">{t('content.hint.marketCode')}</p>
            <FieldError message={errors.marketCode} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-banner-title">{t('content.field.title')}</Label>
            <Input
              id="content-banner-title"
              className="h-11 md:h-9"
              value={form.title}
              onChange={(e) => patch({ title: e.target.value })}
              maxLength={120}
              aria-invalid={!!errors.title}
            />
            <FieldError message={errors.title} />
          </div>
          <FormGridFull>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="content-banner-image">{t('content.field.image')}</Label>
              <Input
                id="content-banner-image"
                className="h-11 md:h-9"
                value={form.image}
                onChange={(e) => patch({ image: e.target.value })}
                placeholder="https://cdn.example.com/banner.jpg"
                spellCheck={false}
                autoComplete="off"
                aria-invalid={!!errors.image}
              />
              <p className="text-xs text-muted-foreground">{t('content.hint.image')}</p>
              <FieldError message={errors.image} />
              {form.image.trim() ? (
                <img
                  src={form.image.trim()}
                  alt={t('content.banner.preview')}
                  className="mt-1 h-24 w-full max-w-sm rounded-md border border-border object-cover"
                />
              ) : null}
            </div>
          </FormGridFull>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-banner-link">{t('content.field.link')}</Label>
            <Input
              id="content-banner-link"
              className="h-11 md:h-9"
              value={form.link}
              onChange={(e) => patch({ link: e.target.value })}
              placeholder="/catalog"
              spellCheck={false}
              autoComplete="off"
            />
            <p className="text-xs text-muted-foreground">{t('content.hint.link')}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-banner-sort">{t('content.field.sort')}</Label>
            <Input
              id="content-banner-sort"
              className="h-11 md:h-9"
              value={form.sort}
              onChange={(e) => patch({ sort: e.target.value })}
              type="number"
              inputMode="numeric"
              step={1}
              min={0}
              aria-invalid={!!errors.sort}
            />
            <p className="text-xs text-muted-foreground">{t('content.hint.sort')}</p>
            <FieldError message={errors.sort} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-banner-status">{t('content.field.status')}</Label>
            <select
              id="content-banner-status"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
              value={form.status}
              onChange={(e) => patch({ status: e.target.value })}
            >
              {statusOptions.map((value) => (
                <option key={value} value={value}>
                  {t(`content.bannerStatus.${value}`, { defaultValue: value })}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="content-banner-start">{t('content.field.startAt')}</Label>
              <Input
                id="content-banner-start"
                className="h-11 md:h-9"
                type="datetime-local"
                value={form.startAt}
                onChange={(e) => patch({ startAt: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">{t('content.hint.startAt')}</p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="content-banner-end">{t('content.field.endAt')}</Label>
              <Input
                id="content-banner-end"
                className="h-11 md:h-9"
                type="datetime-local"
                value={form.endAt}
                onChange={(e) => patch({ endAt: e.target.value })}
                aria-invalid={!!errors.endAt}
              />
              <p className="text-xs text-muted-foreground">{t('content.hint.endAt')}</p>
              <FieldError message={errors.endAt} />
            </div>
          </div>
        </FormGrid>
      </FormLayout>
    </ResponsiveDialog>
  )
}

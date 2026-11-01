import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Uploader } from '@/framework/components/Uploader'
import type { UploadedFile } from '@/framework/upload/types'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { FormGrid, FormLayout, FormSection } from '@/framework/components/FormLayout'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { Textarea } from '@/framework/ui/textarea'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/framework/ui/form'
import {
  useCatalogDetail,
  useSaveCatalog,
  type Catalog,
  type CatalogForm,
  type CatalogSku,
  type CatalogSkuForm,
} from './api'

export interface CatalogFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 编辑的商品 ID；null / undefined 表示新增。 */
  editingId?: string | null
}

interface FormValues {
  title: string
  status: string
  categoryId: string
  cover: UploadedFile[]
  baseAmount: string
  currency: string
  description: string
}

/** 规格行的本地草稿：金额与重量都用字符串承接输入，提交时再转数字。 */
interface SkuRow {
  key: string
  id?: string
  skuCode: string
  title: string
  baseAmount: string
  currency: string
  weightG: string
  qty: string
}

type SkuField = 'skuCode' | 'baseAmount' | 'currency' | 'weightG' | 'qty'
type SkuErrorMap = Record<number, Partial<Record<SkuField, string>>>

const empty: FormValues = {
  title: '',
  status: '',
  categoryId: '',
  cover: [],
  baseAmount: '',
  currency: '',
  description: '',
}

let skuKeySeq = 0
const newSkuKey = () => `sku-${Date.now()}-${++skuKeySeq}`

function emptySkuRow(currency = ''): SkuRow {
  return {
    key: newSkuKey(),
    skuCode: '',
    title: '',
    baseAmount: '',
    currency,
    weightG: '',
    qty: '',
  }
}

function toValues(r: Catalog): FormValues {
  return {
    title: r.title,
    status: r.status,
    categoryId: r.categoryId,
    cover: Array.isArray(r.cover) ? r.cover : [],
    baseAmount: String(r.baseAmount ?? ''),
    currency: r.currency ?? '',
    description: r.description ?? '',
  }
}

function toBody(v: FormValues): CatalogForm {
  return {
    title: v.title.trim(),
    status: v.status.trim(),
    categoryId: v.categoryId.trim(),
    cover: v.cover,
    baseAmount: Math.trunc(Number(v.baseAmount) || 0),
    currency: v.currency.trim(),
    description: v.description.trim(),
  }
}

function toSkuRows(skus: CatalogSku[] | undefined): SkuRow[] {
  if (!skus?.length) return [emptySkuRow()]
  return skus.map((s) => ({
    key: newSkuKey(),
    id: s.id,
    skuCode: s.skuCode ?? '',
    title: s.title ?? '',
    baseAmount: String(s.baseAmount ?? ''),
    currency: s.currency ?? '',
    weightG: String(s.weightG ?? ''),
    // 编辑已有 SKU 时 0 表示不改库存。
    qty: '0',
  }))
}

const SKU_COMPARE_FIELDS = ['id', 'skuCode', 'title', 'baseAmount', 'currency', 'weightG', 'qty'] as const

/** 规格行是否被改过：没改过且商品是单规格时继续不传 skus，交给后端维护默认 SKU。 */
function sameSkuRows(a: SkuRow[], b: SkuRow[]) {
  if (a.length !== b.length) return false
  return a.every((row, i) => SKU_COMPARE_FIELDS.every((f) => row[f] === b[i][f]))
}

function SkuField({
  id,
  label,
  required,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  required?: boolean
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required ? (
          <span className="ms-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function CatalogFormDialog({ open, onOpenChange, editingId }: CatalogFormDialogProps) {
  const { t } = useTranslation()
  const save = useSaveCatalog()
  const detail = useCatalogDetail(open ? (editingId ?? null) : null)
  const record = editingId ? detail.data : undefined
  const detailLoading = !!editingId && !record && detail.isLoading
  const detailFailed = !!editingId && !record && detail.isError
  const ready = !editingId || !!record

  const schema = useMemo(
    () =>
      z.object({
        title: z.string().trim().max(255).min(1, t('catalog.validation.titleRequired')),
        status: z.string().trim().max(255),
        categoryId: z.string().trim().max(255),
        cover: z.array(z.custom<UploadedFile>()),
        baseAmount: z.string().regex(/^-?\d*$/),
        currency: z.string().trim().max(255),
        description: z.string(),
      }),
    [t],
  )

  const form = useForm<FormValues>({ resolver: zodResolver(schema) as never, defaultValues: empty })
  const productCurrency = form.watch('currency').trim().toUpperCase()

  const [skuRows, setSkuRows] = useState<SkuRow[]>(() => [emptySkuRow()])
  const [skuBaseline, setSkuBaseline] = useState<SkuRow[]>(() => [emptySkuRow()])
  const [skuErrors, setSkuErrors] = useState<SkuErrorMap>({})

  useEffect(() => {
    if (!open) return
    if (editingId) {
      if (!record) return
      form.reset(toValues(record))
      const rows = toSkuRows(record.skus)
      setSkuRows(rows)
      setSkuBaseline(rows.map((r) => ({ ...r })))
    } else {
      form.reset(empty)
      const rows = [emptySkuRow()]
      setSkuRows(rows)
      setSkuBaseline(rows.map((r) => ({ ...r })))
    }
    setSkuErrors({})
  }, [open, editingId, record, form])

  const skuDirty = useMemo(() => !sameSkuRows(skuRows, skuBaseline), [skuRows, skuBaseline])
  // 多规格商品不能回退到「后端自动建默认 SKU」，否则会丢规格。
  const mustSubmitSkus = skuDirty || (record?.skus?.length ?? 0) > 1

  const updateSku = (index: number, patch: Partial<SkuRow>) => {
    setSkuRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
    setSkuErrors((prev) => {
      if (!prev[index]) return prev
      const next = { ...prev }
      delete next[index]
      return next
    })
  }

  const addSku = () => {
    const currency = (form.getValues('currency') || record?.currency || '').trim().toUpperCase()
    setSkuRows((rows) => [...rows, emptySkuRow(currency)])
  }

  const removeSku = (index: number) => {
    if (skuRows.length <= 1) return
    setSkuRows((rows) => rows.filter((_, i) => i !== index))
    setSkuErrors({})
  }

  const validateSkus = (rows: SkuRow[], fallbackCurrency: string) => {
    const errors: SkuErrorMap = {}
    const list: CatalogSkuForm[] = rows.map((row, index) => {
      const skuCode = row.skuCode.trim()
      const amountRaw = row.baseAmount.trim()
      const currency = (row.currency.trim() || fallbackCurrency).toUpperCase()
      const weightRaw = row.weightG.trim()
      const qtyRaw = row.qty.trim()
      const rowErrors: Partial<Record<SkuField, string>> = {}

      if (!skuCode) rowErrors.skuCode = t('catalog.validation.skuCodeRequired')
      if (!/^\d+$/.test(amountRaw)) rowErrors.baseAmount = t('catalog.validation.skuAmountInvalid')
      if (!/^[A-Z]{3}$/.test(currency)) rowErrors.currency = t('catalog.validation.skuCurrencyInvalid')
      if (weightRaw && !/^\d+$/.test(weightRaw)) rowErrors.weightG = t('catalog.validation.weightInvalid')
      if (qtyRaw && !/^\d+$/.test(qtyRaw)) rowErrors.qty = t('catalog.validation.qtyInvalid')
      if (Object.keys(rowErrors).length) errors[index] = rowErrors

      const baseAmount = /^\d+$/.test(amountRaw) ? Number(amountRaw) : 0
      const weightG = /^\d+$/.test(weightRaw) ? Number(weightRaw) : 0
      const qty = /^\d+$/.test(qtyRaw) ? Number(qtyRaw) : 0
      const item: CatalogSkuForm = {
        skuCode,
        title: row.title.trim(),
        baseAmount,
        currency,
        weightG,
      }
      if (row.id) {
        item.id = row.id
        item.qty = qty
      } else if (qtyRaw) {
        item.qty = qty
      }
      return item
    })
    return { list, errors }
  }

  const onSubmit = form.handleSubmit(async (v) => {
    const body = toBody(v)
    if (mustSubmitSkus) {
      const { list, errors } = validateSkus(skuRows, v.currency.trim().toUpperCase())
      if (Object.keys(errors).length) {
        setSkuErrors(errors)
        toast.error(t('catalog.validation.skuInvalid'))
        return
      }
      body.skus = list
    }
    try {
      await save.mutateAsync({ id: editingId ?? undefined, data: body })
      toast.success(t('common.operateSuccess'))
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('common.operateFailed'))
    }
  })

  const formId = 'catalog-form'

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingId ? t('catalog.action.edit') : t('catalog.action.add')}
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} className="h-11 md:h-9" disabled={save.isPending || !ready}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      {detailFailed ? (
        <p className="py-6 text-sm text-destructive" role="alert">
          {t('catalog.detailLoadFailed')}
        </p>
      ) : !ready ? (
        <p className="py-6 text-sm text-muted-foreground">{detailLoading ? t('common.loading') : t('catalog.detailLoadFailed')}</p>
      ) : (
        <Form {...form}>
          <FormLayout id={formId} onSubmit={onSubmit} showRequiredHint>
            <FormGrid cols={1}>
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('catalog.field.title')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('catalog.field.description')}</FormLabel>
                    <FormControl>
                      <Textarea {...field} value={field.value as string} rows={4} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('catalog.field.status')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('catalog.field.categoryId')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cover"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('catalog.field.cover')}</FormLabel>
                    <FormControl>
                      <Uploader kind="image" visibility="public" value={field.value as UploadedFile[]} onChange={field.onChange} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="baseAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('catalog.field.baseAmount')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} type="number" inputMode="numeric" step={1} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('catalog.field.currency')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormSection title={t('catalog.section.skus')} description={t('catalog.section.skusHint')}>
                <div className="flex flex-col gap-3">
                  {skuRows.map((row, index) => {
                    const errors = skuErrors[index] ?? {}
                    const prefix = `catalog-sku-${row.key}`
                    return (
                      <div key={row.key} className="rounded-lg border border-border p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-foreground">
                            {t('catalog.section.skuIndex', { index: index + 1 })}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-11 w-11 shrink-0 text-destructive md:h-9 md:w-9"
                            disabled={skuRows.length <= 1}
                            aria-label={t('catalog.action.removeSku')}
                            onClick={() => removeSku(index)}
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <SkuField
                            id={`${prefix}-code`}
                            label={t('catalog.field.skuCode')}
                            required
                            error={errors.skuCode}
                          >
                            <Input
                              id={`${prefix}-code`}
                              className="h-11 md:h-9"
                              value={row.skuCode}
                              maxLength={64}
                              autoComplete="off"
                              aria-invalid={!!errors.skuCode}
                              onChange={(e) => updateSku(index, { skuCode: e.target.value })}
                            />
                          </SkuField>
                          <SkuField id={`${prefix}-title`} label={t('catalog.field.skuTitle')}>
                            <Input
                              id={`${prefix}-title`}
                              className="h-11 md:h-9"
                              value={row.title}
                              maxLength={255}
                              onChange={(e) => updateSku(index, { title: e.target.value })}
                            />
                          </SkuField>
                          <SkuField
                            id={`${prefix}-amount`}
                            label={t('catalog.field.skuAmount')}
                            required
                            error={errors.baseAmount}
                          >
                            <Input
                              id={`${prefix}-amount`}
                              className="h-11 md:h-9"
                              value={row.baseAmount}
                              inputMode="numeric"
                              placeholder="0"
                              aria-invalid={!!errors.baseAmount}
                              onChange={(e) => updateSku(index, { baseAmount: e.target.value })}
                            />
                          </SkuField>
                          <SkuField
                            id={`${prefix}-currency`}
                            label={t('catalog.field.skuCurrency')}
                            required
                            hint={t('catalog.field.skuCurrencyHint', { currency: productCurrency || '—' })}
                            error={errors.currency}
                          >
                            <Input
                              id={`${prefix}-currency`}
                              className="h-11 md:h-9 uppercase"
                              value={row.currency}
                              maxLength={3}
                              placeholder={productCurrency || 'USD'}
                              aria-invalid={!!errors.currency}
                              onChange={(e) => updateSku(index, { currency: e.target.value.toUpperCase() })}
                            />
                          </SkuField>
                          <SkuField id={`${prefix}-weight`} label={t('catalog.field.weightG')} error={errors.weightG}>
                            <Input
                              id={`${prefix}-weight`}
                              className="h-11 md:h-9"
                              value={row.weightG}
                              inputMode="numeric"
                              placeholder="0"
                              aria-invalid={!!errors.weightG}
                              onChange={(e) => updateSku(index, { weightG: e.target.value })}
                            />
                          </SkuField>
                          <SkuField
                            id={`${prefix}-qty`}
                            label={t('catalog.field.qty')}
                            hint={row.id ? t('catalog.field.qtyEditHint') : undefined}
                            error={errors.qty}
                          >
                            <Input
                              id={`${prefix}-qty`}
                              className="h-11 md:h-9"
                              value={row.qty}
                              inputMode="numeric"
                              placeholder="0"
                              aria-invalid={!!errors.qty}
                              onChange={(e) => updateSku(index, { qty: e.target.value })}
                            />
                          </SkuField>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <Button type="button" variant="outline" className="h-11 w-full md:h-9 md:w-auto" onClick={addSku}>
                  <Plus aria-hidden="true" />
                  {t('catalog.action.addSku')}
                </Button>
              </FormSection>
            </FormGrid>
          </FormLayout>
        </Form>
      )}
    </ResponsiveDialog>
  )
}

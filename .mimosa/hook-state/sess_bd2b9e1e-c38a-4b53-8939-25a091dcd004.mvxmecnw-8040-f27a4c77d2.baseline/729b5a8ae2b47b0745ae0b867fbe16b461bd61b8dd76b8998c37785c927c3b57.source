import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CountrySelect } from '@/framework/components/CountrySelect'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { FormGrid, FormGridFull, FormLayout, FormSection } from '@/framework/components/FormLayout'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/framework/ui/form'
import { useSaveShipTemplate, type ShipTemplate, type ShipTemplateForm } from './api'

export interface ShipTemplateFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 编辑的运费模板；null / undefined 表示新增。 */
  editing?: ShipTemplate | null
}

const STATUSES = ['active', 'disabled'] as const

interface FormValues {
  name: string
  country: string
  baseMinor: string
  perKgMinor: string
  freeOverMinor: string
  status: string
}

const empty: FormValues = {
  name: '',
  country: '',
  baseMinor: '0',
  perKgMinor: '0',
  freeOverMinor: '0',
  status: 'active',
}

function toValues(r: ShipTemplate): FormValues {
  return {
    name: r.name,
    country: r.country ?? '',
    baseMinor: String(r.baseMinor ?? 0),
    perKgMinor: String(r.perKgMinor ?? 0),
    freeOverMinor: String(r.freeOverMinor ?? 0),
    status: r.status || 'active',
  }
}

export function ShipTemplateFormDialog({ open, onOpenChange, editing }: ShipTemplateFormDialogProps) {
  const { t } = useTranslation()
  const save = useSaveShipTemplate()
  const isEdit = !!editing

  const statusOptions = useMemo(() => {
    const list = new Set<string>(STATUSES)
    if (editing?.status) list.add(editing.status)
    return [...list]
  }, [editing])

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().max(100).min(1, t('fulfillment.validation.nameRequired')),
        country: z
          .string()
          .trim()
          .refine((value) => value === '' || /^[A-Za-z]{2}$/.test(value), t('fulfillment.validation.countryInvalid')),
        baseMinor: z.string().trim().regex(/^\d+$/, t('fulfillment.validation.baseInvalid')),
        perKgMinor: z.string().trim().regex(/^\d+$/, t('fulfillment.validation.perKgInvalid')),
        freeOverMinor: z.string().trim().regex(/^\d+$/, t('fulfillment.validation.freeOverInvalid')),
        status: z.string().trim().min(1),
      }),
    [t],
  )

  const form = useForm<FormValues>({ resolver: zodResolver(schema) as never, defaultValues: empty })

  useEffect(() => {
    if (open) form.reset(editing ? toValues(editing) : empty)
  }, [open, editing, form])

  const onSubmit = form.handleSubmit(async (v) => {
    const body: ShipTemplateForm = {
      name: v.name.trim(),
      country: v.country.trim().toUpperCase(),
      baseMinor: Number(v.baseMinor),
      perKgMinor: Number(v.perKgMinor),
      freeOverMinor: Number(v.freeOverMinor),
      status: v.status,
    }
    try {
      await save.mutateAsync({ id: editing?.id, data: body })
      toast.success(t('common.operateSuccess'))
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('common.operateFailed'))
    }
  })

  const formId = 'fulfillment-template-form'

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t('fulfillment.action.edit') : t('fulfillment.action.add')}
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} className="h-11 md:h-9" disabled={save.isPending}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <Form {...form}>
        <FormLayout id={formId} onSubmit={onSubmit} showRequiredHint>
          <FormGrid cols={2}>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('fulfillment.field.name')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} maxLength={100} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('fulfillment.field.country')}</FormLabel>
                  <FormControl>
                    <CountrySelect
                      id={field.name}
                      className="[&>button]:h-11 md:[&>button]:h-9"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder={t('fulfillment.field.country')}
                    />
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
                  <FormLabel>{t('fulfillment.field.status')}</FormLabel>
                  <FormControl>
                    <select
                      className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    >
                      {statusOptions.map((value) => (
                        <option key={value} value={value}>
                          {t(`fulfillment.status.${value}`, { defaultValue: value })}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormGridFull>
              <FormSection title={t('fulfillment.section.fees')} description={t('fulfillment.hint.minor')}>
                <FormGrid cols={2}>
                  <FormField
                    control={form.control}
                    name="baseMinor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fulfillment.field.baseMinor')}</FormLabel>
                        <FormControl>
                          <Input {...field} className="h-11 md:h-9" value={field.value} type="number" inputMode="numeric" step={1} min={0} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="perKgMinor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fulfillment.field.perKgMinor')}</FormLabel>
                        <FormControl>
                          <Input {...field} className="h-11 md:h-9" value={field.value} type="number" inputMode="numeric" step={1} min={0} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="freeOverMinor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('fulfillment.field.freeOverMinor')}</FormLabel>
                        <FormControl>
                          <Input {...field} className="h-11 md:h-9" value={field.value} type="number" inputMode="numeric" step={1} min={0} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </FormGrid>
              </FormSection>
            </FormGridFull>
          </FormGrid>
        </FormLayout>
      </Form>
    </ResponsiveDialog>
  )
}

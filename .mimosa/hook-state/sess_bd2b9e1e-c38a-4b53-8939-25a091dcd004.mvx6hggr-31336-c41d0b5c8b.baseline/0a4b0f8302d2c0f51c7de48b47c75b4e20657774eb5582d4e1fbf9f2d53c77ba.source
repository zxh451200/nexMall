import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { FormGrid, FormLayout } from '@/framework/components/FormLayout'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/framework/ui/form'
import { useSaveCoupon, type Coupon, type CouponForm, type CouponType } from './api'

export interface CouponFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 编辑的优惠券；null / undefined 表示新增。 */
  editing?: Coupon | null
}

const TYPES: CouponType[] = ['fixed', 'percent']
const STATUSES = ['active', 'disabled'] as const

interface FormValues {
  code: string
  name: string
  type: CouponType
  value: string
  minSubtotalMinor: string
  startsAt: string
  endsAt: string
  totalQty: string
  perMember: string
  status: string
}

const empty: FormValues = {
  code: '',
  name: '',
  type: 'fixed',
  value: '',
  minSubtotalMinor: '0',
  startsAt: '',
  endsAt: '',
  totalQty: '0',
  perMember: '0',
  status: 'active',
}

/** ISO 时间 → datetime-local 输入值（本地时区）。 */
function toLocalInput(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** datetime-local 输入值 → ISO；空值表示不设置。 */
function fromLocalInput(value: string) {
  const raw = value.trim()
  if (!raw) return undefined
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function toValues(r: Coupon): FormValues {
  return {
    code: r.code,
    name: r.name,
    type: r.type === 'percent' ? 'percent' : 'fixed',
    value: String(r.value ?? ''),
    minSubtotalMinor: String(r.minSubtotalMinor ?? 0),
    startsAt: toLocalInput(r.startsAt),
    endsAt: toLocalInput(r.endsAt),
    totalQty: String(r.totalQty ?? 0),
    perMember: String(r.perMember ?? 0),
    status: r.status || 'active',
  }
}

export function CouponFormDialog({ open, onOpenChange, editing }: CouponFormDialogProps) {
  const { t } = useTranslation()
  const save = useSaveCoupon()
  const isEdit = !!editing

  const statusOptions = useMemo(() => {
    const list = new Set<string>(STATUSES)
    if (editing?.status) list.add(editing.status)
    return [...list]
  }, [editing])

  const schema = useMemo(
    () =>
      z
        .object({
          code: z.string().trim().max(32).min(1, t('promo.validation.codeRequired')),
          name: z.string().trim().max(100),
          type: z.enum(['fixed', 'percent']),
          value: z.string().trim().regex(/^\d+$/, t('promo.validation.valueInvalid')),
          minSubtotalMinor: z.string().trim().regex(/^\d+$/, t('promo.validation.minSubtotalInvalid')),
          startsAt: z.string(),
          endsAt: z.string(),
          totalQty: z.string().trim().regex(/^\d+$/, t('promo.validation.totalQtyInvalid')),
          perMember: z.string().trim().regex(/^\d+$/, t('promo.validation.perMemberInvalid')),
          status: z.string().trim().min(1),
        })
        .superRefine((values, ctx) => {
          const value = Number(values.value)
          if (values.type === 'fixed' && value <= 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['value'],
              message: t('promo.validation.valueFixedPositive'),
            })
          }
          if (values.type === 'percent' && (value < 1 || value > 10000)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['value'],
              message: t('promo.validation.valuePercentRange'),
            })
          }
          const start = fromLocalInput(values.startsAt)
          const end = fromLocalInput(values.endsAt)
          if (start && end && new Date(end).getTime() <= new Date(start).getTime()) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['endsAt'],
              message: t('promo.validation.timeRangeInvalid'),
            })
          }
        }),
    [t],
  )

  const form = useForm<FormValues>({ resolver: zodResolver(schema) as never, defaultValues: empty })
  const type = form.watch('type')

  useEffect(() => {
    if (open) form.reset(editing ? toValues(editing) : empty)
  }, [open, editing, form])

  const onSubmit = form.handleSubmit(async (v) => {
    const body: CouponForm = {
      code: v.code.trim(),
      name: v.name.trim(),
      type: v.type,
      value: Number(v.value),
      minSubtotalMinor: Number(v.minSubtotalMinor),
      startsAt: fromLocalInput(v.startsAt),
      endsAt: fromLocalInput(v.endsAt),
      totalQty: Number(v.totalQty),
      perMember: Number(v.perMember),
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

  const formId = 'promo-coupon-form'

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? t('promo.action.edit') : t('promo.action.add')}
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
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.code')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} autoCapitalize="characters" spellCheck={false} maxLength={32} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.name')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} maxLength={100} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.type')}</FormLabel>
                  <FormControl>
                    <select
                      className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value as CouponType)}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    >
                      {TYPES.map((value) => (
                        <option key={value} value={value}>
                          {t(`promo.type.${value}`)}
                        </option>
                      ))}
                    </select>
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
                  <FormLabel>{t('promo.field.status')}</FormLabel>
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
                          {t(`promo.status.${value}`, { defaultValue: value })}
                        </option>
                      ))}
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="value"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.value')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} type="number" inputMode="numeric" step={1} min={1} />
                  </FormControl>
                  <FormDescription>
                    {type === 'fixed' ? t('promo.hint.valueFixed') : t('promo.hint.valuePercent')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="minSubtotalMinor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.minSubtotalMinor')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} type="number" inputMode="numeric" step={1} min={0} />
                  </FormControl>
                  <FormDescription>{t('promo.hint.minSubtotalMinor')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="startsAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.startsAt')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} type="datetime-local" />
                  </FormControl>
                  <FormDescription>{t('promo.hint.startsAt')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="endsAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.endsAt')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} type="datetime-local" />
                  </FormControl>
                  <FormDescription>{t('promo.hint.endsAt')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="totalQty"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.totalQty')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} type="number" inputMode="numeric" step={1} min={0} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="perMember"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('promo.field.perMember')}</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-11 md:h-9" value={field.value} type="number" inputMode="numeric" step={1} min={0} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </FormGrid>
        </FormLayout>
      </Form>
    </ResponsiveDialog>
  )
}

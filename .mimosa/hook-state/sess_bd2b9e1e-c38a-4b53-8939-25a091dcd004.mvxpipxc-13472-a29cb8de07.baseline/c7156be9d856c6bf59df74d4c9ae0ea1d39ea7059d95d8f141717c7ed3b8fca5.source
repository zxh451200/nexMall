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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/framework/ui/form'
import { useSaveShop, type Shop, type ShopForm } from './api'

export interface ShopFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Shop | null
}

const STATUSES = ['active', 'suspended', 'closed'] as const
type ShopStatus = (typeof STATUSES)[number]

/** 与后端 handleRe 一致：小写字母 / 数字 / 连字符，首尾必须是字母或数字。 */
const HANDLE_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/

interface FormValues {
  name: string
  handle: string
  ownerTid: string
  status: ShopStatus
  marketCode: string
  contactEmail: string
}

const empty: FormValues = {
  name: '',
  handle: '',
  ownerTid: '',
  status: 'active',
  marketCode: '',
  contactEmail: '',
}

function toValues(r: Shop): FormValues {
  const status = (STATUSES as readonly string[]).includes(r.status) ? (r.status as ShopStatus) : 'active'
  return {
    name: r.name,
    handle: r.handle,
    ownerTid: r.ownerTid,
    status,
    marketCode: r.marketCode,
    contactEmail: r.contactEmail,
  }
}

/** handle / ownerTid 只在新增时提交；后端 PUT 也会忽略它们。 */
function toBody(v: FormValues, isEdit: boolean): ShopForm {
  return {
    name: v.name.trim(),
    handle: isEdit ? '' : v.handle.trim(),
    ownerTid: isEdit ? '' : v.ownerTid.trim(),
    status: v.status,
    marketCode: v.marketCode.trim(),
    contactEmail: v.contactEmail.trim(),
  }
}

export function ShopFormDialog({ open, onOpenChange, editing }: ShopFormDialogProps) {
  const { t } = useTranslation()
  const save = useSaveShop()
  const isEdit = !!editing

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().max(100).min(1, t('shop.validation.nameRequired')),
        handle: isEdit
          ? z.string().trim()
          : z.string().trim().regex(HANDLE_RE, t('shop.validation.handleInvalid')),
        ownerTid: isEdit
          ? z.string().trim()
          : z.string().trim().min(1, t('shop.validation.ownerTidRequired')),
        status: z.enum(STATUSES),
        marketCode: z.string().trim().max(16),
        contactEmail: z.string().trim().max(100),
      }),
    [t, isEdit],
  )

  const form = useForm<FormValues>({ resolver: zodResolver(schema) as never, defaultValues: empty })

  useEffect(() => {
    if (open) form.reset(editing ? toValues(editing) : empty)
  }, [open, editing, form])

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await save.mutateAsync({ id: editing?.id, data: toBody(v, isEdit) })
      toast.success(t('common.operateSuccess'))
      onOpenChange(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('common.operateFailed'))
    }
  })

  const formId = 'shop-form'

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? t('shop.action.edit') : t('shop.action.add')}
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={formId} disabled={save.isPending}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <Form {...form}>
        <FormLayout id={formId} onSubmit={onSubmit} showRequiredHint>
          <FormGrid cols={1}>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('shop.field.name')}</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value as string} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {isEdit ? null : (
              <FormField
                control={form.control}
                name="handle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('shop.field.handle')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} autoCapitalize="none" spellCheck={false} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            {isEdit ? null : (
              <FormField
                control={form.control}
                name="ownerTid"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('shop.field.ownerTid')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} inputMode="numeric" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('shop.field.status')}</FormLabel>
                  <FormControl>
                    <select
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {t(`shop.status.${s}`)}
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
              name="marketCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('shop.field.marketCode')}</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value as string} autoCapitalize="characters" placeholder="US" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {isEdit ? (
              <FormField
                control={form.control}
                name="contactEmail"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('shop.field.contactEmail')}</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value as string} type="email" inputMode="email" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}
          </FormGrid>
        </FormLayout>
      </Form>
    </ResponsiveDialog>
  )
}

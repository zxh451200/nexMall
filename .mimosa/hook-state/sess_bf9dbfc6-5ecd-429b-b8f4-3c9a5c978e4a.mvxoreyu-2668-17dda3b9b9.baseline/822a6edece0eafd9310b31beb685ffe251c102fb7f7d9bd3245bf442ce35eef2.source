import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FormGrid, FormLayout } from '@/framework/components/FormLayout'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { useSaveCommissionRule, type CommissionRule, type CommissionRuleForm } from './api'
import { bpToPercentInput, parsePercentToBp } from './format'

export interface CommissionRuleFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 编辑的佣金规则；null / undefined 表示新增。 */
  editing?: CommissionRule | null
}

const STATUSES = ['active', 'disabled'] as const
const FORM_ID = 'settlement-rule-form'

interface FormState {
  categoryId: string
  /** 百分比输入，提交时换算为基点。 */
  ratePercent: string
  /** 固定佣金，最小货币单位。 */
  fixedMinor: string
  currency: string
  status: string
}

type Errors = Partial<Record<'categoryId' | 'ratePercent' | 'fixedMinor' | 'currency', string>>

const empty: FormState = {
  categoryId: '',
  ratePercent: '0',
  fixedMinor: '0',
  currency: 'USD',
  status: 'active',
}

function toState(row: CommissionRule): FormState {
  return {
    categoryId: row.categoryId ?? '',
    ratePercent: bpToPercentInput(row.rateBp),
    fixedMinor: String(row.fixedMinor ?? 0),
    currency: (row.currency || 'USD').toUpperCase(),
    status: row.status || 'active',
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

export function CommissionRuleFormDialog({ open, onOpenChange, editing }: CommissionRuleFormDialogProps) {
  const { t } = useTranslation()
  const save = useSaveCommissionRule()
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
    if (!form.categoryId.trim()) next.categoryId = t('settlement.validation.ruleCategoryRequired')
    if (parsePercentToBp(form.ratePercent) === null) next.ratePercent = t('settlement.validation.ruleRateRange')
    if (!/^\d+$/.test(form.fixedMinor.trim())) next.fixedMinor = t('settlement.validation.ruleFixedInvalid')
    if (!/^[A-Za-z]{3}$/.test(form.currency.trim())) next.currency = t('settlement.validation.ruleCurrencyInvalid')
    return next
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate()
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }
    const rateBp = parsePercentToBp(form.ratePercent)
    if (rateBp === null) return
    const body: CommissionRuleForm = {
      categoryId: form.categoryId.trim(),
      rateBp,
      fixedMinor: Number(form.fixedMinor.trim()),
      currency: form.currency.trim().toUpperCase(),
      status: form.status,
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
      title={isEdit ? t('settlement.action.editRule') : t('settlement.action.addRule')}
      description={t('settlement.rule.description')}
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
            <Label htmlFor="settlement-rule-category">{t('settlement.field.categoryId')}</Label>
            <Input
              id="settlement-rule-category"
              className="h-11 md:h-9"
              value={form.categoryId}
              onChange={(e) => patch({ categoryId: e.target.value })}
              maxLength={64}
              autoComplete="off"
              aria-invalid={!!errors.categoryId}
            />
            <p className="text-xs text-muted-foreground">{t('settlement.hint.categoryId')}</p>
            <FieldError message={errors.categoryId} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settlement-rule-status">{t('settlement.field.status')}</Label>
            <select
              id="settlement-rule-status"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
              value={form.status}
              onChange={(e) => patch({ status: e.target.value })}
            >
              {statusOptions.map((value) => (
                <option key={value} value={value}>
                  {t(`settlement.ruleStatus.${value}`, { defaultValue: value })}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settlement-rule-rate">{t('settlement.field.rate')}</Label>
            <Input
              id="settlement-rule-rate"
              className="h-11 md:h-9"
              value={form.ratePercent}
              onChange={(e) => patch({ ratePercent: e.target.value })}
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              max={100}
              aria-invalid={!!errors.ratePercent}
            />
            <p className="text-xs text-muted-foreground">{t('settlement.hint.rate')}</p>
            <FieldError message={errors.ratePercent} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settlement-rule-fixed">{t('settlement.field.fixedCommission')}</Label>
            <Input
              id="settlement-rule-fixed"
              className="h-11 md:h-9"
              value={form.fixedMinor}
              onChange={(e) => patch({ fixedMinor: e.target.value })}
              type="number"
              inputMode="numeric"
              step={1}
              min={0}
              aria-invalid={!!errors.fixedMinor}
            />
            <p className="text-xs text-muted-foreground">{t('settlement.hint.fixedCommission')}</p>
            <FieldError message={errors.fixedMinor} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="settlement-rule-currency">{t('settlement.field.currency')}</Label>
            <Input
              id="settlement-rule-currency"
              className="h-11 md:h-9"
              value={form.currency}
              onChange={(e) => patch({ currency: e.target.value.toUpperCase() })}
              maxLength={3}
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={!!errors.currency}
            />
            <FieldError message={errors.currency} />
          </div>
        </FormGrid>
      </FormLayout>
    </ResponsiveDialog>
  )
}

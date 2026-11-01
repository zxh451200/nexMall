import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FormGrid, FormGridFull, FormLayout } from '@/framework/components/FormLayout'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { Switch } from '@/framework/ui/switch'
import { useSaveHsCode, type HsCode, type HsCodeForm } from './api'

export interface HsCodeFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 编辑的 HS 编码；null / undefined 表示新增。 */
  editing?: HsCode | null
}

const STATUSES = ['active', 'disabled'] as const
const CODE_RE = /^\d{2,10}(\.\d{1,4})*$/
const PERCENT_RE = /^\d{1,3}(\.\d{1,2})?$/
const FORM_ID = 'customs-hs-code-form'

interface FormState {
  code: string
  parentCode: string
  descEn: string
  /** 百分比输入，提交时换算为基点。 */
  dutyPercent: string
  restricted: boolean
  status: string
}

type Errors = Partial<Record<'code' | 'parentCode' | 'descEn' | 'dutyPercent', string>>

const empty: FormState = {
  code: '',
  parentCode: '',
  descEn: '',
  dutyPercent: '0',
  restricted: false,
  status: 'active',
}

/** 基点 → 百分比输入值（500 → '5'）。 */
function bpToPercentInput(bp: number | null | undefined) {
  if (bp === null || bp === undefined || !Number.isFinite(bp)) return '0'
  return String(bp / 100)
}

function toState(row: HsCode): FormState {
  return {
    code: row.code ?? '',
    parentCode: row.parentCode ?? '',
    descEn: row.descEn ?? '',
    dutyPercent: bpToPercentInput(row.dutyDefaultBp),
    restricted: !!row.restricted,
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

export function HsCodeFormDialog({ open, onOpenChange, editing }: HsCodeFormDialogProps) {
  const { t } = useTranslation()
  const save = useSaveHsCode()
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
    if (!form.code.trim()) next.code = t('customs.validation.codeRequired')
    else if (!CODE_RE.test(form.code.trim())) next.code = t('customs.validation.codeInvalid')
    if (form.parentCode.trim() && !CODE_RE.test(form.parentCode.trim())) {
      next.parentCode = t('customs.validation.codeInvalid')
    }
    if (!form.descEn.trim()) next.descEn = t('customs.validation.descRequired')
    const raw = form.dutyPercent.trim()
    if (!raw) next.dutyPercent = t('customs.validation.dutyRequired')
    else if (!PERCENT_RE.test(raw) || Number(raw) > 100) {
      next.dutyPercent = t('customs.validation.dutyRange')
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
    const body: HsCodeForm = {
      code: form.code.trim(),
      parentCode: form.parentCode.trim(),
      descEn: form.descEn.trim(),
      // 百分比 → 基点：5.5% → 550。
      dutyDefaultBp: Math.round(Number(form.dutyPercent) * 100),
      restricted: form.restricted,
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
      title={isEdit ? t('customs.action.edit') : t('customs.action.add')}
      description={t('customs.form.description')}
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
            <Label htmlFor="customs-hs-code">{t('customs.field.code')}</Label>
            <Input
              id="customs-hs-code"
              className="h-11 md:h-9"
              value={form.code}
              onChange={(e) => patch({ code: e.target.value })}
              placeholder="0101.2100"
              spellCheck={false}
              autoComplete="off"
              maxLength={32}
              aria-invalid={!!errors.code}
            />
            <p className="text-xs text-muted-foreground">{t('customs.hint.code')}</p>
            <FieldError message={errors.code} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="customs-hs-parent">{t('customs.field.parentCode')}</Label>
            <Input
              id="customs-hs-parent"
              className="h-11 md:h-9"
              value={form.parentCode}
              onChange={(e) => patch({ parentCode: e.target.value })}
              placeholder="0101"
              spellCheck={false}
              autoComplete="off"
              maxLength={32}
              aria-invalid={!!errors.parentCode}
            />
            <p className="text-xs text-muted-foreground">{t('customs.hint.parentCode')}</p>
            <FieldError message={errors.parentCode} />
          </div>
          <FormGridFull>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="customs-hs-desc">{t('customs.field.descEn')}</Label>
              <Input
                id="customs-hs-desc"
                className="h-11 md:h-9"
                value={form.descEn}
                onChange={(e) => patch({ descEn: e.target.value })}
                maxLength={200}
                aria-invalid={!!errors.descEn}
              />
              <FieldError message={errors.descEn} />
            </div>
          </FormGridFull>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="customs-hs-duty">{t('customs.field.duty')}</Label>
            <Input
              id="customs-hs-duty"
              className="h-11 md:h-9"
              value={form.dutyPercent}
              onChange={(e) => patch({ dutyPercent: e.target.value })}
              type="number"
              inputMode="decimal"
              step="0.01"
              min={0}
              max={100}
              aria-invalid={!!errors.dutyPercent}
            />
            <p className="text-xs text-muted-foreground">{t('customs.hint.duty')}</p>
            <FieldError message={errors.dutyPercent} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="customs-hs-status">{t('customs.field.status')}</Label>
            <select
              id="customs-hs-status"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
              value={form.status}
              onChange={(e) => patch({ status: e.target.value })}
            >
              {statusOptions.map((value) => (
                <option key={value} value={value}>
                  {t(`customs.status.${value}`, { defaultValue: value })}
                </option>
              ))}
            </select>
          </div>
          <FormGridFull>
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0">
                <Label htmlFor="customs-hs-restricted">{t('customs.field.restricted')}</Label>
                <p className="mt-1 text-xs text-muted-foreground">{t('customs.hint.restricted')}</p>
              </div>
              <Switch
                id="customs-hs-restricted"
                checked={form.restricted}
                onCheckedChange={(checked) => patch({ restricted: checked })}
              />
            </div>
          </FormGridFull>
        </FormGrid>
      </FormLayout>
    </ResponsiveDialog>
  )
}

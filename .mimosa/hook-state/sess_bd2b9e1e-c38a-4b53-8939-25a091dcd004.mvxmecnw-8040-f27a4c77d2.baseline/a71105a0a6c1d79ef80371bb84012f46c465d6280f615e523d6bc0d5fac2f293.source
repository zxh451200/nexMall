import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { DateRangePicker, type DateRangeValue } from '@/framework/components/DateRangePicker'
import { FormLayout } from '@/framework/components/FormLayout'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Button } from '@/framework/ui/button'
import { Label } from '@/framework/ui/label'
import { useGenerateSettlements } from './api'
import { dayNumber } from './format'

export interface GenerateSettlementDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const FORM_ID = 'settlement-generate-form'
/** 后端限制的结算周期最大跨度（自然日）。 */
const MAX_SPAN_DAYS = 92

export function GenerateSettlementDialog({ open, onOpenChange }: GenerateSettlementDialogProps) {
  const { t } = useTranslation()
  const generate = useGenerateSettlements()
  const [range, setRange] = useState<DateRangeValue>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setRange({})
    setError(null)
  }, [open])

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const from = range.from
    const to = range.to
    const start = from ? dayNumber(from) : null
    const end = to ? dayNumber(to) : null
    if (!from || !to || start === null || end === null) {
      setError(t('settlement.validation.rangeRequired'))
      return
    }
    if (end <= start) {
      setError(t('settlement.validation.rangeOrder'))
      return
    }
    if (end - start > MAX_SPAN_DAYS) {
      setError(t('settlement.validation.rangeTooLong', { max: MAX_SPAN_DAYS }))
      return
    }
    setError(null)
    try {
      await generate.mutateAsync({ periodStart: from, periodEnd: to })
      toast.success(t('settlement.generate.success'))
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settlement.generate.failed'))
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('settlement.action.generate')}
      description={t('settlement.generate.description')}
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={FORM_ID} className="h-11 md:h-9" disabled={generate.isPending}>
            {t('settlement.action.generate')}
          </Button>
        </>
      }
    >
      <FormLayout id={FORM_ID} onSubmit={onSubmit}>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="settlement-generate-period">{t('settlement.field.period')}</Label>
          <DateRangePicker
            id="settlement-generate-period"
            value={range}
            onChange={(value) => {
              setRange(value)
              setError(null)
            }}
            placeholder={t('settlement.generate.placeholder')}
          />
          <p className="text-xs text-muted-foreground">{t('settlement.generate.hint', { max: MAX_SPAN_DAYS })}</p>
          {error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </FormLayout>
    </ResponsiveDialog>
  )
}

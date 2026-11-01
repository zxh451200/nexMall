import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { Button } from '@/framework/ui/button'
import { Checkbox } from '@/framework/ui/checkbox'
import { Label } from '@/framework/ui/label'
import { Textarea } from '@/framework/ui/textarea'

import { useDecideReturn, type ReturnRequest } from './api'

function formatMoney(minor: number, currency: string, expert: number) {
  const value = minor / 10 ** expert
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value)
  } catch {
    return `${value.toFixed(expert)} ${currency}`
  }
}

export function ReturnDecideDialog({
  request,
  onOpenChange,
}: {
  request: ReturnRequest | null
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const [note, setNote] = useState('')
  const [restock, setRestock] = useState(false)
  const decide = useDecideReturn()

  useEffect(() => {
    if (request) {
      setNote('')
      setRestock(false)
    }
  }, [request?.id])

  const submit = async (action: 'approve' | 'reject') => {
    if (!request) return
    try {
      await decide.mutateAsync({
        id: request.id,
        action,
        note: note.trim() || undefined,
        restock: action === 'approve' ? restock : false,
      })
      toast.success(t('trade.returns.success'))
      onOpenChange(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('trade.returns.failed'))
    }
  }

  return (
    <ResponsiveDialog
      open={!!request}
      onOpenChange={onOpenChange}
      title={t('trade.returns.dialog.title')}
      description={request ? t('trade.returns.dialog.description', { orderNo: request.orderNo }) : undefined}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            className="h-11 md:h-9"
            disabled={decide.isPending}
            onClick={() => void submit('reject')}
          >
            {t('trade.returns.dialog.reject')}
          </Button>
          <Button
            type="button"
            className="h-11 md:h-9"
            disabled={decide.isPending}
            onClick={() => void submit('approve')}
          >
            {t('trade.returns.dialog.approve')}
          </Button>
        </>
      }
    >
      {request ? (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">{t('trade.returns.field.amount')}</dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">
                {formatMoney(request.amountMinor, request.currency, request.currencyExpert)}
              </dd>
            </div>
            <div className="rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">{t('trade.returns.field.createdAt')}</dt>
              <dd className="mt-1 text-sm">{new Date(request.createdAt).toLocaleString()}</dd>
            </div>
          </dl>

          <div>
            <Label>{t('trade.returns.field.reason')}</Label>
            <p className="mt-1 rounded-md bg-muted px-3 py-2 text-sm">{request.reason}</p>
          </div>

          <div>
            <Label htmlFor="trade-return-note">{t('trade.returns.dialog.note')}</Label>
            <Textarea
              id="trade-return-note"
              className="mt-1.5"
              rows={3}
              maxLength={255}
              value={note}
              placeholder={t('trade.returns.dialog.notePlaceholder')}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <label
            htmlFor="trade-return-restock"
            className="flex min-h-11 cursor-pointer flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2.5"
          >
            <Checkbox
              id="trade-return-restock"
              checked={restock}
              onCheckedChange={(checked) => setRestock(checked === true)}
            />
            <span className="min-w-0 text-sm">{t('trade.returns.dialog.restock')}</span>
          </label>
        </div>
      ) : null}
    </ResponsiveDialog>
  )
}

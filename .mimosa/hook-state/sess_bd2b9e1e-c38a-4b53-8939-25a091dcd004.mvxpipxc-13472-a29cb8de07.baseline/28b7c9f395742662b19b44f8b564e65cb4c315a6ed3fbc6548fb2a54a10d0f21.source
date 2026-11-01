import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { FormGrid, FormGridFull, FormLayout } from '@/framework/components/FormLayout'
import { ResponsiveDialog } from '@/framework/components/ResponsiveDialog'
import { RichTextEditor } from '@/framework/components/RichTextEditor'
import { Button } from '@/framework/ui/button'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { useCreateLegalDoc, type LegalDocForm } from './api'
import { fromLocalInput } from './format'

export interface LegalDocFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const TYPES = ['terms', 'privacy', 'refund', 'shipping', 'cookies'] as const
const LANGS = ['zh-CN', 'en-US'] as const
const FORM_ID = 'content-legal-doc-form'
const MARKET_RE = /^[A-Z0-9-]{2,16}$/

interface FormState {
  market: string
  type: string
  lang: string
  version: string
  html: string
  effectiveAt: string
}

const empty: FormState = {
  market: 'GLOBAL',
  type: 'terms',
  lang: 'zh-CN',
  version: '',
  html: '',
  effectiveAt: '',
}

type Errors = Partial<Record<'market' | 'version' | 'html', string>>

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="text-xs text-destructive" role="alert">
      {message}
    </p>
  )
}

export function LegalDocFormDialog({ open, onOpenChange }: LegalDocFormDialogProps) {
  const { t } = useTranslation()
  const create = useCreateLegalDoc()
  const [form, setForm] = useState<FormState>(empty)
  const [errors, setErrors] = useState<Errors>({})

  useEffect(() => {
    if (!open) return
    setForm(empty)
    setErrors({})
  }, [open])

  const patch = (next: Partial<FormState>) => {
    setForm((cur) => ({ ...cur, ...next }))
    setErrors({})
  }

  const validate = (): Errors => {
    const next: Errors = {}
    const market = form.market.trim().toUpperCase()
    if (!market) next.market = t('content.validation.marketRequired')
    else if (!MARKET_RE.test(market)) next.market = t('content.validation.marketInvalid')
    if (!form.version.trim()) next.version = t('content.validation.versionRequired')
    if (!form.html.trim()) next.html = t('content.validation.htmlRequired')
    return next
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validate()
    if (Object.keys(found).length > 0) {
      setErrors(found)
      return
    }
    const body: LegalDocForm = {
      market: form.market.trim().toUpperCase(),
      type: form.type,
      lang: form.lang,
      version: form.version.trim(),
      html: form.html,
      effectiveAt: fromLocalInput(form.effectiveAt),
    }
    try {
      await create.mutateAsync(body)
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
      title={t('content.legal.add')}
      description={t('content.legal.description')}
      size="xl"
      footer={
        <>
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={FORM_ID} className="h-11 md:h-9" disabled={create.isPending}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      <FormLayout id={FORM_ID} onSubmit={onSubmit} showRequiredHint>
        <FormGrid cols={2}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-legal-market">{t('content.field.market')}</Label>
            <Input
              id="content-legal-market"
              className="h-11 md:h-9"
              value={form.market}
              onChange={(e) => patch({ market: e.target.value.toUpperCase() })}
              maxLength={16}
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={!!errors.market}
            />
            <p className="text-xs text-muted-foreground">{t('content.hint.market')}</p>
            <FieldError message={errors.market} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-legal-type">{t('content.field.legalType')}</Label>
            <select
              id="content-legal-type"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
              value={form.type}
              onChange={(e) => patch({ type: e.target.value })}
            >
              {TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(`content.legalType.${value}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-legal-lang">{t('content.field.lang')}</Label>
            <select
              id="content-legal-lang"
              className="h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus:outline-none focus:ring-2 focus:ring-ring/40 md:h-9 md:text-sm"
              value={form.lang}
              onChange={(e) => patch({ lang: e.target.value })}
            >
              {LANGS.map((value) => (
                <option key={value} value={value}>
                  {t(`content.lang.${value}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-legal-version">{t('content.field.version')}</Label>
            <Input
              id="content-legal-version"
              className="h-11 md:h-9"
              value={form.version}
              onChange={(e) => patch({ version: e.target.value })}
              placeholder="2025-01-01"
              spellCheck={false}
              autoComplete="off"
              maxLength={40}
              aria-invalid={!!errors.version}
            />
            <p className="text-xs text-muted-foreground">{t('content.hint.version')}</p>
            <FieldError message={errors.version} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="content-legal-effective">{t('content.field.effectiveAt')}</Label>
            <Input
              id="content-legal-effective"
              className="h-11 md:h-9"
              type="datetime-local"
              value={form.effectiveAt}
              onChange={(e) => patch({ effectiveAt: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">{t('content.hint.effectiveAt')}</p>
          </div>
          <FormGridFull>
            <div className="flex flex-col gap-1.5">
              <Label>{t('content.field.html')}</Label>
              <RichTextEditor
                value={form.html}
                onChange={(html) => patch({ html })}
                placeholder={t('content.legal.bodyPlaceholder')}
              />
              <FieldError message={errors.html} />
            </div>
          </FormGridFull>
        </FormGrid>
      </FormLayout>
    </ResponsiveDialog>
  )
}

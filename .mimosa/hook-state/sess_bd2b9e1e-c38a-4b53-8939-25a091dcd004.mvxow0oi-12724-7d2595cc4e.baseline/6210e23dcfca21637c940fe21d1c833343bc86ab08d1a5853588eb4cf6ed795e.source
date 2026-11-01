import { useEffect, useState } from 'react'
import { BadgeCheck, Save, Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { PageContainer, PageHeader } from '@/framework/components/PageHeader'
import { Badge } from '@/framework/ui/badge'
import { Button } from '@/framework/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/framework/ui/card'
import { Input } from '@/framework/ui/input'
import { Label } from '@/framework/ui/label'
import { Textarea } from '@/framework/ui/textarea'
import { useKYC, useSaveKYC, useSubmitKYC, type KYCForm } from './api'

const EMPTY: KYCForm = {
  legalName: '',
  registrationNo: '',
  country: '',
  businessType: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  docType: 'business_license',
  docNo: '',
  documents: [],
  payoutBankName: '',
  payoutAccountName: '',
  payoutAccountNo: '',
}

const DOC_TYPES = ['business_license', 'id_card', 'registration', 'other'] as const

function formOf(data: Partial<KYCForm> | undefined): KYCForm {
  if (!data) return { ...EMPTY }
  return {
    legalName: data.legalName ?? '',
    registrationNo: data.registrationNo ?? '',
    country: data.country ?? '',
    businessType: data.businessType ?? '',
    contactName: data.contactName ?? '',
    contactPhone: data.contactPhone ?? '',
    contactEmail: data.contactEmail ?? '',
    docType: data.docType || 'business_license',
    docNo: data.docNo ?? '',
    documents: Array.isArray(data.documents) ? data.documents : [],
    payoutBankName: data.payoutBankName ?? '',
    payoutAccountName: data.payoutAccountName ?? '',
    payoutAccountNo: data.payoutAccountNo ?? '',
  }
}

export default function KYCPage() {
  const { t } = useTranslation()
  const { data, isLoading } = useKYC()
  const save = useSaveKYC()
  const submit = useSubmitKYC()
  const [form, setForm] = useState<KYCForm>(EMPTY)
  const [docsText, setDocsText] = useState('')

  useEffect(() => {
    if (!data) return
    setForm(formOf(data))
    setDocsText((data.documents ?? []).join('\n'))
  }, [data?.id, data?.updatedAt])

  const editable = data?.editable ?? true
  const status = data?.status ?? 'draft'
  const busy = save.isPending || submit.isPending

  const update = <K extends keyof KYCForm>(key: K, value: KYCForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const payload = (): KYCForm => ({
    ...form,
    documents: docsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  })

  const saveDraft = async () => {
    try {
      await save.mutateAsync(payload())
      toast.success(t('kyc.saved'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('kyc.failed'))
    }
  }

  const submitReview = async () => {
    try {
      await save.mutateAsync(payload())
      await submit.mutateAsync()
      toast.success(t('kyc.submitted'))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('kyc.failed'))
    }
  }

  const statusVariant = status === 'approved' ? 'success' : status === 'pending' ? 'info' : status === 'rejected' ? 'destructive' : 'secondary'

  if (isLoading && !data) {
    return (
      <PageContainer>
        <PageHeader title={t('kyc.menu')} description={t('kyc.description')} />
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">{t('common.loading')}</CardContent>
        </Card>
      </PageContainer>
    )
  }

  return (
    <PageContainer>
      <PageHeader
        title={t('kyc.menu')}
        description={t('kyc.description')}
        actions={
          editable ? (
            <>
              <Button variant="outline" className="h-11 md:h-9" disabled={busy} onClick={() => void saveDraft()}>
                <Save aria-hidden="true" />
                {t('kyc.action.save')}
              </Button>
              <Button className="h-11 md:h-9" disabled={busy} onClick={() => void submitReview()}>
                <Send aria-hidden="true" />
                {t('kyc.action.submit')}
              </Button>
            </>
          ) : null
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <BadgeCheck aria-hidden="true" className="size-5 text-primary" />
          <Badge variant={statusVariant}>{t(`kyc.status.${status}`, { defaultValue: status })}</Badge>
          <span className="text-sm text-muted-foreground">{t(`kyc.statusHint.${status}`, { defaultValue: '' })}</span>
          {data?.reviewNote ? (
            <span className="text-sm text-destructive">{t('kyc.reviewNote')}: {data.reviewNote}</span>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('kyc.section.entity')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="kyc-legal-name">{t('kyc.field.legalName')}</Label>
            <Input
              id="kyc-legal-name"
              className="mt-1.5"
              value={form.legalName}
              disabled={!editable}
              onChange={(event) => update('legalName', event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kyc-registration-no">{t('kyc.field.registrationNo')}</Label>
            <Input
              id="kyc-registration-no"
              className="mt-1.5"
              value={form.registrationNo}
              disabled={!editable}
              onChange={(event) => update('registrationNo', event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kyc-country">{t('kyc.field.country')}</Label>
            <Input
              id="kyc-country"
              className="mt-1.5"
              maxLength={2}
              placeholder={t('kyc.field.countryPlaceholder')}
              value={form.country}
              disabled={!editable}
              onChange={(event) => update('country', event.target.value.toUpperCase())}
            />
          </div>
          <div>
            <Label htmlFor="kyc-business-type">{t('kyc.field.businessType')}</Label>
            <Input
              id="kyc-business-type"
              className="mt-1.5"
              value={form.businessType}
              disabled={!editable}
              onChange={(event) => update('businessType', event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('kyc.section.contact')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="kyc-contact-name">{t('kyc.field.contactName')}</Label>
            <Input
              id="kyc-contact-name"
              className="mt-1.5"
              value={form.contactName}
              disabled={!editable}
              onChange={(event) => update('contactName', event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kyc-contact-phone">{t('kyc.field.contactPhone')}</Label>
            <Input
              id="kyc-contact-phone"
              className="mt-1.5"
              value={form.contactPhone}
              disabled={!editable}
              onChange={(event) => update('contactPhone', event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kyc-contact-email">{t('kyc.field.contactEmail')}</Label>
            <Input
              id="kyc-contact-email"
              className="mt-1.5"
              type="email"
              value={form.contactEmail}
              disabled={!editable}
              onChange={(event) => update('contactEmail', event.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('kyc.section.documents')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="kyc-doc-type">{t('kyc.field.docType')}</Label>
            <select
              id="kyc-doc-type"
              className="mt-1.5 h-11 w-full rounded-md border border-input bg-background px-3 text-sm md:h-9"
              value={form.docType}
              disabled={!editable}
              onChange={(event) => update('docType', event.target.value)}
            >
              {DOC_TYPES.map((value) => (
                <option key={value} value={value}>
                  {t(`kyc.docType.${value}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="kyc-doc-no">{t('kyc.field.docNo')}</Label>
            <Input
              id="kyc-doc-no"
              className="mt-1.5"
              value={form.docNo}
              disabled={!editable}
              onChange={(event) => update('docNo', event.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="kyc-documents">{t('kyc.field.documents')}</Label>
            <Textarea
              id="kyc-documents"
              className="mt-1.5"
              rows={4}
              value={docsText}
              disabled={!editable}
              placeholder={t('kyc.field.documentsPlaceholder')}
              onChange={(event) => setDocsText(event.target.value)}
            />
            <p className="mt-1 text-xs text-muted-foreground">{t('kyc.field.documentsHint')}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('kyc.section.payout')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div>
            <Label htmlFor="kyc-bank">{t('kyc.field.payoutBankName')}</Label>
            <Input
              id="kyc-bank"
              className="mt-1.5"
              value={form.payoutBankName}
              disabled={!editable}
              onChange={(event) => update('payoutBankName', event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kyc-account-name">{t('kyc.field.payoutAccountName')}</Label>
            <Input
              id="kyc-account-name"
              className="mt-1.5"
              value={form.payoutAccountName}
              disabled={!editable}
              onChange={(event) => update('payoutAccountName', event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="kyc-account-no">{t('kyc.field.payoutAccountNo')}</Label>
            <Input
              id="kyc-account-no"
              className="mt-1.5"
              value={form.payoutAccountNo}
              disabled={!editable}
              onChange={(event) => update('payoutAccountNo', event.target.value)}
            />
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  )
}

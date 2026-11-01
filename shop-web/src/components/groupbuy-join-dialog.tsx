import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { payGroup } from '@/api/mall'
import { joinGroupbuy, type GroupbuyActivity, type GroupbuyItem, type JoinResult } from '@/api/marketing'
import {
  AddressFields,
  CHECKOUT_ADDRESS_MESSAGES,
  addressModeFor,
  addressFormFromAddress,
  checkoutAddressFromForm,
  emptyAddressForm,
  isAddressFormFilled,
  validateAddressForm,
} from '@/components/address-form'
import { Money } from '@/components/money'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { useCountriesQuery } from '@/lib/member'

export interface GroupbuyJoinDialogProps {
  open: boolean
  rule: GroupbuyItem | null
  activity: GroupbuyActivity | null
  onClose: () => void
}

export function GroupbuyJoinDialog({ open, rule, activity, onClose }: GroupbuyJoinDialogProps) {
  const { t, locale } = useI18n()
  const countriesQuery = useCountriesQuery()
  const [email, setEmail] = useState('')
  const [qty, setQty] = useState(1)
  const [showAddress, setShowAddress] = useState(false)
  const [address, setAddress] = useState(() => emptyAddressForm())
  const [errors, setErrors] = useState<Partial<Record<'email' | 'qty' | 'address', string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [failure, setFailure] = useState('')
  const [result, setResult] = useState<JoinResult | null>(null)
  const [paid, setPaid] = useState(false)

  useEffect(() => {
    if (!open) return
    setEmail('')
    setQty(1)
    setShowAddress(false)
    setAddress(addressFormFromAddress(null))
    setErrors({})
    setFailure('')
    setResult(null)
    setPaid(false)
  }, [open, rule?.id, activity?.id])

  const limit = rule ? Math.max(1, rule.perOrderLimit) : 1
  const mode = useMemo(
    () => addressModeFor(countriesQuery.countries, address.country),
    [countriesQuery.countries, address.country],
  )

  if (!open || !rule) return null

  const submit = async () => {
    const next: Partial<Record<'email' | 'qty' | 'address', string>> = {}
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) next.email = t('group.errEmail')
    if (qty < 1 || qty > limit) next.qty = t('group.errLimit')
    let payloadAddress = undefined
    if (showAddress && isAddressFormFilled(address)) {
      const fieldErrors = validateAddressForm(address, countriesQuery.countries, {
        requireRecipient: true,
        strictPhone: true,
        messages: CHECKOUT_ADDRESS_MESSAGES,
      })
      if (Object.keys(fieldErrors).length > 0) next.address = t('group.errAddress')
      payloadAddress = checkoutAddressFromForm(address, mode)
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    setFailure('')
    try {
      const joined = await joinGroupbuy({
        groupbuyId: rule.id,
        activityId: activity?.id,
        qty,
        email: email.trim(),
        address: payloadAddress,
      })
      setResult(joined)
      try {
        await payGroup(joined.groupId)
        setPaid(true)
      } catch (err) {
        setFailure(errorMessage(err))
      }
    } catch (err) {
      setFailure(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const field = (name: 'email' | 'qty' | 'address') =>
    errors[name] ? <span className="text-xs text-destructive">{errors[name]}</span> : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t('group.title')}
    >
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-border bg-background p-4 md:max-w-lg md:rounded-3xl md:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{t('group.title')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              <Money minor={rule.priceMinor} currency={rule.currency} expert={rule.currencyExpert} /> ·{' '}
              {t('product.groupMembers')}: {rule.minMembers}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border text-lg"
            aria-label={t('common.close')}
          >
            ×
          </button>
        </div>

        {result ? (
          <div className="mt-5 grid gap-3">
            <p className="text-sm font-medium text-primary">
              {paid ? t('group.success') : t('group.created')}
            </p>
            <p className="text-sm">
              {t('group.groupNo')}: <bdi className="font-mono">{result.groupNo}</bdi>
            </p>
            <p className="text-sm">
              {t('group.progress')}: {result.joined}/{result.target}
            </p>
            {failure ? <p className="text-xs text-destructive">{failure}</p> : null}
            <Link
              to={`/orders/lookup?groupNo=${encodeURIComponent(result.groupNo)}&email=${encodeURIComponent(email.trim())}`}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium"
            >
              {t('group.viewOrder')}
            </Link>
            <span className="text-xs text-muted-foreground">
              {new Date(result.expireAt).toLocaleString(locale)}
            </span>
          </div>
        ) : (
          <form
            className="mt-5 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault()
              void submit()
            }}
          >
            <label className="grid gap-1 text-sm">
              <span className="font-medium">{t('group.email')}</span>
              <input
                className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                inputMode="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
              />
              {field('email')}
            </label>

            <label className="grid gap-1 text-sm">
              <span className="font-medium">{t('group.qty')}</span>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={qty <= 1}
                  className="h-11 w-11 rounded-xl border border-border disabled:opacity-40"
                  aria-label={t('common.decrease')}
                >
                  −
                </button>
                <span className="min-w-10 text-center text-sm font-semibold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(limit, q + 1))}
                  disabled={qty >= limit}
                  className="h-11 w-11 rounded-xl border border-border disabled:opacity-40"
                  aria-label={t('common.increase')}
                >
                  +
                </button>
                <span className="text-xs text-muted-foreground">
                  {t('group.limit')}: {limit}
                </span>
              </span>
              {field('qty')}
            </label>

            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={showAddress}
                onChange={(e) => setShowAddress(e.target.checked)}
              />
              <span>{t('group.address')}</span>
            </label>
            {showAddress ? (
              <div className="rounded-2xl border border-border p-3">
                <AddressFields
                  idPrefix="groupbuy"
                  values={address}
                  countries={countriesQuery.countries}
                  errors={{}}
                  onChange={(name, value) => setAddress((prev) => ({ ...prev, [name]: value }))}
                  labels={{
                    country: 'checkout.address.country',
                    recipient: 'checkout.address.recipient',
                    phone: 'checkout.address.phone',
                    region1: 'checkout.address.province',
                    locality: 'checkout.address.city',
                    postalCode: 'checkout.address.postal',
                    street1: 'checkout.address.street',
                    freeText: 'checkout.address.freeText',
                  }}
                  requireRecipient
                />
                {field('address')}
              </div>
            ) : null}

            {failure ? <p className="text-xs text-destructive">{failure}</p> : null}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {submitting ? t('group.submitting') : t('group.submit')}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

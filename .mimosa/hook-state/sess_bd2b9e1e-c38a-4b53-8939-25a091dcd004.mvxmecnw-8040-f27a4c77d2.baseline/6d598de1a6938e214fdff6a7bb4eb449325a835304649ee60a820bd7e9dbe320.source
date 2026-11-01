import { useMemo, useState, type FormEvent, type HTMLInputAutoCompleteAttribute } from 'react'
import { Loader2 } from 'lucide-react'

import { useI18n, type MessageKey } from '@/i18n'
import { cn } from '@/lib/cn'
import { countryOptionLabel, ensureCountryOption, findCountry } from '@/lib/countries'
import type {
  Address,
  AddressInput,
  AddressMode,
  CheckoutAddress,
  CountryConfig,
} from '@/types/mall'

export type AddressFieldName =
  | 'country'
  | 'region1'
  | 'region2'
  | 'locality'
  | 'postalCode'
  | 'street1'
  | 'street2'
  | 'phone'
  | 'recipient'
  | 'freeText'

/**
 * 地址表单值。`recipient` 是收件人姓名：在账户地址簿里落库为 `nativeName`，
 * 在结算接口里提交为 `recipientName`，两处共用同一个字段，避免维护两套表单。
 */
export type AddressFormValues = Record<AddressFieldName, string>

export type AddressFieldErrors = Partial<Record<AddressFieldName, MessageKey>>

const FIELD_LABEL_KEYS: Record<AddressFieldName, MessageKey> = {
  country: 'account.field.country',
  region1: 'account.field.region1',
  region2: 'account.field.region2',
  locality: 'account.field.locality',
  postalCode: 'account.field.postalCode',
  street1: 'account.field.street1',
  street2: 'account.field.street2',
  phone: 'account.field.phone',
  recipient: 'account.field.nativeName',
  freeText: 'account.field.freeText',
}

const ADDRESS_FIELD_ORDER = Object.keys(FIELD_LABEL_KEYS) as AddressFieldName[]

/** 除国家以外任意字段非空，就认为用户填了收货地址。 */
const DETAIL_FIELDS = ADDRESS_FIELD_ORDER.filter((field) => field !== 'country')

/** 结构化模式下才显示的字段；自由文本模式不显示也不参与必填校验。 */
const STRUCTURED_ONLY: AddressFieldName[] = [
  'region1',
  'region2',
  'locality',
  'postalCode',
  'street1',
  'street2',
]

const COUNTRY_PATTERN = /^[A-Za-z]{2}$/
/** 结算接口对电话的硬要求：可带 + 前缀，6–15 位数字。 */
const PHONE_PATTERN = /^\+?[0-9]{6,15}$/

const EMPTY_ERRORS: AddressFieldErrors = {}

/** 校验文案可按场景替换：账户页与结算页的措辞不同。 */
export interface AddressMessageKeys {
  country: MessageKey
  postal: MessageKey
  phone: MessageKey
  required: MessageKey
  recipient: MessageKey
  street: MessageKey
}

export const ACCOUNT_ADDRESS_MESSAGES: AddressMessageKeys = {
  country: 'account.errRequired',
  postal: 'account.errPostal',
  phone: 'account.errPhone',
  required: 'account.errRequired',
  recipient: 'account.errRequired',
  street: 'account.errRequired',
}

export const CHECKOUT_ADDRESS_MESSAGES: AddressMessageKeys = {
  country: 'checkout.address.countryInvalid',
  postal: 'checkout.address.postalInvalid',
  phone: 'checkout.address.phoneInvalid',
  required: 'checkout.address.required',
  recipient: 'checkout.address.missing',
  street: 'checkout.address.missing',
}

const inputBase =
  'mt-1.5 w-full rounded-xl border bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2'
const inputNormal = 'border-border focus:border-primary focus:ring-primary/20'
const inputInvalid = 'border-destructive focus:border-destructive focus:ring-destructive/20'

function normalizeField(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]/g, '')
}

function patternMatches(value: string, pattern?: string): boolean {
  if (!pattern) return true
  try {
    return new RegExp(`^(?:${pattern})$`).test(value)
  } catch {
    // 后端给了无法解析的正则时不拦用户
    return true
  }
}

function requiredSet(config?: CountryConfig): Set<string> {
  return new Set((config?.required ?? []).map(normalizeField))
}

/** 字段是否显示必填星号；`requireRecipient` 用于结算的「收件人 + 详细地址成套」规则。 */
function isRequiredField(
  field: AddressFieldName,
  required: Set<string>,
  mode: AddressMode,
  requireRecipient: boolean,
): boolean {
  const keys = field === 'recipient' ? ['recipient', 'nativeName'] : [field]
  if (keys.some((key) => required.has(normalizeField(key)))) return true
  if (field === 'recipient') return requireRecipient && mode === 'structured'
  if (mode === 'free_text') return field === 'freeText' || field === 'phone'
  return field === 'street1'
}

export function emptyAddressForm(country = 'US'): AddressFormValues {
  return {
    country,
    region1: '',
    region2: '',
    locality: '',
    postalCode: '',
    street1: '',
    street2: '',
    phone: '',
    recipient: '',
    freeText: '',
  }
}

/** 地址簿条目 → 表单值；国家代码不在这里规范化，调用方按需用 findCountry 对齐。 */
export function addressFormFromAddress(address?: Address | null): AddressFormValues {
  if (!address) return emptyAddressForm()
  return {
    country: address.country ?? '',
    region1: address.region1 ?? '',
    region2: address.region2 ?? '',
    locality: address.locality ?? '',
    postalCode: address.postalCode ?? '',
    street1: address.street1 ?? '',
    street2: address.street2 ?? '',
    phone: address.phone ?? '',
    recipient: address.nativeName ?? '',
    freeText: address.freeText ?? '',
  }
}

export function isAddressFormFilled(values: AddressFormValues): boolean {
  return DETAIL_FIELDS.some((field) => values[field].trim() !== '')
}

export function addressModeFor(
  countries: readonly CountryConfig[],
  country: string,
): AddressMode {
  return findCountry(countries, country)?.mode ?? 'structured'
}

/** 表单值 → 地址簿提交体（账户页）。 */
export function addressInputFromForm(
  values: AddressFormValues,
  mode: AddressMode,
  isDefault = false,
): AddressInput {
  const freeTextMode = mode === 'free_text'
  return {
    country: values.country.trim(),
    region1: freeTextMode ? '' : values.region1.trim(),
    region2: freeTextMode ? '' : values.region2.trim(),
    locality: freeTextMode ? '' : values.locality.trim(),
    postalCode: freeTextMode ? '' : values.postalCode.trim(),
    street1: freeTextMode ? '' : values.street1.trim(),
    street2: freeTextMode ? '' : values.street2.trim(),
    freeText: freeTextMode ? values.freeText.trim() : '',
    phone: values.phone.trim(),
    nativeName: values.recipient.trim(),
    isDefault,
  }
}

/** 表单值 → 结算 `checkout.address`（游客与会员共用）。 */
export function checkoutAddressFromForm(
  values: AddressFormValues,
  mode: AddressMode,
): CheckoutAddress {
  const freeTextMode = mode === 'free_text'
  return {
    recipientName: freeTextMode ? '' : values.recipient.trim(),
    phone: values.phone.trim(),
    country: values.country.trim(),
    region1: freeTextMode ? '' : values.region1.trim(),
    region2: freeTextMode ? '' : values.region2.trim(),
    locality: freeTextMode ? '' : values.locality.trim(),
    postalCode: freeTextMode ? '' : values.postalCode.trim(),
    street1: freeTextMode ? '' : values.street1.trim(),
    street2: freeTextMode ? '' : values.street2.trim(),
    freeText: freeTextMode ? values.freeText.trim() : '',
  }
}

export interface AddressValidationOptions {
  /** 结算：收件人与街道（或自由文本）必须成套出现。 */
  requireRecipient?: boolean
  /** 结算：电话额外要求 `^\+?[0-9]{6,15}$`。 */
  strictPhone?: boolean
  messages?: AddressMessageKeys
}

/** 纯函数校验，字段错误直接给 i18n key，组件在旁边渲染。 */
export function validateAddressForm(
  values: AddressFormValues,
  countries: readonly CountryConfig[],
  options: AddressValidationOptions = {},
): AddressFieldErrors {
  const messages = options.messages ?? ACCOUNT_ADDRESS_MESSAGES
  const config = findCountry(countries, values.country)
  const mode = config?.mode ?? 'structured'
  const required = requiredSet(config)
  const requireRecipient = Boolean(options.requireRecipient)
  const errors: AddressFieldErrors = {}

  if (!COUNTRY_PATTERN.test(values.country.trim())) errors.country = messages.country

  for (const field of ADDRESS_FIELD_ORDER) {
    if (field === 'country') continue
    if (mode === 'free_text' && (STRUCTURED_ONLY.includes(field) || field === 'recipient')) continue
    if (mode === 'structured' && field === 'freeText') continue
    if (!values[field].trim() && isRequiredField(field, required, mode, requireRecipient)) {
      errors[field] = messages.required
    }
  }

  if (requireRecipient && mode === 'structured') {
    if (!errors.recipient && !values.recipient.trim()) errors.recipient = messages.recipient
    if (!errors.street1 && !values.street1.trim()) errors.street1 = messages.street
  }

  const postal = values.postalCode.trim()
  if (mode === 'structured' && postal && !patternMatches(postal, config?.postalPattern)) {
    errors.postalCode = messages.postal
  }

  const phone = values.phone.trim()
  if (phone) {
    const strictInvalid = Boolean(options.strictPhone) && !PHONE_PATTERN.test(phone)
    if (strictInvalid || !patternMatches(phone, config?.phonePattern)) {
      errors.phone = messages.phone
    }
  }

  return errors
}

interface TextFieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: MessageKey
  required?: boolean
  autoComplete?: HTMLInputAutoCompleteAttribute
  inputMode?: 'text' | 'tel' | 'numeric'
  className?: string
}

function TextField({
  id,
  label,
  value,
  onChange,
  error,
  required,
  autoComplete,
  inputMode,
  className,
}: TextFieldProps) {
  const { t } = useI18n()
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(inputBase, 'h-11', error ? inputInvalid : inputNormal)}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-destructive" role="alert">
          {t(error)}
        </p>
      ) : null}
    </div>
  )
}

export interface AddressFieldsProps {
  /** 同一页面可能出现多个实例（账户页 + 结算页），id 前缀保证唯一。 */
  idPrefix: string
  values: AddressFormValues
  countries: readonly CountryConfig[]
  errors?: AddressFieldErrors
  onChange: (field: AddressFieldName, value: string) => void
  /** 覆盖默认（账户页）字段文案，结算页换成 checkout.address.*。 */
  labels?: Partial<Record<AddressFieldName, MessageKey>>
  freeTextHintKey?: MessageKey
  showModeNote?: boolean
  /** 结算：结构化国家要求收件人必填，与 validateAddressForm 的 requireRecipient 对应。 */
  requireRecipient?: boolean
}

/**
 * 受控地址字段组：只渲染字段，不含 <form> 与按钮。
 * 账户页由 AddressForm 包一层表单；结算页直接嵌在结算表单里，避免嵌套 form。
 */
export function AddressFields({
  idPrefix,
  values,
  countries,
  errors = EMPTY_ERRORS,
  onChange,
  labels,
  freeTextHintKey = 'account.field.freeTextHint',
  showModeNote = true,
  requireRecipient = false,
}: AddressFieldsProps) {
  const { t, locale } = useI18n()
  const options = useMemo(
    () => ensureCountryOption(countries, values.country),
    [countries, values.country],
  )
  const config = findCountry(options, values.country)
  const mode = config?.mode ?? 'structured'
  const required = useMemo(() => requiredSet(config), [config])
  const requiredFor = (field: AddressFieldName): boolean =>
    isRequiredField(field, required, mode, requireRecipient)
  const labelFor = (field: AddressFieldName): string =>
    t(labels?.[field] ?? FIELD_LABEL_KEYS[field])

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label htmlFor={`${idPrefix}-country`} className="block text-sm font-medium">
          {labelFor('country')}
          <span className="text-destructive"> *</span>
        </label>
        <select
          id={`${idPrefix}-country`}
          value={values.country}
          onChange={(event) => onChange('country', event.target.value)}
          aria-invalid={Boolean(errors.country)}
          aria-describedby={errors.country ? `${idPrefix}-country-error` : undefined}
          className={cn(inputBase, 'h-11', errors.country ? inputInvalid : inputNormal)}
        >
          {options.map((item) => (
            <option key={item.country} value={item.country}>
              {countryOptionLabel(item.country, locale)}
            </option>
          ))}
        </select>
        {errors.country ? (
          <p
            id={`${idPrefix}-country-error`}
            className="mt-1.5 text-xs text-destructive"
            role="alert"
          >
            {t(errors.country)}
          </p>
        ) : null}
      </div>

      <TextField
        id={`${idPrefix}-phone`}
        label={labelFor('phone')}
        value={values.phone}
        onChange={(value) => onChange('phone', value)}
        error={errors.phone}
        required={requiredFor('phone')}
        autoComplete="tel"
        inputMode="tel"
      />

      {mode === 'structured' ? (
        <>
          <TextField
            id={`${idPrefix}-region1`}
            label={labelFor('region1')}
            value={values.region1}
            onChange={(value) => onChange('region1', value)}
            error={errors.region1}
            required={requiredFor('region1')}
            autoComplete="address-level1"
          />
          <TextField
            id={`${idPrefix}-locality`}
            label={labelFor('locality')}
            value={values.locality}
            onChange={(value) => onChange('locality', value)}
            error={errors.locality}
            required={requiredFor('locality')}
            autoComplete="address-level2"
          />
          <TextField
            id={`${idPrefix}-region2`}
            label={labelFor('region2')}
            value={values.region2}
            onChange={(value) => onChange('region2', value)}
            error={errors.region2}
            required={requiredFor('region2')}
            autoComplete="address-level3"
          />
          <TextField
            id={`${idPrefix}-postal`}
            label={labelFor('postalCode')}
            value={values.postalCode}
            onChange={(value) => onChange('postalCode', value)}
            error={errors.postalCode}
            required={requiredFor('postalCode')}
            autoComplete="postal-code"
          />
          <TextField
            id={`${idPrefix}-street1`}
            label={labelFor('street1')}
            value={values.street1}
            onChange={(value) => onChange('street1', value)}
            error={errors.street1}
            required={requiredFor('street1')}
            autoComplete="address-line1"
            className="sm:col-span-2"
          />
          <TextField
            id={`${idPrefix}-street2`}
            label={labelFor('street2')}
            value={values.street2}
            onChange={(value) => onChange('street2', value)}
            error={errors.street2}
            autoComplete="address-line2"
            className="sm:col-span-2"
          />
          <TextField
            id={`${idPrefix}-recipient`}
            label={labelFor('recipient')}
            value={values.recipient}
            onChange={(value) => onChange('recipient', value)}
            error={errors.recipient}
            required={requiredFor('recipient')}
            autoComplete="name"
            className="sm:col-span-2"
          />
        </>
      ) : (
        <>
          <div className="sm:col-span-2">
            <label htmlFor={`${idPrefix}-free-text`} className="block text-sm font-medium">
              {labelFor('freeText')}
              <span className="text-destructive"> *</span>
            </label>
            <textarea
              id={`${idPrefix}-free-text`}
              value={values.freeText}
              onChange={(event) => onChange('freeText', event.target.value)}
              rows={3}
              aria-invalid={Boolean(errors.freeText)}
              aria-describedby={
                errors.freeText ? `${idPrefix}-free-text-error` : `${idPrefix}-free-text-hint`
              }
              className={cn(
                inputBase,
                'min-h-[88px] py-2.5',
                errors.freeText ? inputInvalid : inputNormal,
              )}
            />
            {errors.freeText ? (
              <p
                id={`${idPrefix}-free-text-error`}
                className="mt-1.5 text-xs text-destructive"
                role="alert"
              >
                {t(errors.freeText)}
              </p>
            ) : (
              <p
                id={`${idPrefix}-free-text-hint`}
                className="mt-1.5 text-xs text-muted-foreground"
              >
                {t(freeTextHintKey)}
              </p>
            )}
          </div>
          {showModeNote ? (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              {t('account.freeTextModeNote')}
            </p>
          ) : null}
        </>
      )}
    </div>
  )
}

export interface AddressFormProps {
  initial?: Address | null
  countries: readonly CountryConfig[]
  saving: boolean
  error?: string | null
  onSubmit: (input: AddressInput) => void
  onCancel: () => void
}

/** 账户页地址表单：字段组 + 默认地址开关 + 保存/取消。 */
export function AddressForm({
  initial,
  countries,
  saving,
  error,
  onSubmit,
  onCancel,
}: AddressFormProps) {
  const { t } = useI18n()
  const [values, setValues] = useState<AddressFormValues>(() => addressFormFromAddress(initial))
  const [isDefault, setIsDefault] = useState(Boolean(initial?.isDefault))
  const [errors, setErrors] = useState<AddressFieldErrors>({})

  const setField = (field: AddressFieldName, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return

    const next = validateAddressForm(values, countries)
    setErrors(next)
    if (Object.keys(next).length > 0) return

    onSubmit(addressInputFromForm(values, addressModeFor(countries, values.country), isDefault))
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-4 rounded-2xl border border-border bg-muted/30 p-4 md:p-5"
    >
      <AddressFields
        idPrefix="account-address"
        values={values}
        countries={countries}
        errors={errors}
        onChange={setField}
      />

      <label className="mt-4 flex min-h-11 items-center gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(event) => setIsDefault(event.target.checked)}
          className="h-5 w-5 rounded border-border accent-primary"
        />
        {t('account.isDefault')}
      </label>

      {error ? (
        <p
          className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="inline-flex h-11 items-center justify-center rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t('account.cancel')}
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {saving ? t('account.savingAddress') : t('account.saveAddress')}
        </button>
      </div>
    </form>
  )
}

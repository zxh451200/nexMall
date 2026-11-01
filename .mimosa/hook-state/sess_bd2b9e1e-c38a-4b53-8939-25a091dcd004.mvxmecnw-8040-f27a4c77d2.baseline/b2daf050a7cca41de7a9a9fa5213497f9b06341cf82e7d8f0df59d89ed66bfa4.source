import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Globe2,
  Loader2,
  Mail,
  MapPin,
  Plus,
  ShoppingBag,
  Sparkles,
  TicketPercent,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { checkCoupon, fetchPayStatus, fetchQuote, payGroup, submitCheckout } from '@/api/mall'
import {
  AddressFields,
  addressFormFromAddress,
  addressModeFor,
  CHECKOUT_ADDRESS_MESSAGES,
  checkoutAddressFromForm,
  emptyAddressForm,
  isAddressFormFilled,
  validateAddressForm,
  type AddressFieldErrors,
  type AddressFieldName,
  type AddressFormValues,
} from '@/components/address-form'
import { Money } from '@/components/money'
import { SmartImage } from '@/components/smart-image'
import { EmptyState, ErrorState } from '@/components/states'
import { StatusBadge } from '@/components/status-badge'
import { useI18n, type MessageKey } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { track } from '@/lib/analytics'
import { addressHeadline } from '@/lib/address'
import { cn } from '@/lib/cn'
import {
  countryName,
  findCountry,
  MARKET_DEFAULT_COUNTRY,
  MARKETS,
} from '@/lib/countries'
import { coverUrl } from '@/lib/cover'
import { THUMB_IMAGE_WIDTHS, variantSrcSet } from '@/lib/image-variant'
import { formatDateTime } from '@/lib/date'
import { getMarket, setMarket as persistMarket } from '@/lib/market'
import { useAddressesQuery, useCountriesQuery, useMemberQuery } from '@/lib/member'
import { formatNumber } from '@/lib/money'
import { cartCount, useCartQuery } from '@/lib/queries'
import { clearAnonToken, getAnonToken, useMemberToken } from '@/lib/session'
import { clearSkuArt, getSkuArt } from '@/lib/sku-art'
import type { Address, CheckoutAddress, CheckoutGroup, Market, Order, PayResult } from '@/types/mall'
import { usePageTitle } from '@/lib/use-page-title'

/** sessionStorage key：跳收银台前暂存结账上下文（groupId → group + email）。 */
const payStateKey = (groupId: string) => `mall:pay:${groupId}`

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const MARKET_LABEL_KEYS: Record<Market, MessageKey> = {
  US: 'checkout.market.US',
  CN: 'checkout.market.CN',
  EU: 'checkout.market.EU',
  SA: 'checkout.market.SA',
}

const TAX_SCHEME_KEYS: Record<string, MessageKey> = {
  vat: 'checkout.taxScheme.vat',
  gst: 'checkout.taxScheme.gst',
  sales: 'checkout.taxScheme.salesTax',
  salestax: 'checkout.taxScheme.salesTax',
  duty: 'checkout.taxScheme.duty',
  none: 'checkout.taxScheme.none',
  exempt: 'checkout.taxScheme.exempt',
}

function taxSchemeKey(scheme: string): string {
  return scheme.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')
}

const COUPON_REASON_KEYS: Record<string, MessageKey> = {
  not_found: 'coupon.reason.notFound',
  not_started: 'coupon.reason.notStarted',
  expired: 'coupon.reason.expired',
  disabled: 'coupon.reason.disabled',
  below_min: 'coupon.reason.belowMin',
  sold_out: 'coupon.reason.soldOut',
  per_member: 'coupon.reason.perMember',
  login_required: 'coupon.reason.loginRequired',
  invalid_type: 'coupon.reason.invalidType',
}

function couponReasonKey(reason: string): MessageKey {
  return COUPON_REASON_KEYS[reason.trim().toLowerCase()] ?? 'coupon.reason.unknown'
}

function normalizeCouponCode(value: string): string {
  return value.trim().replace(/\s+/g, '').toUpperCase()
}

function providerLabel(provider: string | null | undefined, fallback: string): string {
  const value = (provider ?? '').trim()
  if (!value) return fallback
  const normalized = value.toLowerCase()
  if (normalized === 'mock' || normalized === 'mockpay' || normalized === 'simulated') {
    return fallback
  }
  return value
}

function OrderCard({ order, status }: { order: Order; status: string }) {
  const { t, locale } = useI18n()

  return (
    <div className="rounded-2xl border border-border bg-background p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
            {t('order.no')}
          </p>
          <p className="mt-0.5 truncate font-mono text-sm font-semibold text-foreground">
            <bdi>{order.orderNo}</bdi>
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      {order.items && order.items.length > 0 ? (
        <ul className="mt-3 space-y-2 border-t border-border pt-3">
          {order.items.map((line, index) => {
            const amount =
              line.totalMinor ??
              (line.unitMinor != null && line.qty != null ? line.unitMinor * line.qty : undefined)
            return (
              <li
                key={`${order.id}-${index}`}
                className="flex items-start justify-between gap-3 text-sm"
              >
                <span className="min-w-0 line-clamp-2 text-muted-foreground">
                  {line.title || t('common.product')}
                  <span className="ms-1 text-xs">
                    <bdi>× {formatNumber(line.qty ?? 1, locale)}</bdi>
                  </span>
                </span>
                {amount != null ? (
                  <Money
                    minor={amount}
                    currency={line.currency || order.currency}
                    expert={line.currencyExpert ?? order.currencyExpert}
                    className="shrink-0 font-medium text-foreground"
                  />
                ) : null}
              </li>
            )
          })}
        </ul>
      ) : null}

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm">
        <span className="text-muted-foreground">{t('order.amount')}</span>
        <Money
          minor={order.totalMinor}
          currency={order.currency}
          expert={order.currencyExpert}
          className="font-semibold text-foreground"
        />
      </div>
    </div>
  )
}

function AddressOption({
  address,
  selected,
  onSelect,
}: {
  address: Address
  selected: boolean
  onSelect: () => void
}) {
  const { t, locale } = useI18n()
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'w-full rounded-2xl border p-3 text-start transition',
        selected
          ? 'border-primary bg-primary/5'
          : 'border-border hover:border-primary/50',
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block text-sm font-medium">
            <bdi>{addressHeadline(address) || address.nativeName || '—'}</bdi>
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            <bdi>{countryName(address.country, locale)}</bdi>
            {address.postalCode ? (
              <>
                {' · '}
                <bdi>{address.postalCode}</bdi>
              </>
            ) : null}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {address.isDefault ? (
            <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              {t('account.defaultBadge')}
            </span>
          ) : null}
          {selected ? <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" /> : null}
        </span>
      </span>
    </button>
  )
}

export function CheckoutPage() {  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const cartQuery = useCartQuery()
  const cart = cartQuery.data
  const items = useMemo(() => cart?.items ?? [], [cart])
  const count = cartCount(cart)

  const memberToken = useMemberToken()
  const memberQuery = useMemberQuery()
  const addressesQuery = useAddressesQuery()
  const countriesQuery = useCountriesQuery()

  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<MessageKey | null>(null)
  const [market, setMarket] = useState<Market>(() => getMarket())
  // 收货地址表单同时承载「计价国家」：country 只有一个来源，避免报价与地址打架。
  const [addressValues, setAddressValues] = useState<AddressFormValues>(() =>
    emptyAddressForm(MARKET_DEFAULT_COUNTRY[getMarket()]),
  )
  const [addressErrors, setAddressErrors] = useState<AddressFieldErrors>({})
  const [addressSource, setAddressSource] = useState<'saved' | 'manual'>('saved')
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [submittedAddress, setSubmittedAddress] = useState<CheckoutAddress | null>(null)
  const [group, setGroup] = useState<CheckoutGroup | null>(null)
  const [paid, setPaid] = useState<PayResult | null>(null)
  const [paidAt, setPaidAt] = useState<Date | null>(null)
  const [couponInput, setCouponInput] = useState('')
  const [coupon, setCoupon] = useState<{ code: string; discountMinor: number } | null>(null)
  const [couponError, setCouponError] = useState<MessageKey | null>(null)
  const idemKeyRef = useRef<string | null>(null)
  const autoAddressRef = useRef(false)
  const addressTouchedRef = useRef(false)
  const emailPrefilledRef = useRef(false)
  const addressSectionRef = useRef<HTMLElement | null>(null)

  // 默认地址置顶，其余按接口顺序。
  const addresses = useMemo(() => {
    const list = addressesQuery.data ?? []
    const defaults = list.filter((item) => item.isDefault)
    if (defaults.length === 0) return list
    return [...defaults, ...list.filter((item) => !item.isDefault)]
  }, [addressesQuery.data])

  const country = addressValues.country

  // 地址里的国家代码可能大小写不一致，落到国家列表里的规范写法。
  // 登录后默认选中默认地址并填入表单；用户已经开始手填就不覆盖。
  useEffect(() => {
    if (!memberToken || autoAddressRef.current || addresses.length === 0) return
    autoAddressRef.current = true
    if (addressTouchedRef.current) return
    const preferred = addresses.find((item) => item.isDefault) ?? addresses[0]
    if (!preferred) return
    const matched = findCountry(countriesQuery.countries, preferred.country)
    setSelectedAddressId(preferred.id)
    setAddressSource('saved')
    setAddressValues((current) => {
      const form = addressFormFromAddress({
        ...preferred,
        country: matched?.country ?? preferred.country,
      })
      return form.country ? form : { ...form, country: current.country }
    })
  }, [memberToken, addresses, countriesQuery.countries])

  const memberEmail = memberToken ? memberQuery.data?.email ?? '' : ''
  useEffect(() => {
    if (!memberEmail || emailPrefilledRef.current) return
    emailPrefilledRef.current = true
    setEmail((current) => current || memberEmail)
  }, [memberEmail])

  const quoteItems = useMemo(
    () => items.map((item) => ({ skuId: item.skuId, qty: item.qty })),
    [items],
  )
  const itemsSignature = quoteItems.map((item) => `${item.skuId}:${item.qty}`).join('|')

  const quoteQuery = useQuery({
    queryKey: ['quote', market, country, itemsSignature],
    queryFn: () => fetchQuote({ market, country, items: quoteItems }),
    enabled: quoteItems.length > 0,
    retry: 0,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
  const quote = quoteQuery.data

  const currency = quote?.currency || cart?.currency || 'CNY'
  const expert = quote?.currencyExpert ?? cart?.currencyExpert ?? 2
  const subtotalMinor = quote?.subtotalMinor ?? cart?.totalMinor ?? 0
  const taxMinor = quote?.taxMinor
  const totalMinor = quote?.totalMinor ?? cart?.totalMinor ?? 0
  const couponDiscount = coupon?.discountMinor ?? 0
  // 前端只做展示估算；最终金额以 checkout 服务的重算结果为准。
  const payableMinor = Math.max(0, totalMinor - couponDiscount)

  const taxSchemes = useMemo(() => {
    const seen = new Set<string>()
    for (const line of quote?.lines ?? []) {
      const scheme = line.taxScheme?.trim()
      if (scheme) seen.add(scheme)
    }
    return Array.from(seen)
  }, [quote])

  const taxSchemeLabel = (scheme: string): string => {
    const key = TAX_SCHEME_KEYS[taxSchemeKey(scheme)]
    return key ? t(key) : scheme
  }

  const couponMutation = useMutation({
    mutationFn: (input: { code: string; subtotalMinor: number }) => checkCoupon(input),
    onSuccess: (result, variables) => {
      idemKeyRef.current = null
      if (result.valid) {
        setCoupon({ code: variables.code, discountMinor: result.discountMinor })
        setCouponInput(variables.code)
        setCouponError(null)
        return
      }
      setCoupon(null)
      setCouponError(couponReasonKey(result.reason))
    },
    onError: () => {
      idemKeyRef.current = null
      setCoupon(null)
      setCouponError('coupon.checkFailed')
    },
  })

  // 商品、市场或国家变化都会触发重新报价，券状态一并重置，避免用旧小计算出的优惠。
  useEffect(() => {
    setCoupon(null)
    setCouponError(null)
    setCouponInput('')
    idemKeyRef.current = null
  }, [market, country, itemsSignature])

  usePageTitle(
    paid ? 'checkout.paidPageTitle' : group ? 'checkout.confirmPageTitle' : 'checkout.pageTitle',
  )

  // 异步支付回跳：?pay=<groupId> 时恢复结账上下文（收银台"返回商家"带回）。
  const payParam = useMemo(() => new URLSearchParams(window.location.search).get('pay'), [])
  useEffect(() => {
    if (!payParam) return
    try {
      const raw = sessionStorage.getItem(payStateKey(payParam))
      if (!raw) return
      const saved = JSON.parse(raw) as { group?: CheckoutGroup; email?: string }
      if (saved.group) setGroup(saved.group)
      if (saved.email) setEmail(saved.email)
    } catch {
      // 恢复失败不阻塞：用户仍可用订单查询兜底。
    }
  }, [payParam])

  // 轮询支付状态（2s）：正常路径事件已落账，这里只兜事件丢失的场景。
  const payStatusQuery = useQuery({
    queryKey: ['pay-status', payParam],
    queryFn: () => fetchPayStatus(payParam as string),
    enabled: !!payParam && !paid,
    refetchInterval: 2000,
    retry: 1,
  })
  const polled = payStatusQuery.data
  useEffect(() => {
    if (!polled || paid) return
    if (polled.payStatus !== 'paid') return
    setPaid(polled)
    setPaidAt(new Date())
    try {
      if (payParam) sessionStorage.removeItem(payStateKey(payParam))
    } catch {
      // ignore
    }
    void queryClient.invalidateQueries({ queryKey: ['member'] })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [polled, paid, payParam, queryClient])

  const checkoutMutation = useMutation({
    mutationFn: (input: {
      anonToken: string
      email: string
      idemKey: string
      market: Market
      country: string
      couponCode?: string
      address?: CheckoutAddress
    }) => submitCheckout(input),
    onSuccess: (data) => {
      setGroup(data)
      track('begin_checkout', {
        groupId: data.groupId,
        props: { totalMinor: data.totalMinor, currency: data.currency },
      })
      const token = getAnonToken()
      if (token) {
        void queryClient.invalidateQueries({ queryKey: ['cart'] })
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
  })

  const payMutation = useMutation({
    mutationFn: (groupId: string) => payGroup(groupId),
    onSuccess: (data) => {
      if (data.payUrl && data.payStatus !== 'paid') {
        // 异步支付：先暂存结账上下文（收银台跳走再回来后恢复），清掉购物车，
        // 然后整页跳收银台；支付结果由 payment.succeeded 事件落账，本页轮询兜底。
        try {
          sessionStorage.setItem(
            payStateKey(data.groupId),
            JSON.stringify({ group, email: email.trim() }),
          )
        } catch {
          // 存储失败不影响跳转，回来后走订单查询兜底。
        }
        clearAnonToken()
        clearSkuArt()
        queryClient.removeQueries({ queryKey: ['cart'] })
        // 累计实付变化可能触发等级升级，账户页的等级/积分缓存一并失效。
        void queryClient.invalidateQueries({ queryKey: ['member'] })
        window.location.assign(data.payUrl)
        return
      }
      setPaid(data)
      setPaidAt(new Date())
      track('purchase', {
        groupId: data.groupId,
        props: { totalMinor: data.totalMinor, currency: data.currency },
      })
      clearAnonToken()
      clearSkuArt()
      queryClient.removeQueries({ queryKey: ['cart'] })
      void queryClient.invalidateQueries({ queryKey: ['member'] })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
  })

  const setAddressTouched = (touched: boolean) => {
    addressTouchedRef.current = touched
  }

  const handleMarketChange = (next: Market) => {
    if (next === market) return
    setMarket(next)
    persistMarket(next)
    setSelectedAddressId(null)
    setAddressErrors({})
    setAddressTouched(false)
    idemKeyRef.current = null
    const nextCountry = MARKET_DEFAULT_COUNTRY[next]
    if (nextCountry) setAddressValues(emptyAddressForm(nextCountry))
  }

  const handleSelectAddress = (address: Address) => {
    const matched = findCountry(countriesQuery.countries, address.country)
    setSelectedAddressId(address.id)
    setAddressSource('saved')
    setAddressErrors({})
    setAddressTouched(false)
    setAddressValues(
      addressFormFromAddress({ ...address, country: matched?.country ?? address.country }),
    )
  }

  /** 地址表单改动：切换国家时同步报价国家，结构化/自由文本切换则清掉不适用的字段。 */
  const handleAddressChange = (field: AddressFieldName, value: string) => {
    if (field === 'country') {
      const nextMode = addressModeFor(countriesQuery.countries, value)
      const prevMode = addressModeFor(countriesQuery.countries, addressValues.country)
      setAddressValues((current) =>
        nextMode === prevMode
          ? { ...current, country: value }
          : { ...emptyAddressForm(value), phone: current.phone },
      )
      setSelectedAddressId(null)
      setAddressErrors({})
      idemKeyRef.current = null
      return
    }
    setAddressTouched(true)
    setAddressValues((current) => ({ ...current, [field]: value }))
    setAddressErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const useNewAddress = () => {
    setAddressSource('manual')
    setSelectedAddressId(null)
    setAddressErrors({})
    setAddressTouched(false)
    setAddressValues(emptyAddressForm(addressValues.country))
  }

  const useSavedAddresses = () => {
    setAddressSource('saved')
    setAddressErrors({})
  }

  const applyCoupon = () => {
    if (couponMutation.isPending || quoteQuery.isFetching) return
    const code = normalizeCouponCode(couponInput)
    if (!code) {
      setCoupon(null)
      setCouponError(null)
      return
    }
    couponMutation.mutate({ code, subtotalMinor })
  }

  const clearCoupon = () => {
    setCouponInput('')
    setCoupon(null)
    setCouponError(null)
    couponMutation.reset()
    idemKeyRef.current = null
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (checkoutMutation.isPending) return

    // 地址整块留空 → 不传 address，保留游客快速下单。
    const addressFilled = isAddressFormFilled(addressValues)
    const nextAddressErrors = addressFilled
      ? validateAddressForm(addressValues, countriesQuery.countries, {
          requireRecipient: true,
          strictPhone: true,
          messages: CHECKOUT_ADDRESS_MESSAGES,
        })
      : {}
    setAddressErrors(nextAddressErrors)
    const addressInvalid = Object.keys(nextAddressErrors).length > 0

    const value = email.trim()
    const emailInvalid = !EMAIL_PATTERN.test(value)
    setEmailError(emailInvalid ? 'checkout.emailInvalid' : null)

    if (addressInvalid) {
      addressSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    if (emailInvalid) return

    const token = getAnonToken()
    if (!token) {
      setEmailError('checkout.cartExpired')
      return
    }
    if (items.length === 0) {
      setEmailError('checkout.cartEmpty')
      return
    }
    if (!idemKeyRef.current) idemKeyRef.current = crypto.randomUUID()

    const delivery = addressFilled
      ? checkoutAddressFromForm(
          addressValues,
          addressModeFor(countriesQuery.countries, addressValues.country),
        )
      : undefined
    setSubmittedAddress(delivery ?? null)

    checkoutMutation.mutate({
      anonToken: token,
      email: value,
      idemKey: idemKeyRef.current,
      market,
      country,
      couponCode: coupon?.code || undefined,
      address: delivery,
    })
  }

  if (paid && group) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-5 pb-24 pt-10 md:px-8 md:pt-14">
        <div className="rounded-3xl border border-border bg-card p-6 text-center md:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-5 text-4xl tracking-[-0.04em] md:text-5xl">
            {t('checkout.paidTitle')}
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {t('checkout.paidEmail', { email: email.trim() || t('common.notFilled') })}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{t('checkout.paidMock')}</p>

          {paid.pointsEarned != null && paid.pointsEarned > 0 ? (
            <div className="mt-5 flex justify-center">
              <p
                className="inline-flex items-center gap-2 rounded-2xl bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary"
                role="status"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {t('points.earnedOnOrder', {
                  count: formatNumber(paid.pointsEarned, locale),
                })}
              </p>
            </div>
          ) : null}

          {submittedAddress ? (
            <div className="mx-auto mt-5 max-w-md rounded-2xl border border-border bg-background px-4 py-3 text-start">
              <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                {t('checkout.address.shipTo')}
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                <bdi>
                  {submittedAddress.recipientName ||
                    submittedAddress.freeText ||
                    t('common.notFilled')}
                </bdi>
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                <bdi>
                  {[submittedAddress.locality, countryName(submittedAddress.country, locale)]
                    .filter(Boolean)
                    .join(' · ')}
                </bdi>
              </p>
            </div>
          ) : null}

          <div className="mt-6 grid gap-4 rounded-2xl bg-muted/60 p-4 text-start text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                {t('checkout.groupNo')}
              </p>
              <p className="mt-1 truncate font-mono font-semibold">
                <bdi>{group.groupNo}</bdi>
              </p>
            </div>
            <div>
              <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                {t('checkout.payAmount')}
              </p>
              <p className="mt-1 font-semibold text-primary">
                <Money
                  minor={paid.totalMinor}
                  currency={paid.currency}
                  expert={paid.currencyExpert}
                />
              </p>
            </div>
            {group.taxMinor != null ? (
              <div>
                <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                  {t('checkout.quoteTax')}
                </p>
                <p className="mt-1 font-semibold">
                  <Money
                    minor={group.taxMinor}
                    currency={group.currency}
                    expert={group.currencyExpert}
                  />
                </p>
              </div>
            ) : null}
            {group.tierDiscountMinor != null && group.tierDiscountMinor > 0 ? (
              <div>
                <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                  {t('tier.checkoutLine')}
                </p>
                <p className="mt-1 font-semibold text-primary">
                  <span aria-hidden="true">-</span>
                  <Money
                    minor={group.tierDiscountMinor}
                    currency={group.currency}
                    expert={group.currencyExpert}
                  />
                </p>
              </div>
            ) : null}
            {group.discountMinor != null && group.discountMinor > 0 ? (
              <div>
                <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                  {t('coupon.discount')}
                </p>
                <p className="mt-1 font-semibold text-primary">
                  <span aria-hidden="true">-</span>
                  <Money
                    minor={group.discountMinor}
                    currency={group.currency}
                    expert={group.currencyExpert}
                  />
                </p>
              </div>
            ) : null}
            <div>
              <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                {t('checkout.provider')}
              </p>
              <p className="mt-1">
                {providerLabel(paid.provider, t('checkout.mockProvider'))}
              </p>
            </div>
            <div className="min-w-0">
              <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                {t('checkout.txnId')}
              </p>
              <p className="mt-1 truncate font-mono text-xs">
                <bdi>{paid.providerTxnId || '—'}</bdi>
              </p>
            </div>
            {paidAt ? (
              <div className="min-w-0 sm:col-span-2">
                <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                  {t('checkout.paidAt')}
                </p>
                <p className="mt-1 text-xs">
                  <time dateTime={paidAt.toISOString()}>
                    <bdi>{formatDateTime(paidAt, locale)}</bdi>
                  </time>
                </p>
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 text-sm">
            <span className="text-muted-foreground">{t('checkout.payStatus')}</span>
            <StatusBadge status={paid.payStatus || paid.status || 'paid'} />
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {group.orders.map((order) => (
            <OrderCard key={order.id} order={order} status="paid" />
          ))}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            to="/"
            className="inline-flex h-12 items-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
          >
            {t('checkout.continue')}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </div>
    )
  }

  // 无本地上下文的回跳（新标签页 / 清理过存储）：轮询已确认支付，渲染轻量成功卡，
  // 避免这类回跳落进「购物袋为空」。完整面板（子单/地址）仅在本地有结账上下文时渲染。
  if (paid) {
    return (
      <div className="mx-auto w-full max-w-[900px] px-5 pb-24 pt-10 md:px-8 md:pt-14">
        <div className="rounded-3xl border border-border bg-card p-6 text-center md:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-5 text-4xl tracking-[-0.04em] md:text-5xl">
            {t('checkout.paidTitle')}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">{t('checkout.paidMock')}</p>

          <div className="mx-auto mt-6 grid max-w-md gap-3 rounded-2xl bg-muted/60 p-4 text-start text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{t('checkout.groupNo')}</span>
              <span className="min-w-0 truncate font-mono">{paid.groupId}</span>
            </div>
            {paid.paymentNo ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{t('checkout.paymentNo')}</span>
                <span className="min-w-0 truncate font-mono">{paid.paymentNo}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">{t('checkout.payStatus')}</span>
              <StatusBadge status={paid.payStatus || paid.status || 'paid'} />
            </div>
          </div>

          {paid.pointsEarned != null && paid.pointsEarned > 0 ? (
            <div className="mt-5 flex justify-center">
              <p
                className="inline-flex items-center gap-2 rounded-2xl bg-primary/10 px-4 py-2.5 text-sm font-semibold text-primary"
                role="status"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {t('points.earnedOnOrder', {
                  count: formatNumber(paid.pointsEarned, locale),
                })}
              </p>
            </div>
          ) : null}

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/account"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              {t('account.ordersTitle')}
            </Link>
            <Link
              to="/"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-foreground px-6 text-sm font-semibold text-foreground transition hover:border-primary hover:text-primary"
            >
              {t('checkout.continue')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (group) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-5 pb-24 pt-8 md:px-8 md:pt-10">
        <div>
          <p className="eyebrow text-[11px] font-semibold tracking-[0.2em] text-muted-foreground">
            {t('checkout.eyebrow')}
          </p>
          <h1 className="font-display mt-3 text-4xl tracking-[-0.04em] md:text-5xl">
            {t('checkout.confirmTitle')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('checkout.confirmSubtitle')}</p>
        </div>

        <div className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="eyebrow text-[11px] tracking-wide text-muted-foreground">
                {t('checkout.groupNo')}
              </p>
              <p className="mt-1 truncate font-mono text-sm font-semibold">
                <bdi>{group.groupNo}</bdi>
              </p>
              {group.couponCode ? (
                <p className="mt-1 text-xs text-primary">
                  {t('coupon.appliedLabel')}: <bdi>{group.couponCode}</bdi>
                </p>
              ) : null}
            </div>
            <StatusBadge status="pending_payment" />
          </div>

          <dl className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
            {group.taxMinor != null ? (
              <div className="flex items-center justify-between gap-3 text-muted-foreground">
                <dt>{t('checkout.quoteTax')}</dt>
                <dd>
                  <Money
                    minor={group.taxMinor}
                    currency={group.currency}
                    expert={group.currencyExpert}
                  />
                </dd>
              </div>
            ) : null}
            {group.tierDiscountMinor != null && group.tierDiscountMinor > 0 ? (
              <div className="flex items-center justify-between gap-3 text-primary">
                <dt>{t('tier.checkoutLine')}</dt>
                <dd className="font-medium">
                  <span aria-hidden="true">-</span>
                  <Money
                    minor={group.tierDiscountMinor}
                    currency={group.currency}
                    expert={group.currencyExpert}
                  />
                </dd>
              </div>
            ) : null}
            {group.discountMinor != null && group.discountMinor > 0 ? (
              <div className="flex items-center justify-between gap-3 text-primary">
                <dt>{t('coupon.discount')}</dt>
                <dd className="font-medium">
                  <span aria-hidden="true">-</span>
                  <Money
                    minor={group.discountMinor}
                    currency={group.currency}
                    expert={group.currencyExpert}
                  />
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">{t('checkout.payTotal')}</dt>
              <dd className="text-lg font-semibold text-primary">
                <Money
                  minor={group.totalMinor}
                  currency={group.currency}
                  expert={group.currencyExpert}
                />
              </dd>
            </div>
          </dl>

          <div className="mt-5 space-y-3">
            {group.orders.map((order) => (
              <OrderCard key={order.id} order={order} status={order.status || 'created'} />
            ))}
          </div>

          <button
            type="button"
            onClick={() => payMutation.mutate(group.groupId)}
            disabled={payMutation.isPending}
            className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {payMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <CreditCard className="h-4 w-4" aria-hidden="true" />
            )}
            {payMutation.isPending ? t('checkout.paying') : t('checkout.payNow')}
          </button>

          {payMutation.isError ? (
            <p
              className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {errorMessage(payMutation.error)}
            </p>
          ) : null}

          <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
            {t('checkout.payHint')}
          </p>
        </div>
      </div>
    )
  }

  if (cartQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 md:px-6 md:py-10">
        <div className="h-7 w-40 animate-pulse rounded bg-muted" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <div className="h-48 animate-pulse rounded-3xl bg-muted" />
            <div className="h-56 animate-pulse rounded-3xl bg-muted" />
          </div>
          <div className="h-64 animate-pulse rounded-3xl bg-muted" />
        </div>
      </div>
    )
  }

  if (cartQuery.isError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
        <ErrorState
          message={errorMessage(cartQuery.error)}
          onRetry={() => void cartQuery.refetch()}
        />
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 md:px-6">
        <EmptyState
          icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
          title={t('checkout.emptyTitle')}
          description={t('checkout.emptyBody')}
          action={
            <Link
              to="/"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              {t('cart.browse')}
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pb-24 pt-8 md:px-8 md:pt-10">
      <nav
        className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-muted-foreground"
        aria-label={t('common.breadcrumb')}
      >
        <Link
          to="/cart"
          className="inline-flex h-9 items-center gap-1.5 pe-2 transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          {t('cart.title')}
        </Link>
        <span aria-hidden="true" className="text-border">
          /
        </span>
        <span className="text-foreground">{t('checkout.crumb')}</span>
      </nav>

      <h1 className="font-display mt-4 text-4xl tracking-[-0.04em] md:text-6xl">
        {t('checkout.title')}
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">{t('checkout.subtitle')}</p>

      <section className="mt-8 border border-border bg-card p-5 md:p-6">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Globe2 className="h-4 w-4 text-primary" aria-hidden="true" />
          {t('checkout.marketCountryTitle')}
        </h2>

        <div className="mt-4">
          <span id="checkout-market-label" className="block text-sm font-medium">
            {t('checkout.market')}
          </span>
          <div
            role="group"
            aria-labelledby="checkout-market-label"
            className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 sm:grid-cols-4"
          >
            {MARKETS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleMarketChange(item)}
                aria-pressed={market === item}
                className={cn(
                  'inline-flex h-11 items-center justify-center rounded-lg px-2 text-sm font-medium transition',
                  market === item
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t(MARKET_LABEL_KEYS[item])}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('checkout.pricingCountry', { country: countryName(country, locale) })}</span>
          <span aria-hidden="true">·</span>
          <span>{t('checkout.pricingCountryHint')}</span>
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start"
      >
        <div className="space-y-4">
          <section
            id="checkout-address"
            ref={addressSectionRef}
            className="rounded-3xl border border-border bg-card p-5 md:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-base font-semibold">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  {t('checkout.addressTitle')}
                </h2>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  {t('checkout.addressHint')}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  {t('checkout.address.optional')}
                </span>
                {memberToken ? (
                  <Link
                    to="/account"
                    className="inline-flex h-11 items-center rounded-full px-3 text-xs font-semibold text-primary transition hover:bg-primary/10"
                  >
                    {t('checkout.addressManage')}
                  </Link>
                ) : null}
              </div>
            </div>

            {memberToken ? (
              addressesQuery.isLoading ? (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <div className="h-20 animate-pulse rounded-2xl bg-muted" />
                  <div className="h-20 animate-pulse rounded-2xl bg-muted" />
                </div>
              ) : addressesQuery.isError ? (
                <div className="mt-4 rounded-xl bg-destructive/10 px-3 py-2.5">
                  <p className="text-xs text-destructive">{t('checkout.addressFailed')}</p>
                  <p className="mt-1 break-words text-xs text-muted-foreground">
                    {errorMessage(addressesQuery.error)}
                  </p>
                </div>
              ) : addresses.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-border px-3 py-3 text-xs text-muted-foreground">
                  {t('checkout.addressEmpty')}
                </p>
              ) : addressSource === 'saved' ? (
                <div className="mt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t('checkout.address.saved')}
                    </p>
                    <button
                      type="button"
                      onClick={useNewAddress}
                      className="inline-flex h-11 items-center gap-1 rounded-full px-3 text-xs font-semibold text-primary transition hover:bg-primary/10"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('checkout.address.useNew')}
                    </button>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {addresses.map((address) => (
                      <AddressOption
                        key={address.id}
                        address={address}
                        selected={selectedAddressId === address.id}
                        onSelect={() => handleSelectAddress(address)}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={useSavedAddresses}
                    className="inline-flex h-11 items-center rounded-xl border border-border bg-card px-4 text-xs font-semibold text-foreground transition hover:border-primary/50"
                  >
                    {t('checkout.address.useSaved')}
                  </button>
                </div>
              )
            ) : (
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                {t('checkout.guestAddressHint')}
              </p>
            )}

            <div className="mt-4">
              <AddressFields
                idPrefix="checkout-address"
                values={addressValues}
                countries={countriesQuery.countries}
                errors={addressErrors}
                onChange={handleAddressChange}
                requireRecipient
                labels={{
                  country: 'checkout.address.country',
                  recipient: 'checkout.address.recipient',
                  phone: 'checkout.address.phone',
                  region1: 'checkout.address.province',
                  region2: 'checkout.address.district',
                  locality: 'checkout.address.city',
                  postalCode: 'checkout.address.postal',
                  street1: 'checkout.address.street',
                  street2: 'checkout.address.street2',
                  freeText: 'checkout.address.freeText',
                }}
                freeTextHintKey="checkout.address.freeTextHint"
                showModeNote={false}
              />
            </div>
          </section>

          <section className="rounded-3xl border border-border bg-card p-5 md:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Mail className="h-4 w-4 text-primary" aria-hidden="true" />
              {t('checkout.contact')}
            </h2>
            <label htmlFor="checkout-email" className="mt-4 block text-sm font-medium">
              {t('checkout.email')} <span className="text-destructive">*</span>
            </label>
            <input
              id="checkout-email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (emailError) setEmailError(null)
              }}
              placeholder="name@example.com"
              autoComplete="email"
              inputMode="email"
              required
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? 'checkout-email-error' : 'checkout-email-hint'}
              className={cn(
                'mt-1.5 h-12 w-full rounded-xl border bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus-visible:outline-none',
                emailError
                  ? 'border-destructive focus:border-destructive focus:ring-destructive/20'
                  : 'border-border focus:border-primary focus:ring-primary/20',
              )}
            />
            {emailError ? (
              <p
                id="checkout-email-error"
                className="mt-2 flex items-start gap-1.5 text-xs text-destructive"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t(emailError)}
              </p>
            ) : (
              <p id="checkout-email-hint" className="mt-2 text-xs text-muted-foreground">
                {t('checkout.emailHint')}
              </p>
            )}
          </section>

          <section className="rounded-3xl border border-border bg-card p-5 md:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">{t('checkout.itemsTitle')}</h2>
              <span className="text-xs text-muted-foreground">
                {t('checkout.itemsCount', { count: formatNumber(count, locale) })}
              </span>
            </div>
            <ul className="mt-4 divide-y divide-border">
              {items.map((item) => {
                const art = getSkuArt(item.skuId)
                const image = coverUrl(item.cover) ?? art?.url
                return (
                  <li key={item.skuId} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                      <SmartImage
                        src={image}
                        srcSet={variantSrcSet(image, THUMB_IMAGE_WIDTHS)}
                        sizes="56px"
                        alt={item.title}
                        seed={item.skuId}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-medium text-foreground">{item.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        <bdi>× {formatNumber(item.qty, locale)}</bdi>
                      </p>
                    </div>
                    <Money
                      minor={item.totalMinor}
                      currency={item.currency}
                      expert={item.currencyExpert}
                      className="shrink-0 text-sm font-medium text-foreground"
                    />
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <aside className="rounded-3xl border border-border bg-card p-5 md:p-6 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold">{t('checkout.fees')}</h2>

          <div className="mt-4 rounded-2xl border border-border bg-background/70 p-3">
            <label
              htmlFor="checkout-coupon"
              className="flex items-center gap-1.5 text-sm font-medium"
            >
              <TicketPercent className="h-4 w-4 text-primary" aria-hidden="true" />
              {t('coupon.label')}
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="checkout-coupon"
                type="text"
                value={couponInput}
                onChange={(event) => {
                  const value = event.target.value
                  setCouponInput(value)
                  if (!value.trim()) {
                    setCoupon(null)
                    setCouponError(null)
                    couponMutation.reset()
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return
                  event.preventDefault()
                  applyCoupon()
                }}
                placeholder={t('coupon.placeholder')}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={32}
                aria-invalid={Boolean(couponError)}
                aria-describedby={couponError ? 'checkout-coupon-error' : 'checkout-coupon-hint'}
                className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-card px-3 text-sm font-medium uppercase text-foreground placeholder:normal-case placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={applyCoupon}
                disabled={
                  couponMutation.isPending || quoteQuery.isFetching || !couponInput.trim()
                }
                className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {couponMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                {couponMutation.isPending ? t('coupon.applying') : t('coupon.apply')}
              </button>
            </div>

            {coupon ? (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-primary" role="status">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t('coupon.appliedLabel')}: <bdi>{coupon.code}</bdi>
                </span>
                <button
                  type="button"
                  onClick={clearCoupon}
                  className="ms-auto inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-[11px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  {t('coupon.clear')}
                </button>
              </p>
            ) : null}

            {couponError ? (
              <p
                id="checkout-coupon-error"
                className="mt-2 flex items-start gap-1.5 text-xs text-destructive"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t(couponError)}
              </p>
            ) : (
              <p id="checkout-coupon-hint" className="mt-2 text-[11px] leading-5 text-muted-foreground">
                {t('coupon.hint')}
              </p>
            )}
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3 text-muted-foreground">
              <dt>{t('checkout.quoteSubtotal')}</dt>
              <dd>
                <Money minor={subtotalMinor} currency={currency} expert={expert} />
              </dd>
            </div>
            {taxMinor != null ? (
              <div className="flex items-start justify-between gap-3 text-muted-foreground">
                <dt className="min-w-0">
                  <span className="block">{t('checkout.quoteTax')}</span>
                  {taxSchemes.length > 0 ? (
                    <span className="mt-1 flex flex-wrap gap-1">
                      {taxSchemes.map((scheme) => (
                        <span
                          key={scheme}
                          className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary"
                        >
                          <bdi>{taxSchemeLabel(scheme)}</bdi>
                        </span>
                      ))}
                    </span>
                  ) : null}
                </dt>
                <dd>
                  <Money minor={taxMinor} currency={currency} expert={expert} />
                </dd>
              </div>
            ) : null}
            {coupon && couponDiscount > 0 ? (
              <div className="flex items-center justify-between gap-3 text-primary">
                <dt>{t('coupon.discount')}</dt>
                <dd className="font-medium">
                  <span aria-hidden="true">-</span>
                  <Money minor={couponDiscount} currency={currency} expert={expert} />
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-base font-semibold">
              <dt>{t('checkout.quoteTotal')}</dt>
              <dd className="text-primary">
                <Money minor={payableMinor} currency={currency} expert={expert} />
              </dd>
            </div>
          </dl>

          {quoteQuery.isFetching ? (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              {t('checkout.quoteUpdating')}
            </p>
          ) : null}

          {quoteQuery.isError ? (
            <div className="mt-3 rounded-xl bg-destructive/10 px-3 py-2.5" role="alert">
              <p className="flex items-start gap-1.5 text-xs text-destructive">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t('checkout.quoteFailed')}
              </p>
              <p className="mt-1 break-words text-xs text-muted-foreground">
                {errorMessage(quoteQuery.error)}
              </p>
              <button
                type="button"
                onClick={() => void quoteQuery.refetch()}
                className="mt-2 inline-flex h-11 items-center rounded-xl bg-foreground px-3 text-xs font-semibold text-background transition hover:opacity-90"
              >
                {t('common.retry')}
              </button>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={checkoutMutation.isPending}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {checkoutMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            )}
            {checkoutMutation.isPending ? t('checkout.submitting') : t('checkout.submit')}
          </button>

          {checkoutMutation.isError ? (
            <p
              className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {errorMessage(checkoutMutation.error)}
            </p>
          ) : null}

          <p className="mt-3 text-center text-[11px] leading-5 text-muted-foreground">
            {t('checkout.submitHint')}
          </p>
        </aside>
      </form>
    </div>
  )
}

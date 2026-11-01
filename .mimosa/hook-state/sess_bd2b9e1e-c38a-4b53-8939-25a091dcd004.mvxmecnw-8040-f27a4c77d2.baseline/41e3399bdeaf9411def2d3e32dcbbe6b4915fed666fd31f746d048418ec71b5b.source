import { useCallback, useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'

import { Empty, Loading, Money, PrimaryButton } from '@/components/ui'
import { addressHeadline, addressRegion, toOrderAddress } from '@/lib/address'
import { formatMoney } from '@/lib/money'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { track } from '@/lib/analytics'
import { fetchAddresses } from '@/services/member'
import { checkCoupon } from '@/services/marketing'
import { fetchQuote, payGroup, submitCheckout } from '@/services/order'
import { refreshCart, useCartStore } from '@/stores/cart'
import { MARKETS, marketOption, usePrefs } from '@/stores/prefs'
import { useSession } from '@/stores/session'
import type { Address, CouponCheck, Quote } from '@/types/mall'

const ADDRESS_KEY = 'checkout-address'

export default function CheckoutPage() {
  const cart = useCartStore((state) => state.cart)
  const member = useSession((state) => state.member)
  const authenticated = useSession((state) => state.authenticated)
  const market = usePrefs((state) => state.market)

  const [address, setAddress] = useState<Address | null>(null)
  const [email, setEmail] = useState('')
  const [coupon, setCoupon] = useState('')
  const [couponState, setCouponState] = useState<CouponCheck | null>(null)
  const [quote, setQuote] = useState<Quote | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const items = cart?.items ?? []
  /**
   * 购物车是单币种容器（后端 addCartItem 会拒绝混币种），结算报价的币种必须与购物车一致。
   * 因此市场由购物车币种反推，而不是让用户随便切市场后拿到 400「币种不一致」。
   */
  const cartCurrency = cart?.currency
  const applicableMarkets = cartCurrency
    ? MARKETS.filter((item) => item.currency === cartCurrency)
    : MARKETS
  const effectiveMarket = applicableMarkets.some((item) => item.code === market)
    ? market
    : (applicableMarkets[0]?.code ?? market)
  const subtotal = quote?.subtotalMinor ?? cart?.totalMinor ?? 0
  const tax = quote?.taxMinor ?? 0
  const taxInclusive = quote?.priceDisplay === 'tax_inclusive'
  const total = quote?.totalMinor ?? cart?.totalMinor ?? 0
  const currency = quote?.currency || cart?.currency || 'CNY'
  const expert = quote?.currencyExpert ?? cart?.currencyExpert ?? 2

  const load = useCallback(async () => {
    setLoading(true)
    try {
      await refreshCart()
      if (authenticated) {
        const list = await fetchAddresses()
        setAddress((current) => current ?? list.find((item) => item.isDefault) ?? list[0] ?? null)
        if (!email && member?.email) setEmail(member.email)
      }
    } catch (error) {
      toastError(error)
    } finally {
      setLoading(false)
    }
  }, [authenticated, email, member?.email])

  useEffect(() => {
    void load()
    // 只在登录态变化时重新拉地址；邮箱输入不应触发请求
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authenticated])

  useDidShow(() => {
    setTitle('确认订单')
    try {
      const raw = Taro.getStorageSync<string>(ADDRESS_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Address
        if (parsed && parsed.country) setAddress(parsed)
        Taro.removeStorageSync(ADDRESS_KEY)
      }
    } catch {
      // 选择地址失败时保持原地址
    }
  })

  useEffect(() => {
    if (items.length === 0) {
      setQuote(null)
      return
    }
    let alive = true
    fetchQuote({
      market: effectiveMarket,
      country: address?.country || marketOption(effectiveMarket).country,
      items: items.map((item) => ({ skuId: item.skuId, qty: item.qty })),
    })
      .then((next) => {
        if (alive) setQuote(next)
      })
      .catch(() => {
        if (alive) setQuote(null)
      })
    return () => {
      alive = false
    }
  }, [market, items, address?.country])

  const verifyCoupon = async () => {
    const code = coupon.trim()
    if (!code) {
      setCouponState(null)
      return
    }
    try {
      const res = await checkCoupon({ code, subtotalMinor: subtotal })
      setCouponState(res)
      if (res.valid) {
        toast(`券可用，预计减 ${formatMoney(res.discountMinor, currency, expert)}`, 'success')
      } else {
        toast('券不可用于当前订单')
      }
    } catch (error) {
      toastError(error)
    }
  }

  const submit = async () => {
    if (!cart || items.length === 0) {
      toast('购物车为空')
      return
    }
    if (!authenticated && !email.trim()) {
      toast('游客下单请填写邮箱，用于查询订单')
      return
    }
    track('begin_checkout', {
      path: '/subpackages/trade/checkout/index',
      props: { items: items.length, totalMinor: quote?.totalMinor ?? 0 },
    })
    setSubmitting(true)
    try {
      const country = address?.country || marketOption(effectiveMarket).country
      const group = await submitCheckout({
        anonToken: cart.anonToken,
        email: authenticated ? (email.trim() || undefined) : email.trim(),
        idemKey: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        market: effectiveMarket,
        country,
        couponCode: couponState?.valid ? coupon.trim() : undefined,
        address: address ? toOrderAddress(address) : undefined,
      })
      await refreshCart().catch(() => undefined)

      let paymentNo = ''
      try {
        const pay = await payGroup(group.groupId)
        paymentNo = pay.paymentNo || ''
      } catch {
        // 支付单创建失败时仍进结果页，页面可重新发起
      }
      const query = `groupId=${encodeURIComponent(group.groupId)}${paymentNo ? `&paymentNo=${encodeURIComponent(paymentNo)}` : ''}`
      void Taro.redirectTo({ url: `/subpackages/trade/pay-result/index?${query}` })
    } catch (error) {
      toastError(error)
      setSubmitting(false)
    }
  }

  if (loading && !cart) {
    return (
      <View className="page">
        <Loading />
      </View>
    )
  }

  if (items.length === 0) {
    return (
      <View className="page">
        <Empty text="购物车为空，先去挑点商品吧">
          <View
            className="btn btn--ghost btn--small"
            style={{ margin: '24px auto 0', width: '220px' }}
            onClick={() => void Taro.switchTab({ url: '/pages/home/index' })}
          >
            <Text>去逛逛</Text>
          </View>
        </Empty>
      </View>
    )
  }

  return (
    <View className="page page--flush">
      <View className="page">
        <View
          className="card"
          onClick={() => {
            if (!authenticated) {
              toast('登录后可保存收货地址')
              return
            }
            void Taro.navigateTo({ url: '/subpackages/trade/addresses/index?select=1' })
          }}
        >
          {address ? (
            <View>
              <View className="row row--between">
                <Text className="strong">{address.nativeName || '收件人'}</Text>
                <Text className="muted">{address.phone}</Text>
              </View>
              <Text>{addressHeadline(address)}</Text>
              <Text className="muted">{addressRegion(address)}</Text>
            </View>
          ) : (
            <View className="row row--between">
              <Text className={authenticated ? 'link' : 'muted'}>
                {authenticated ? '选择收货地址（可选）' : '游客下单可不填地址'}
              </Text>
              <Text className="muted">›</Text>
            </View>
          )}
        </View>

        <View className="card" style={{ marginBlockStart: '20px' }}>
          <Text className="strong">结算市场</Text>
          <View className="chip-row" style={{ marginBlockStart: '16px' }}>
            {applicableMarkets.map((item) => (
              <Text key={item.code} className="chip chip--active">
                {item.label} · {item.currency}
              </Text>
            ))}
          </View>
          <Text className="muted tiny">
            购物车按币种结算：当前为 {cartCurrency || marketOption(effectiveMarket).currency}，
            只能使用同币种市场。需要其他币种请清空购物车后切换市场重新加购。
          </Text>
        </View>

        <View className="card" style={{ marginBlockStart: '20px' }}>
          <View className="field">
            <Text className="label">
              {authenticated ? '通知邮箱（可选）' : '邮箱（必填，用于查询订单）'}
            </Text>
            <Input
              className="input"
              value={email}
              placeholder={authenticated ? '微信登录可不填邮箱' : 'you@example.com'}
              onInput={(event) => setEmail(event.detail.value)}
            />
          </View>

          <View className="field">
            <Text className="label">优惠券</Text>
            <View className="row">
              <Input
                className="input grow"
                value={coupon}
                placeholder="输入券码"
                onInput={(event) => {
                  setCoupon(event.detail.value)
                  setCouponState(null)
                }}
              />
              <View className="btn btn--ghost btn--small" onClick={() => void verifyCoupon()}>
                <Text>校验</Text>
              </View>
            </View>
            {couponState ? (
              <Text className={couponState.valid ? 'link tiny' : 'muted tiny'}>
                {couponState.valid
                  ? `可用，减 ${formatMoney(couponState.discountMinor, currency, expert)}`
                  : '当前订单不可用该券'}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="card" style={{ marginBlockStart: '20px' }}>
          <Text className="strong">费用明细</Text>
          <View className="price-line">
            <Text className="muted">商品小计</Text>
            <Money minor={subtotal} currency={currency} expert={expert} />
          </View>
          {tax > 0 ? (
            <View className="price-line">
              <Text className="muted">{taxInclusive ? '其中税费' : '税费'}</Text>
              <Money minor={tax} currency={currency} expert={expert} />
            </View>
          ) : null}
          {couponState?.valid ? (
            <View className="price-line">
              <Text className="muted">预计优惠</Text>
              <Text className="link">-{formatMoney(couponState.discountMinor, currency, expert)}</Text>
            </View>
          ) : null}
          <View className="divider" />
          <View className="price-line price-line--total">
            <Text>应付</Text>
            <Money minor={total} currency={currency} expert={expert} />
          </View>
        </View>

        <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '20px' }}>
          提交后创建订单并进入支付环节；支付结果以订单状态为准，可在「我的订单」中随时查看。
        </Text>
        <View className="safe-bottom" />
      </View>

      <View className="bottom-bar">
        <View className="bottom-bar__total">
          <Text className="bottom-bar__label">应付</Text>
          <View>
            <Money minor={total} currency={currency} expert={expert} />
          </View>
        </View>
        <View style={{ width: '280px' }}>
          <PrimaryButton loading={submitting} disabled={submitting} onClick={() => void submit()}>
            提交订单
          </PrimaryButton>
        </View>
      </View>
    </View>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import { Empty, ErrorState, Loading, Money } from '@/components/ui'
import { formatCouponValue } from '@/lib/money'
import { formatDate } from '@/lib/date'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { claimCoupon, fetchWallet } from '@/services/member'
import { marketOption, usePrefs } from '@/stores/prefs'
import { useSession } from '@/stores/session'
import type { WalletCoupon } from '@/types/mall'

const STATE_TEXT: Record<WalletCoupon['state'], string> = {
  available: '可用',
  used: '已用完',
  expired: '已过期',
  disabled: '已停用',
  not_started: '未开始',
}

export default function CouponsPage() {
  const authenticated = useSession((state) => state.authenticated)
  const market = usePrefs((state) => state.market)
  const currency = marketOption(market).currency
  const [wallet, setWallet] = useState<WalletCoupon[]>([])
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!authenticated) {
      setWallet([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setWallet(await fetchWallet())
    } catch (err) {
      setError(err instanceof Error ? err.message : '卡包加载失败')
    } finally {
      setLoading(false)
    }
  }, [authenticated])

  useEffect(() => {
    setTitle('我的卡包')
    void load()
  }, [load])

  const claim = async () => {
    const value = code.trim()
    if (!value) {
      toast('请输入券码')
      return
    }
    setBusy(true)
    try {
      const coupon = await claimCoupon(value)
      toast(`已领取「${coupon.name}」`, 'success')
      setCode('')
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setBusy(false)
    }
  }

  const available = wallet.filter((item) => item.state === 'available')
  const others = wallet.filter((item) => item.state !== 'available')

  return (
    <View className="page">
      {!authenticated ? (
        <Empty text="登录后查看卡包">
          <View
            className="btn btn--ghost btn--small"
            style={{ margin: '24px auto 0', width: '220px' }}
            onClick={() => void Taro.navigateTo({ url: '/pages/login/index' })}
          >
            <Text>去登录</Text>
          </View>
        </Empty>
      ) : null}

      {authenticated ? (
        <View className="card">
          <Text className="strong">领取优惠券</Text>
          <View className="row" style={{ marginBlockStart: '16px' }}>
            <Input
              className="input grow"
              value={code}
              placeholder="输入券码，如 WELCOME10"
              onInput={(event) => setCode(event.detail.value)}
            />
            <View className={`btn btn--small ${busy ? 'btn--disabled' : ''}`} onClick={() => void claim()}>
              <Text>领取</Text>
            </View>
          </View>
          <Text className="muted tiny">券码区分大小写；每人限量按活动规则执行。</Text>
        </View>
      ) : null}

      {authenticated && loading ? <Loading /> : null}
      {authenticated && error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {authenticated && !loading && !error && available.length === 0 ? (
        <Empty text="暂无可用优惠券" />
      ) : null}

      {available.length > 0 ? (
        <View className="section">
          <Text className="strong">可用（{available.length}）</Text>
          {available.map((coupon) => (
            <View key={coupon.couponId} className="card" style={{ marginBlockStart: '20px' }}>
              <View className="row row--between">
                <Text className="strong">{coupon.name}</Text>
                <Text style={{ color: 'var(--color-danger)', fontSize: '34px', fontWeight: 600 }}>
                  {formatCouponValue(coupon.type, coupon.value, currency, 2)}
                </Text>
              </View>
              <View className="row row--between" style={{ marginBlockStart: '12px' }}>
                <Text className="muted tiny">
                  满 {formatCouponValue('fixed', coupon.minSubtotalMinor, currency, 2)} 可用
                </Text>
                <Text className="muted tiny">{coupon.endsAt ? `${formatDate(coupon.endsAt)} 到期` : '长期有效'}</Text>
              </View>
              <View className="row row--between" style={{ marginBlockStart: '12px' }}>
                <Text className="muted tiny code">{coupon.code}</Text>
                <Text className="muted tiny" onClick={() => void Taro.setClipboardData({ data: coupon.code })}>
                  复制券码
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {others.length > 0 ? (
        <View className="section">
          <Text className="strong">其他</Text>
          {others.map((coupon) => (
            <View key={coupon.couponId} className="card" style={{ marginBlockStart: '20px', opacity: 0.6 }}>
              <View className="row row--between">
                <Text>{coupon.name}</Text>
                <Text className="muted tiny">{STATE_TEXT[coupon.state]}</Text>
              </View>
              <View className="row row--between" style={{ marginBlockStart: '12px' }}>
                <Text className="muted tiny code">{coupon.code}</Text>
                <Text className="muted tiny">已用 {coupon.usedQty} 次</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {authenticated ? (
        <View className="notice" style={{ marginBlockStart: '24px' }}>
          <Text>下单时在结算页输入券码即可抵扣；返还与失效以活动规则为准。</Text>
        </View>
      ) : null}
    </View>
  )
}

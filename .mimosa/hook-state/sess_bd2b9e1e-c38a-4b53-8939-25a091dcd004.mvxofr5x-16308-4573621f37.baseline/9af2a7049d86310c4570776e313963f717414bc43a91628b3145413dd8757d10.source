import { useCallback, useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'
import CouponOutlined from '@taroify/icons/CouponOutlined'
import LocationOutlined from '@taroify/icons/LocationOutlined'
import Medal from '@taroify/icons/Medal'
import OrdersOutlined from '@taroify/icons/OrdersOutlined'
import Points from '@taroify/icons/Points'

import { Empty, Loading, Money } from '@/components/ui'
import { formatDiscountBp, percentOf } from '@/lib/money'
import { setTitle } from '@/lib/feedback'
import { trackPageView } from '@/lib/analytics'
import { fetchPoints, fetchTier, fetchWallet } from '@/services/member'
import { usePrefs, marketOption } from '@/stores/prefs'
import { refreshMember, useSession } from '@/stores/session'
import { refreshCart } from '@/stores/cart'
import type { Member, MemberTier, PointsSummary, WalletCoupon } from '@/types/mall'

const ORDER_SHORTCUTS = [
  { label: '待付款', tab: 'unpaid' },
  { label: '待发货', tab: 'paid' },
  { label: '待收货', tab: 'shipped' },
  { label: '已完成', tab: 'done' },
]

const QUICK_LINKS = [
  { icon: LocationOutlined, label: '收货地址', url: '/subpackages/trade/addresses/index' },
  { icon: CouponOutlined, label: '我的卡包', url: '/subpackages/member/coupons/index' },
  { icon: Points, label: '积分', url: '/subpackages/member/points/index' },
  { icon: Medal, label: '会员等级', url: '/subpackages/member/tier/index' },
]

const CELLS = [
  { label: '账号与设置', url: '/subpackages/member/settings/index' },
  { label: '商城资讯', url: '/subpackages/content/articles/index' },
  { label: '隐私政策', url: '/subpackages/content/legal/index?type=privacy' },
  { label: '服务条款', url: '/subpackages/content/legal/index?type=terms' },
]

function displayName(member: Member | null): string {
  if (!member) return '游客'
  return member.nickname.trim() || member.email.split('@')[0] || '会员'
}

export default function MemberPage() {
  const member = useSession((state) => state.member)
  const authenticated = useSession((state) => state.authenticated)
  const market = usePrefs((state) => state.market)
  const [tier, setTier] = useState<MemberTier | null>(null)
  const [points, setPoints] = useState<PointsSummary | null>(null)
  const [wallet, setWallet] = useState<WalletCoupon[]>([])
  const [loading, setLoading] = useState(false)

  const loadAssets = useCallback(async () => {
    if (!authenticated) {
      setTier(null)
      setPoints(null)
      setWallet([])
      return
    }
    setLoading(true)
    const [tierRes, pointsRes, walletRes] = await Promise.allSettled([
      fetchTier(),
      fetchPoints(),
      fetchWallet(),
    ])
    if (tierRes.status === 'fulfilled') setTier(tierRes.value)
    if (pointsRes.status === 'fulfilled') setPoints(pointsRes.value)
    if (walletRes.status === 'fulfilled') setWallet(walletRes.value)
    setLoading(false)
  }, [authenticated])

  useEffect(() => {
    void loadAssets()
  }, [loadAssets])

  useDidShow(() => {
    setTitle('我的')
    trackPageView('/pages/member/index')
    void refreshMember()
    void refreshCart().catch(() => undefined)
    void loadAssets()
  })

  const availableCoupons = wallet.filter((item) => item.state === 'available').length
  const spendCurrency = tier?.currency || marketOption(market).currency
  const spendExpert = tier?.currencyExpert ?? 2
  const progress = tier && tier.nextAtMinor > 0
    ? percentOf(Math.min(tier.spendMinor, tier.nextAtMinor), tier.nextAtMinor)
    : 100

  return (
    <View className="page page--flush">
      <View className="member-hero">
        <View className="row">
          <View className="member-avatar">
            <Text>{displayName(member).slice(0, 1).toUpperCase()}</Text>
          </View>
          <View className="grow">
            <Text style={{ fontSize: '34px', fontWeight: 600 }}>{displayName(member)}</Text>
            <View>
              <Text style={{ fontSize: '24px', opacity: 0.85 }}>
                {authenticated
                  ? (tier ? `${tier.name} · ${formatDiscountBp(tier.discountBp)} 折扣` : '会员')
                  : '登录后可同步购物车与订单'}
              </Text>
            </View>
          </View>
          {!authenticated ? (
            <View
              className="btn btn--small"
              style={{ background: 'var(--color-surface)', color: 'var(--color-primary)' }}
              onClick={() => void Taro.navigateTo({ url: '/pages/login/index' })}
            >
              <Text>登录</Text>
            </View>
          ) : null}
        </View>

        <View className="member-stats">
          <View
            className="member-stat"
            onClick={() => void Taro.navigateTo({ url: '/subpackages/member/points/index' })}
          >
            <Text className="member-stat__value">{points?.balance ?? 0}</Text>
            <Text className="member-stat__label">积分</Text>
          </View>
          <View
            className="member-stat"
            onClick={() => void Taro.navigateTo({ url: '/subpackages/member/coupons/index' })}
          >
            <Text className="member-stat__value">{availableCoupons}</Text>
            <Text className="member-stat__label">可用券</Text>
          </View>
          <View
            className="member-stat"
            onClick={() => void Taro.navigateTo({ url: '/subpackages/member/tier/index' })}
          >
            <Text className="member-stat__value">{tier ? tier.code : '—'}</Text>
            <Text className="member-stat__label">等级</Text>
          </View>
        </View>
      </View>

      <View className="page">
        <View className="card">
          <View className="row row--between">
            <Text className="strong">我的订单</Text>
            <Text
              className="muted"
              onClick={() => void Taro.navigateTo({ url: '/subpackages/trade/orders/index' })}
            >
              全部订单
            </Text>
          </View>
          <View className="quick-grid" style={{ marginBlockStart: '8px' }}>
            {ORDER_SHORTCUTS.map((item) => (
              <View
                key={item.tab}
                className="quick-grid__item"
                onClick={() =>
                  void Taro.navigateTo({ url: `/subpackages/trade/orders/index?tab=${item.tab}` })
                }
              >
                <Text>{item.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {!authenticated ? (
          <View className="card" style={{ marginBlockStart: '20px' }}>
            <View
              className="list-cell"
              onClick={() => void Taro.navigateTo({ url: '/subpackages/trade/lookup/index' })}
            >
              <OrdersOutlined size={20} style={{ color: 'var(--color-primary)', marginInlineEnd: '16px' }} />
              <Text className="grow">游客订单查询</Text>
              <Text className="muted">›</Text>
            </View>
          </View>
        ) : null}

        <View className="card" style={{ marginBlockStart: '20px' }}>
          <View className="quick-grid">
            {QUICK_LINKS.map((item) => {
              const Icon = item.icon
              return (
                <View
                  key={item.url}
                  className="quick-grid__item"
                  onClick={() => void Taro.navigateTo({ url: item.url })}
                >
                  <Icon size={24} style={{ color: 'var(--color-primary)' }} />
                  <Text>{item.label}</Text>
                </View>
              )
            })}
          </View>
        </View>

        {tier && tier.nextAtMinor > 0 ? (
          <View className="card" style={{ marginBlockStart: '20px' }}>
            <View className="row row--between">
              <Text className="strong">距离 {tier.nextCode} 还差</Text>
              <Money
                minor={Math.max(0, tier.nextAtMinor - tier.spendMinor)}
                currency={spendCurrency}
                expert={spendExpert}
              />
            </View>
            <View
              style={{
                height: '12px',
                borderRadius: '999px',
                background: 'var(--color-line)',
                marginBlockStart: '16px',
                overflow: 'hidden',
              }}
            >
              <View style={{ width: `${progress}%`, height: '100%', background: 'var(--color-primary)' }} />
            </View>
          </View>
        ) : null}

        <View className="card" style={{ marginBlockStart: '20px' }}>
          {CELLS.map((item) => (
            <View
              key={item.url}
              className="list-cell"
              onClick={() => void Taro.navigateTo({ url: item.url })}
            >
              <Text className="grow">{item.label}</Text>
              <Text className="muted">›</Text>
            </View>
          ))}
        </View>

        {loading ? <Loading text="加载会员资产…" /> : null}
        {!authenticated ? <Empty text="登录后可查看积分、卡包与订单" /> : null}
        <View className="safe-bottom" />
      </View>
    </View>
  )
}

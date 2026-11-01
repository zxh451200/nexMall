import { useCallback, useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import { Empty, ErrorState, Loading, Money } from '@/components/ui'
import { formatDiscountBp, percentOf } from '@/lib/money'
import { setTitle } from '@/lib/feedback'
import { fetchTier } from '@/services/member'
import { marketOption, usePrefs } from '@/stores/prefs'
import { useSession } from '@/stores/session'
import type { MemberTier } from '@/types/mall'

export default function TierPage() {
  const authenticated = useSession((state) => state.authenticated)
  const market = usePrefs((state) => state.market)
  const [tier, setTier] = useState<MemberTier | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!authenticated) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setTier(await fetchTier())
    } catch (err) {
      setError(err instanceof Error ? err.message : '等级加载失败')
    } finally {
      setLoading(false)
    }
  }, [authenticated])

  useEffect(() => {
    setTitle('会员等级')
    void load()
  }, [load])

  const currency = tier?.currency || marketOption(market).currency
  const expert = tier?.currencyExpert ?? 2
  const progress = !tier || tier.nextAtMinor <= 0
    ? 100
    : percentOf(Math.min(tier.spendMinor, tier.nextAtMinor), tier.nextAtMinor)

  return (
    <View className="page">
      {!authenticated ? (
        <Empty text="登录后查看会员等级">
          <View
            className="btn btn--ghost btn--small"
            style={{ margin: '24px auto 0', width: '220px' }}
            onClick={() => void Taro.navigateTo({ url: '/pages/login/index' })}
          >
            <Text>去登录</Text>
          </View>
        </Empty>
      ) : null}

      {authenticated && loading ? <Loading /> : null}
      {authenticated && error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {authenticated && tier ? (
        <View>
          <View className="card" style={{ textAlign: 'center', paddingBlock: '40px' }}>
            <Text className="muted">当前等级</Text>
            <View>
              <Text style={{ fontSize: '48px', fontWeight: 600 }}>{tier.name || tier.code || '普通会员'}</Text>
            </View>
            <View>
              <Text className="link">会员折扣 {formatDiscountBp(tier.discountBp)}</Text>
            </View>
          </View>

          <View className="card" style={{ marginBlockStart: '20px' }}>
            <View className="row row--between">
              <Text className="strong">累计实付</Text>
              <Money minor={tier.spendMinor} currency={currency} expert={expert} />
            </View>
            {tier.nextAtMinor > 0 ? (
              <View>
                <View className="row row--between" style={{ marginBlockStart: '16px' }}>
                  <Text className="muted tiny">距离 {tier.nextCode || '下一等级'}</Text>
                  <Money
                    minor={Math.max(0, tier.nextAtMinor - tier.spendMinor)}
                    currency={currency}
                    expert={expert}
                  />
                </View>
                <View
                  style={{
                    height: '12px',
                    borderRadius: '999px',
                    background: 'var(--color-line)',
                    marginBlockStart: '12px',
                    overflow: 'hidden',
                  }}
                >
                  <View style={{ width: `${progress}%`, height: '100%', background: 'var(--color-primary)' }} />
                </View>
              </View>
            ) : (
              <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '12px' }}>
                已达到最高等级。
              </Text>
            )}
          </View>

          <View className="notice" style={{ marginBlockStart: '24px' }}>
            <Text>等级按累计实付自动计算，退款会相应扣减；折扣在结算时先于优惠券生效。</Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}

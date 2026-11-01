import { useCallback, useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import { Empty, ErrorState, Loading, Money, PrimaryButton } from '@/components/ui'
import { formatDate } from '@/lib/date'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { fetchPoints, redeemPoints } from '@/services/member'
import { marketOption, usePrefs } from '@/stores/prefs'
import { useSession } from '@/stores/session'
import type { PointsRedeemResult, PointsSummary } from '@/types/mall'

const REASON_TEXT: Record<string, string> = {
  order_earn: '订单奖励',
  redeem: '兑换优惠券',
  refund: '退款扣回',
  adjust: '人工调整',
}

export default function PointsPage() {
  const authenticated = useSession((state) => state.authenticated)
  const market = usePrefs((state) => state.market)
  const [summary, setSummary] = useState<PointsSummary | null>(null)
  const [points, setPoints] = useState('100')
  const [result, setResult] = useState<PointsRedeemResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!authenticated) {
      setSummary(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      setSummary(await fetchPoints())
    } catch (err) {
      setError(err instanceof Error ? err.message : '积分加载失败')
    } finally {
      setLoading(false)
    }
  }, [authenticated])

  useEffect(() => {
    setTitle('我的积分')
    void load()
  }, [load])

  const redeem = async () => {
    const value = Number(points)
    if (!Number.isInteger(value) || value <= 0) {
      toast('请输入正整数积分')
      return
    }
    if ((summary?.balance ?? 0) < value) {
      toast('积分不足')
      return
    }
    setBusy(true)
    try {
      const next = await redeemPoints(value)
      setResult(next)
      toast('兑换成功', 'success')
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="page">
      {!authenticated ? (
        <Empty text="登录后查看积分">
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

      {authenticated && summary ? (
        <View>
          <View className="card" style={{ textAlign: 'center', paddingBlock: '40px' }}>
            <Text className="muted">当前积分</Text>
            <View>
              <Text style={{ fontSize: '56px', fontWeight: 600 }}>{summary.balance}</Text>
            </View>
            <View className="row" style={{ justifyContent: 'center', gap: '40px' }}>
              <Text className="muted tiny">累计获得 {summary.earnedTotal}</Text>
              <Text className="muted tiny">累计使用 {summary.usedTotal}</Text>
            </View>
          </View>

          <View className="card" style={{ marginBlockStart: '20px' }}>
            <Text className="strong">积分兑券</Text>
            <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '8px' }}>
              1 积分 = 1 分钱，兑换后可得到一张 30 天有效的个人优惠券。
            </Text>
            <View className="row" style={{ marginBlockStart: '16px' }}>
              <Input
                className="input grow"
                type="number"
                value={points}
                onInput={(event) => setPoints(event.detail.value)}
              />
              <Text className="muted">积分</Text>
            </View>
            <View style={{ marginBlockStart: '20px' }}>
              <PrimaryButton loading={busy} onClick={() => void redeem()}>
                立即兑换
              </PrimaryButton>
            </View>
            {result ? (
              <View className="notice" style={{ marginBlockStart: '20px' }}>
                <Text>券码 {result.code}，面额 </Text>
                <Money
                  minor={result.valueMinor}
                  currency={marketOption(market).currency}
                  expert={2}
                />
                <View>
                  <Text className="tiny" onClick={() => void Taro.setClipboardData({ data: result.code })}>
                    复制券码
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          <View className="section">
            <Text className="strong">积分明细</Text>
            {summary.recent.length === 0 ? (
              <Empty text="暂无积分变动" />
            ) : (
              <View className="card" style={{ marginBlockStart: '16px' }}>
                {summary.recent.map((entry, index) => (
                  <View key={`${entry.createdAt}-${index}`} className="list-cell">
                    <View className="grow">
                      <Text>{REASON_TEXT[entry.reason] || entry.reason}</Text>
                      <View>
                        <Text className="muted tiny">{formatDate(entry.createdAt)}</Text>
                      </View>
                    </View>
                    <Text className={entry.delta >= 0 ? 'link' : 'muted'}>
                      {entry.delta >= 0 ? '+' : ''}{entry.delta}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      ) : null}
    </View>
  )
}

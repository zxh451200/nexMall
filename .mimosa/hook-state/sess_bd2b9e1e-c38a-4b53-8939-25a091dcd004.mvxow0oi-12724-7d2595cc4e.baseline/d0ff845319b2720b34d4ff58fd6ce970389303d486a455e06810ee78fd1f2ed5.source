import { useCallback, useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidShow, useReachBottom, useRouter } from '@tarojs/taro'

import { Empty, ErrorState, Loading, Money, StatusBadge } from '@/components/ui'
import { formatDate } from '@/lib/date'
import { setTitle } from '@/lib/feedback'
import { fetchMemberOrders } from '@/services/order'
import { useSession } from '@/stores/session'
import type { OrderGroup } from '@/types/mall'

type Stage = 'unpaid' | 'paid' | 'shipped' | 'done' | 'other'

const TABS: Array<{ key: string; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'unpaid', label: '待付款' },
  { key: 'paid', label: '待发货' },
  { key: 'shipped', label: '待收货' },
  { key: 'done', label: '已完成' },
]

function stageOf(group: OrderGroup): Stage {
  if (group.payStatus !== 'paid') return 'unpaid'
  const statuses = group.orders.map((order) => order.status)
  if (statuses.length > 0 && statuses.every((status) => status === 'completed' || status === 'refunded')) {
    return 'done'
  }
  if (statuses.some((status) => status === 'shipped')) return 'shipped'
  if (statuses.some((status) => status === 'paid')) return 'paid'
  return 'other'
}

function stageBadge(group: OrderGroup): { text: string; tone: 'muted' | 'success' | 'warning' } {
  switch (stageOf(group)) {
    case 'unpaid':
      return { text: '待付款', tone: 'warning' }
    case 'paid':
      return { text: '待发货', tone: 'warning' }
    case 'shipped':
      return { text: '待收货', tone: 'success' }
    case 'done':
      return { text: '已完成', tone: 'success' }
    default:
      return { text: group.status || '处理中', tone: 'muted' }
  }
}

function summary(group: OrderGroup): string {
  const lines = group.orders.flatMap((order) => order.items || [])
  if (lines.length === 0) return '订单商品'
  const first = lines[0]
  const suffix = lines.length > 1 ? ` 等 ${lines.length} 件` : ''
  return `${first.title || '商品'} × ${first.qty || 1}${suffix}`
}

export default function OrdersPage() {
  const router = useRouter()
  const authenticated = useSession((state) => state.authenticated)
  const [tab, setTab] = useState<string>(router.params.tab || 'all')
  const [groups, setGroups] = useState<OrderGroup[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!authenticated) {
      setGroups([])
      setTotal(0)
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetchMemberOrders(1, 10)
      setGroups(res.list)
      setTotal(res.total)
      setPage(1)
    } catch (err) {
      setError(err instanceof Error ? err.message : '订单加载失败')
    } finally {
      setLoading(false)
    }
  }, [authenticated])

  useEffect(() => {
    void load()
  }, [load])

  useDidShow(() => {
    setTitle('我的订单')
    void load()
  })

  useReachBottom(() => {
    if (!authenticated || loading || groups.length >= total) return
    setLoading(true)
    fetchMemberOrders(page + 1, 10)
      .then((res) => {
        setGroups((current) => [...current, ...res.list])
        setPage(page + 1)
        setTotal(res.total)
      })
      .catch(() => undefined)
      .finally(() => setLoading(false))
  })

  const visible = tab === 'all' ? groups : groups.filter((group) => stageOf(group) === tab)

  return (
    <View className="page">
      <View className="tabs">
        {TABS.map((item) => (
          <Text
            key={item.key}
            className={`tabs__item ${item.key === tab ? 'tabs__item--active' : ''}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </Text>
        ))}
      </View>

      {!authenticated ? (
        <Empty text="登录后查看订单">
          <View
            className="btn btn--ghost btn--small"
            style={{ margin: '24px auto 0', width: '220px' }}
            onClick={() => void Taro.navigateTo({ url: '/pages/login/index' })}
          >
            <Text>去登录</Text>
          </View>
        </Empty>
      ) : null}

      {authenticated && loading && groups.length === 0 ? <Loading /> : null}
      {authenticated && error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {authenticated && !loading && !error && visible.length === 0 ? (
        <Empty text="这个分类下还没有订单" />
      ) : null}

      {visible.map((group) => {
        const badge = stageBadge(group)
        return (
          <View
            key={group.id}
            className="card"
            style={{ marginBlockStart: '20px' }}
            onClick={() =>
              void Taro.navigateTo({
                url: `/subpackages/trade/order-detail/index?id=${encodeURIComponent(group.id)}`,
              })
            }
          >
            <View className="order-head">
              <View>
                <Text className="muted tiny">{group.groupNo}</Text>
                <View>
                  <Text className="muted tiny">{formatDate(group.createdAt)}</Text>
                </View>
              </View>
              <StatusBadge text={badge.text} tone={badge.tone} />
            </View>
            <View className="order-item">
              <View className="grow">
                <Text>{summary(group)}</Text>
              </View>
            </View>
            <View className="order-total">
              <Text className="muted">实付</Text>
              <Money minor={group.totalMinor} currency={group.currency} expert={group.currencyExpert} />
            </View>
            {stageOf(group) === 'unpaid' ? (
              <View className="row" style={{ justifyContent: 'flex-end', marginBlockStart: '16px' }}>
                <View
                  className="btn btn--small"
                  onClick={(event) => {
                    event.stopPropagation()
                    void Taro.redirectTo({
                      url: `/subpackages/trade/pay-result/index?groupId=${encodeURIComponent(group.id)}`,
                    })
                  }}
                >
                  <Text>去支付</Text>
                </View>
              </View>
            ) : null}
          </View>
        )
      })}

      {loading && groups.length > 0 ? <Loading text="加载更多…" /> : null}
    </View>
  )
}

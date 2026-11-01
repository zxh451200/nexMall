import { useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'
import OrdersOutlined from '@taroify/icons/OrdersOutlined'

import { Empty, Money } from '@/components/ui'
import { formatDate } from '@/lib/date'
import { formatMoney } from '@/lib/money'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { lookupOrder } from '@/services/order'
import type { OrderLookup } from '@/types/mall'

const STATUS_TEXT: Record<string, string> = {
  pending: '待付款',
  paid: '待发货',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
  refunded: '已退款',
  closed: '已关闭',
}

function statusText(value: string): string {
  return STATUS_TEXT[value] || value || '处理中'
}

export default function OrderLookupPage() {
  const [groupNo, setGroupNo] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<OrderLookup | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setTitle('订单查询')
  }, [])

  const submit = async () => {
    if (!groupNo.trim() || !email.trim()) {
      toast('请填写订单号与下单邮箱')
      return
    }
    setBusy(true)
    setError('')
    setResult(null)
    try {
      setResult(await lookupOrder(groupNo.trim(), email.trim()))
    } catch (err) {
      const message = err instanceof Error ? err.message : '未找到匹配的订单'
      setError(message)
      toastError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="page">
      <View className="card">
        <View className="row" style={{ gap: '10px' }}>
          <OrdersOutlined size={22} style={{ color: 'var(--color-primary)' }} />
          <Text className="strong">按订单号查询</Text>
        </View>
        <Text className="muted tiny">游客下单时填写的邮箱 + 父订单号（G 开头）即可查询，无需登录。</Text>
        <View className="field" style={{ marginBlockStart: '16px' }}>
          <Text className="label">父订单号</Text>
          <Input
            className="input"
            value={groupNo}
            placeholder="G20261026..."
            onInput={(event) => setGroupNo(event.detail.value)}
          />
        </View>
        <View className="field">
          <Text className="label">下单邮箱</Text>
          <Input
            className="input"
            type="text"
            value={email}
            placeholder="you@example.com"
            onInput={(event) => setEmail(event.detail.value)}
          />
        </View>
        <View className="form-actions">
          <View
            className={`btn ${busy ? 'btn--disabled' : ''}`}
            onClick={() => void submit()}
          >
            <Text>{busy ? '查询中…' : '查询订单'}</Text>
          </View>
        </View>
      </View>

      {error ? (
        <View className="notice" style={{ marginBlockStart: '20px' }}>
          <Text>{error}</Text>
        </View>
      ) : null}

      {result ? (
        <View style={{ marginBlockStart: '20px' }}>
          <View className="card">
            <View className="row row--between">
              <Text className="strong">{result.groupNo}</Text>
              <Text className="badge">{statusText(result.payStatus || result.status)}</Text>
            </View>
            <Text className="muted tiny">{formatDate(result.createdAt)}</Text>
            <View className="row row--between" style={{ marginBlockStart: '16px' }}>
              <Text className="muted">订单金额</Text>
              <Money minor={result.totalMinor} currency={result.currency} expert={result.currencyExpert} />
            </View>
          </View>

          {result.orders.map((order) => (
            <View key={order.orderNo} className="card" style={{ marginBlockStart: '16px' }}>
              <View className="row row--between">
                <Text className="muted tiny">{order.orderNo}</Text>
                <Text className="badge">{statusText(order.status)}</Text>
              </View>
              {order.items.map((item, index) => (
                <View key={`${order.orderNo}-${index}`} className="row row--between" style={{ marginBlockStart: '12px' }}>
                  <Text className="grow">{item.title} × {item.qty}</Text>
                  <Text>{formatMoney(item.totalMinor, result.currency, result.currencyExpert)}</Text>
                </View>
              ))}
              <View className="row row--between" style={{ marginBlockStart: '12px' }}>
                <Text className="muted tiny">子单合计</Text>
                <Text className="strong">{formatMoney(order.totalMinor, result.currency, result.currencyExpert)}</Text>
              </View>
            </View>
          ))}

          <View
            className="btn btn--ghost"
            style={{ marginBlockStart: '24px' }}
            onClick={() => void Taro.switchTab({ url: '/pages/home/index' })}
          >
            <Text>继续逛逛</Text>
          </View>
        </View>
      ) : (
        !error && !busy ? (
          <View style={{ marginBlockStart: '40px' }}>
            <Empty text="查询结果会显示在这里" />
          </View>
        ) : null
      )}
    </View>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'
import LocationOutlined from '@taroify/icons/LocationOutlined'
import Logistics from '@taroify/icons/Logistics'
import RefundOutlined from '@taroify/icons/RefundOutlined'

import { ErrorState, Loading, Money, PrimaryButton, StatusBadge } from '@/components/ui'
import { formatDate } from '@/lib/date'
import { formatMoney } from '@/lib/money'
import { confirm, setTitle, toast, toastError } from '@/lib/feedback'
import { cancelReturn, fetchMemberOrder, fetchOrderReturns, fetchOrderShipments, payGroup } from '@/services/order'
import type { MemberShipment, OrderGroup, ReturnRequest } from '@/types/mall'

const STATUS_TEXT: Record<string, string> = {
  pending: '待付款',
  paid: '待发货',
  shipped: '已发货',
  completed: '已完成',
  cancelled: '已取消',
  refunded: '已退款',
  closed: '已关闭',
  unpaid: '未支付',
  requested: '审核中',
  approved: '已退款',
  rejected: '已驳回',
}

function statusText(value: string): string {
  return STATUS_TEXT[value] || value || '处理中'
}

const SHIPMENT_TEXT: Record<string, string> = {
  created: '已创建',
  in_transit: '运输中',
  delivered: '已签收',
}

function shipmentText(status: string): string {
  return SHIPMENT_TEXT[status] || status || '运输中'
}

function returnBadge(status: string): { text: string; tone: 'muted' | 'success' | 'warning' } {
  if (status === 'requested') return { text: '审核中', tone: 'warning' }
  if (status === 'approved') return { text: '已退款', tone: 'success' }
  if (status === 'rejected') return { text: '已驳回', tone: 'muted' }
  return { text: statusText(status), tone: 'muted' }
}

export default function OrderDetailPage() {
  const router = useRouter()
  const id = router.params.id || ''
  const [group, setGroup] = useState<OrderGroup | null>(null)
  const [returns, setReturns] = useState<Record<string, ReturnRequest[]>>({})
  const [shipments, setShipments] = useState<MemberShipment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [busyReturn, setBusyReturn] = useState('')

  const load = useCallback(async () => {
    if (!id) {
      setError('缺少订单参数')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const detail = await fetchMemberOrder(id)
      setGroup(detail)
      const lists = await Promise.all(
        detail.orders.map(async (order) => {
          try {
            return [order.id, await fetchOrderReturns(order.id)] as const
          } catch {
            return [order.id, [] as ReturnRequest[]] as const
          }
        }),
      )
      setReturns(Object.fromEntries(lists))
      setShipments(await fetchOrderShipments(id).catch(() => []))
    } catch (err) {
      setError(err instanceof Error ? err.message : '订单加载失败')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    setTitle('订单详情')
  }, [])

  useDidShow(() => {
    void load()
  })

  const cancel = async (request: ReturnRequest) => {
    if (busyReturn) return
    if (!(await confirm('撤销后需要重新申请，确认撤销这次退货申请？'))) return
    setBusyReturn(request.id)
    try {
      await cancelReturn(request.id)
      toast('已撤销申请', 'success')
      await load()
    } catch (err) {
      toastError(err)
    } finally {
      setBusyReturn('')
    }
  }

  const pay = async () => {
    if (!group) return
    setBusy(true)
    try {
      const res = await payGroup(group.id)
      const query = `groupId=${encodeURIComponent(group.id)}${res.paymentNo ? `&paymentNo=${encodeURIComponent(res.paymentNo)}` : ''}`
      void Taro.redirectTo({ url: `/subpackages/trade/pay-result/index?${query}` })
    } catch (err) {
      toastError(err)
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <View className="page">
        <Loading />
      </View>
    )
  }

  if (error || !group) {
    return (
      <View className="page">
        <ErrorState message={error || '订单不存在'} onRetry={() => void load()} />
      </View>
    )
  }

  const unpaid = group.payStatus !== 'paid' && group.status === 'pending'

  return (
    <View className="page page--flush">
      <View className="page">
        <View className="card">
          <View className="row row--between">
            <Text className="strong">{statusText(unpaid ? 'pending' : group.orders[0]?.status || group.status)}</Text>
            <StatusBadge text={group.payStatus === 'paid' ? '已支付' : '未支付'} tone={group.payStatus === 'paid' ? 'success' : 'warning'} />
          </View>
          <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '8px' }}>
            {group.groupNo} · {formatDate(group.createdAt)}
          </Text>
        </View>

        {group.orders.map((order) => (
          <View key={order.id} className="card" style={{ marginBlockStart: '20px' }}>
            <View className="row row--between">
              <Text className="muted tiny">{order.orderNo}</Text>
              <Text className={order.status === 'completed' ? 'link tiny' : 'muted tiny'}>
                {statusText(order.status)}
              </Text>
            </View>
            {(order.items || []).map((item, index) => (
              <View key={`${order.id}-${item.skuId || index}`} className="order-item">
                <View className="grow">
                  <Text>{item.title || '商品'}</Text>
                  <View>
                    <Text className="muted tiny">× {item.qty || 1}</Text>
                  </View>
                </View>
                <Money
                  minor={item.totalMinor || 0}
                  currency={order.currency}
                  expert={order.currencyExpert}
                />
              </View>
            ))}
            {order.address ? (
              <View style={{ marginBlockStart: '20px' }}>
                <View className="divider" />
                <View className="row" style={{ gap: '6px' }}>
                  <LocationOutlined size={16} style={{ color: 'var(--color-muted)' }} />
                  <Text className="muted tiny">收货地址</Text>
                </View>
                <View>
                  <Text>
                    {order.address.recipientName} {order.address.phone}
                  </Text>
                </View>
                <Text className="muted">
                  {[order.address.freeText, order.address.street1, order.address.street2, order.address.locality, order.address.region2, order.address.region1, order.address.postalCode, order.address.country]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              </View>
            ) : null}
            {(shipments.filter((item) => item.orderId === order.id)).map((shipment) => (
              <View key={shipment.id} style={{ marginBlockStart: '20px' }}>
                <View className="divider" />
                <View className="row row--between">
                  <View className="row" style={{ gap: '6px' }}>
                    <Logistics size={16} style={{ color: 'var(--color-muted)' }} />
                    <Text className="muted tiny">物流</Text>
                  </View>
                  <StatusBadge text={shipmentText(shipment.status)} tone={shipment.status === 'delivered' ? 'success' : 'warning'} />
                </View>
                <Text style={{ marginBlockStart: '8px' }}>
                  {shipment.carrier || '承运商'} · {shipment.trackingNo || '暂无单号'}
                </Text>
                {shipment.events.length > 0 ? (
                  shipment.events.map((event) => (
                    <View key={event.id} style={{ marginBlockStart: '10px' }}>
                      <Text className="tiny">{event.description || shipmentText(event.status)}</Text>
                      <View className="row row--between">
                        <Text className="muted tiny">{event.location || ''}</Text>
                        <Text className="muted tiny">{formatDate(event.occurredAt)}</Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text className="muted tiny">暂无轨迹，商家同步后显示。</Text>
                )}
              </View>
            ))}
            {order.refunds.length > 0 ? (
              <View style={{ marginBlockStart: '20px' }}>
                <View className="divider" />
                <Text className="muted tiny">退款记录</Text>
                {order.refunds.map((refund) => (
                  <View key={refund.id} className="row row--between" style={{ marginBlockStart: '8px' }}>
                    <Text className="tiny">
                      {formatDate(refund.createdAt)} · {statusText(refund.status)}
                    </Text>
                    <Money minor={refund.amountMinor} currency={refund.currency} expert={refund.currencyExpert} />
                  </View>
                ))}
              </View>
            ) : null}
            {(() => {
              const list = returns[order.id] || []
              const latest = list[0]
              const remaining = Math.max(0, order.totalMinor - order.refundedMinor)
              const canRequest = ['paid', 'shipped', 'completed'].includes(order.status)
                && remaining > 0
                && !list.some((item) => item.status === 'requested')
              if (!latest && !canRequest) return null
              const badge = latest ? returnBadge(latest.status) : null
              return (
                <View style={{ marginBlockStart: '20px' }}>
                  <View className="divider" />
                  <View className="row row--between">
                    <View className="row" style={{ gap: '6px' }}>
                      <RefundOutlined size={16} style={{ color: 'var(--color-muted)' }} />
                      <Text className="muted tiny">退货 / 退款</Text>
                    </View>
                    {badge ? <StatusBadge text={badge.text} tone={badge.tone} /> : null}
                  </View>
                  {latest ? (
                    <View style={{ marginBlockStart: '8px' }}>
                      <Text className="tiny">{latest.reason}</Text>
                      <View className="row row--between" style={{ marginBlockStart: '8px' }}>
                        <Money
                          minor={latest.amountMinor}
                          currency={latest.currency}
                          expert={latest.currencyExpert}
                        />
                        <Text className="muted tiny">{formatDate(latest.createdAt)}</Text>
                      </View>
                      {latest.status === 'requested' ? (
                        <Text className="link tiny" onClick={() => void cancel(latest)}>
                          {busyReturn === latest.id ? '撤销中…' : '撤销申请'}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                  {canRequest ? (
                    <View
                      className="btn btn--ghost btn--small"
                      style={{ marginBlockStart: '12px' }}
                      onClick={() => {
                        void Taro.navigateTo({
                          url: `/subpackages/trade/return-request/index?orderId=${encodeURIComponent(order.id)}&orderNo=${encodeURIComponent(group.groupNo)}&remaining=${remaining}&currency=${encodeURIComponent(order.currency)}&expert=${order.currencyExpert}`,
                        })
                      }}
                    >
                      <Text>申请退货 / 退款</Text>
                    </View>
                  ) : null}
                </View>
              )
            })()}
            <View className="order-total">
              <Text className="muted">子单金额</Text>
              <Money minor={order.totalMinor} currency={order.currency} expert={order.currencyExpert} />
            </View>
          </View>
        ))}

        <View className="card" style={{ marginBlockStart: '20px' }}>
          {group.tierDiscountMinor > 0 ? (
            <View className="price-line">
              <Text className="muted">会员等级优惠</Text>
              <Text className="link">-{formatMoney(group.tierDiscountMinor, group.currency, group.currencyExpert)}</Text>
            </View>
          ) : null}
          {group.discountMinor > 0 ? (
            <View className="price-line">
              <Text className="muted">优惠券优惠</Text>
              <Text className="link">-{formatMoney(group.discountMinor, group.currency, group.currencyExpert)}</Text>
            </View>
          ) : null}
          {group.taxMinor > 0 ? (
            <View className="price-line">
              <Text className="muted">税费</Text>
              <Money minor={group.taxMinor} currency={group.currency} expert={group.currencyExpert} />
            </View>
          ) : null}
          <View className="divider" />
          <View className="price-line price-line--total">
            <Text>实付</Text>
            <Money minor={group.totalMinor} currency={group.currency} expert={group.currencyExpert} />
          </View>
          <View
            className="btn btn--ghost btn--small"
            style={{ marginBlockStart: '20px' }}
            onClick={() => {
              const query = `bizType=trade_group&bizNo=${encodeURIComponent(group.groupNo)}&subject=${encodeURIComponent('订单 ' + group.groupNo)}`
              void Taro.navigateTo({ url: `/subpackages/member/support/index?${query}` })
            }}
          >
            <Text>联系客服</Text>
          </View>
        </View>

        <View className="safe-bottom" />
      </View>

      {unpaid ? (
        <View className="bottom-bar">
          <View className="grow">
            <Text className="muted tiny">订单待支付</Text>
          </View>
          <View style={{ width: '260px' }}>
            <PrimaryButton loading={busy} onClick={() => void pay()}>
              去支付
            </PrimaryButton>
          </View>
        </View>
      ) : null}
    </View>
  )
}

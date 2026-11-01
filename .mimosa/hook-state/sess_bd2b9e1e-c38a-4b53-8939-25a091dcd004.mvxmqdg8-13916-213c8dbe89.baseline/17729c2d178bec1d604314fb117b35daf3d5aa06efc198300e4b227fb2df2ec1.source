import { useCallback, useEffect, useRef, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'

import { Money, PrimaryButton, StatusBadge } from '@/components/ui'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { track } from '@/lib/analytics'
import { confirmMockPay, fetchPayStatus, payGroup } from '@/services/order'
import type { PayResult } from '@/types/mall'

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export default function PayResultPage() {
  const router = useRouter()
  const groupId = router.params.groupId || ''
  const [paymentNo, setPaymentNo] = useState(router.params.paymentNo || '')
  const [result, setResult] = useState<PayResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const paid = result?.payStatus === 'paid'
  const purchasedRef = useRef(false)

  const poll = useCallback(async (times: number) => {
    if (!groupId) return null
    for (let index = 0; index < times; index += 1) {
      try {
        const next = await fetchPayStatus(groupId)
        setResult(next)
        if (next.payStatus === 'paid') return next
      } catch (error) {
        if (index === times - 1) setMessage(error instanceof Error ? error.message : '支付状态查询失败')
      }
      await delay(1200)
    }
    return null
  }, [groupId])

  useEffect(() => {
    setTitle('支付结果')
    if (!groupId) {
      setMessage('缺少订单参数')
      return
    }
    void poll(1)
    if (!paymentNo) {
      payGroup(groupId)
        .then((pay) => {
          setResult(pay)
          if (pay.paymentNo) setPaymentNo(pay.paymentNo)
          if (pay.payStatus === 'paid') setMessage('')
        })
        .catch((error) => {
          setMessage(error instanceof Error ? error.message : '支付单创建失败，可回订单列表重试')
        })
    }
  }, [groupId, paymentNo, poll])

  useEffect(() => {
    if (!paid || !groupId || purchasedRef.current) return
    purchasedRef.current = true
    track('purchase', {
      path: '/subpackages/trade/pay-result/index',
      groupId,
      props: { totalMinor: result?.totalMinor ?? 0 },
    })
  }, [paid, groupId, result?.totalMinor])

  const confirmPay = async (outcome: 'success' | 'fail') => {
    if (!paymentNo) {
      toast('支付单尚未生成，请稍后重试')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      await confirmMockPay(paymentNo, outcome)
      if (outcome === 'success') {
        const done = await poll(10)
        if (done) toast('支付成功', 'success')
        else setMessage('支付结果确认中，请稍后在订单详情查看')
      } else {
        await poll(2)
        toast('已取消支付')
      }
    } catch (error) {
      toastError(error)
    } finally {
      setBusy(false)
    }
  }

  const wechatPay = async () => {
    const params = result?.payParams
    if (!params?.package || !params.paySign || busy) return
    setBusy(true)
    setMessage('')
    try {
      await Taro.requestPayment({
        timeStamp: params.timeStamp,
        nonceStr: params.nonceStr,
        package: params.package,
        signType: 'RSA',
        paySign: params.paySign,
      })
      const done = await poll(10)
      if (done) toast('支付成功', 'success')
      else setMessage('支付结果确认中，请稍后在订单详情查看')
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error)
      if (/cancel/i.test(text)) setMessage('已取消支付')
      else toastError(error)
    } finally {
      setBusy(false)
    }
  }

  const retry = async () => {
    setBusy(true)
    try {
      const pay = await payGroup(groupId)
      setResult(pay)
      if (pay.paymentNo) setPaymentNo(pay.paymentNo)
      toast('已重新发起支付')
    } catch (error) {
      toastError(error)
    } finally {
      setBusy(false)
    }
  }

  return (
    <View className="page">
      <View className="card" style={{ textAlign: 'center', paddingBlock: '48px' }}>
        <Text style={{ fontSize: '44px', fontWeight: 600 }}>
          {paid ? '支付成功' : result?.payStatus === 'unpaid' && message ? '待处理' : '等待支付'}
        </Text>
        <View style={{ marginBlockStart: '16px' }}>
          <StatusBadge
            text={paid ? '已支付' : result?.payStatus || 'pending'}
            tone={paid ? 'success' : 'warning'}
          />
        </View>
        <View style={{ marginBlockStart: '28px' }}>
          <Text className="muted">订单金额</Text>
          <View>
            <Money
              minor={result?.totalMinor || 0}
              currency={result?.currency || 'CNY'}
              expert={result?.currencyExpert || 2}
              className="strong"
            />
          </View>
        </View>
        {paymentNo ? (
          <View style={{ marginBlockStart: '16px' }}>
            <Text className="muted tiny">支付单号 {paymentNo}</Text>
          </View>
        ) : null}
        {result?.pointsEarned ? (
          <View style={{ marginBlockStart: '12px' }}>
            <Text className="link">已发放 {result.pointsEarned} 积分</Text>
          </View>
        ) : null}
        {message ? (
          <View className="notice" style={{ marginBlockStart: '20px', textAlign: 'start' }}>
            <Text>{message}</Text>
          </View>
        ) : null}
      </View>

      {!paid ? (
        result?.payParams?.package ? (
          <View className="card" style={{ marginBlockStart: '20px' }}>
            <Text className="strong">微信支付</Text>
            <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '8px' }}>
              下单账号已绑定微信；点击后拉起微信支付，完成后自动确认订单状态。
            </Text>
            <View style={{ marginBlockStart: '20px' }}>
              <PrimaryButton loading={busy} disabled={busy} onClick={() => void wechatPay()}>
                立即支付
              </PrimaryButton>
            </View>
            <View
              className="btn btn--ghost"
              style={{ marginBlockStart: '16px' }}
              onClick={() => void retry()}
            >
              <Text>重新发起支付</Text>
            </View>
          </View>
        ) : (
          <View className="card" style={{ marginBlockStart: '20px' }}>
            <Text className="strong">模拟收银台（P0）</Text>
            <Text className="muted tiny" style={{ display: 'block', marginBlockStart: '8px' }}>
              当前渠道为 mock，确认后调用与真实网关相同的回调链路落账，不会产生真实扣款。
            </Text>
            <View style={{ marginBlockStart: '20px' }}>
              <PrimaryButton loading={busy} disabled={!paymentNo || busy} onClick={() => void confirmPay('success')}>
                模拟支付成功
              </PrimaryButton>
            </View>
            <View
              className="btn btn--ghost"
              style={{ marginBlockStart: '16px' }}
              onClick={() => void confirmPay('fail')}
            >
              <Text>取消支付</Text>
            </View>
            <View
              className="btn btn--ghost"
              style={{ marginBlockStart: '16px' }}
              onClick={() => void retry()}
            >
              <Text>重新发起支付</Text>
            </View>
          </View>
        )
      ) : null}

      <View className="card" style={{ marginBlockStart: '20px' }}>
        <View
          className="list-cell"
          onClick={() => void Taro.redirectTo({ url: '/subpackages/trade/orders/index' })}
        >
          <Text className="grow">查看我的订单</Text>
          <Text className="muted">›</Text>
        </View>
        <View className="list-cell" onClick={() => void Taro.switchTab({ url: '/pages/home/index' })}>
          <Text className="grow">继续逛逛</Text>
          <Text className="muted">›</Text>
        </View>
      </View>
    </View>
  )
}

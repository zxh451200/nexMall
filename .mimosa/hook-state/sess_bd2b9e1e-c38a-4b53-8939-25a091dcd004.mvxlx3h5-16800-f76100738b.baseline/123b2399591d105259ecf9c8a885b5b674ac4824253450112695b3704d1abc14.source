import { useEffect, useState } from 'react'
import { Input, Text, Textarea, View } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'

import { Money, PrimaryButton } from '@/components/ui'
import { formatMoney } from '@/lib/money'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { createReturn } from '@/services/order'

export default function ReturnRequestPage() {
  const router = useRouter()
  const orderId = router.params.orderId || ''
  const orderNo = router.params.orderNo || ''
  const remaining = Math.max(0, Number(router.params.remaining) || 0)
  const currency = router.params.currency || 'CNY'
  const expert = Number(router.params.expert) || 2
  const [reason, setReason] = useState('')
  const [amount, setAmount] = useState(String(remaining))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setTitle('申请退货')
  }, [])

  const submit = async () => {
    if (!orderId) {
      toast('缺少订单参数')
      return
    }
    const trimmed = reason.trim()
    if (!trimmed) {
      toast('请填写退货原因')
      return
    }
    const value = Number(amount)
    if (!Number.isInteger(value) || value < 0 || value > remaining) {
      toast(`退款金额需在 0 ~ ${formatMoney(remaining, currency, expert)} 之间`)
      return
    }
    setBusy(true)
    try {
      await createReturn(orderId, { reason: trimmed, amountMinor: value })
      toast('申请已提交，等待商家审核', 'success')
      setTimeout(() => void Taro.navigateBack(), 800)
    } catch (error) {
      toastError(error)
      setBusy(false)
    }
  }

  return (
    <View className="page">
      <View className="card">
        <Text className="muted tiny">订单 {orderNo || orderId}</Text>
        <View style={{ marginBlockStart: '8px' }}>
          <Text className="muted">剩余可退</Text>
          <Money minor={remaining} currency={currency} expert={expert} />
        </View>
      </View>

      <View className="card" style={{ marginBlockStart: '20px' }}>
        <View className="field">
          <Text className="label">退货原因</Text>
          <Textarea
            className="input input--area"
            value={reason}
            placeholder="请描述退货/退款原因（如尺码不合适、商品破损）"
            maxlength={255}
            onInput={(event) => setReason(event.detail.value)}
          />
        </View>
        <View className="field">
          <Text className="label">退款金额</Text>
          <Input
            className="input"
            type="digit"
            value={amount}
            onInput={(event) => setAmount(event.detail.value)}
          />
          <Text className="muted tiny">0 表示退剩余全额；审核通过后原路退回。</Text>
        </View>
      </View>

      <View className="notice" style={{ marginBlockStart: '20px' }}>
        <Text>
          提交后商家会审核；审核通过才发起退款，是否回补库存由商家确认。
          待审核期间可以撤销申请。
        </Text>
      </View>

      <View className="form-actions">
        <PrimaryButton loading={busy} disabled={busy} onClick={() => void submit()}>
          提交退货申请
        </PrimaryButton>
      </View>
    </View>
  )
}

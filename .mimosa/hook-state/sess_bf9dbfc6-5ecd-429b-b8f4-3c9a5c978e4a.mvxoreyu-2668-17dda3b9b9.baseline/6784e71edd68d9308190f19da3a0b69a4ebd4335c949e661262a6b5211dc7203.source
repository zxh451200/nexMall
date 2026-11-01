import { useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter } from '@tarojs/taro'

import { Cover, Money, PrimaryButton, QtyStepper } from '@/components/ui'
import { addressHeadline, toOrderAddress } from '@/lib/address'
import { coverUrl } from '@/lib/cover'
import { setTitle, toast, toastError } from '@/lib/feedback'
import { track } from '@/lib/analytics'
import { fetchAddresses } from '@/services/member'
import { fetchGroupbuys, joinGroupbuy } from '@/services/marketing'
import { payGroup } from '@/services/order'
import { useSession } from '@/stores/session'
import type { Address, GroupbuyItem } from '@/types/mall'

const ADDRESS_KEY = 'checkout-address'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function realEmail(email: string | undefined): string {
  if (!email || email.endsWith('@wechat.invalid')) return ''
  return email
}

export default function GroupbuyPage() {
  const router = useRouter()
  const groupbuyId = router.params.id || ''
  const { authenticated, member } = useSession()
  const [item, setItem] = useState<GroupbuyItem | null>(null)
  const [activityId, setActivityId] = useState(router.params.activityId || '')
  const [qty, setQty] = useState(1)
  const [email, setEmail] = useState(realEmail(member?.email))
  const [address, setAddress] = useState<Address | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setTitle('拼团下单')
  }, [])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError('')
    fetchGroupbuys()
      .then((items) => {
        if (!alive) return
        const found = items.find((entry) => entry.id === groupbuyId)
        if (!found) {
          setError('拼团活动不存在或已结束')
          return
        }
        setItem(found)
        if (found.perOrderLimit > 0) setQty((current) => Math.min(current, found.perOrderLimit))
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : '拼团活动加载失败')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [groupbuyId])

  useEffect(() => {
    if (!authenticated) return
    setEmail((current) => current || realEmail(member?.email))
    void fetchAddresses()
      .then((list) => {
        setAddress((current) => current ?? list.find((entry) => entry.isDefault) ?? list[0] ?? null)
      })
      .catch(() => undefined)
  }, [authenticated, member?.email])

  useDidShow(() => {
    try {
      const raw = Taro.getStorageSync<string>(ADDRESS_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Address
      if (parsed && parsed.country) setAddress(parsed)
      Taro.removeStorageSync(ADDRESS_KEY)
    } catch {
      // 地址读取失败时保留当前选择
    }
  })

  const submit = async () => {
    if (!item) return
    if (!authenticated) {
      toast('请先登录后再参团')
      void Taro.navigateTo({ url: '/pages/login/index' })
      return
    }
    const target = email.trim()
    if (!EMAIL_RE.test(target)) {
      toast('请填写有效的联系邮箱')
      return
    }
    setBusy(true)
    track('begin_checkout', {
      path: '/subpackages/trade/groupbuy/index',
      props: { groupbuyId: item.id, qty },
    })
    try {
      const result = await joinGroupbuy({
        groupbuyId: item.id,
        activityId: activityId || undefined,
        qty,
        email: target,
        address: address ? toOrderAddress(address) : undefined,
      })
      let paymentNo = ''
      try {
        const pay = await payGroup(result.groupId)
        paymentNo = pay.paymentNo || ''
      } catch {
        // 支付单创建失败时仍进结果页，页面可重新发起
      }
      const query = `groupId=${encodeURIComponent(result.groupId)}${paymentNo ? `&paymentNo=${encodeURIComponent(paymentNo)}` : ''}`
      void Taro.redirectTo({ url: `/subpackages/trade/pay-result/index?${query}` })
    } catch (err) {
      toastError(err)
      setBusy(false)
    }
  }

  if (loading) {
    return (
      <View className="page">
        <View className="card">
          <Text className="muted">加载中…</Text>
        </View>
      </View>
    )
  }

  if (error || !item) {
    return (
      <View className="page">
        <View className="card">
          <Text>{error || '拼团活动不存在'}</Text>
        </View>
      </View>
    )
  }

  const activities = item.activities ?? []
  const maxQty = item.perOrderLimit > 0 ? Math.min(99, item.perOrderLimit) : 99
  const cover = coverUrl(item.cover)

  return (
    <View className="page">
      <View className="card">
        <View className="row">
          {cover ? (
            <View className="thumb">
              <Cover url={cover} width={160} className="cover" />
            </View>
          ) : null}
          <View className="grow">
            <Text className="strong">{item.title}</Text>
            <View className="row row--between" style={{ marginBlockStart: '12px' }}>
              <Money minor={item.priceMinor} currency={item.currency} expert={item.currencyExpert} />
              <Text className="badge badge--success">{item.minMembers} 人成团</Text>
            </View>
            <Text className="muted tiny">
              {item.perOrderLimit > 0 ? `每单最多 ${item.perOrderLimit} 件` : '不限单笔件数'} · 余量 {item.remaining}
            </Text>
          </View>
        </View>
      </View>

      <View className="card" style={{ marginBlockStart: '20px' }}>
        <Text className="label">选择团</Text>
        <View
          className="row row--between"
          style={{ marginBlockStart: '12px' }}
          onClick={() => setActivityId('')}
        >
          <Text>开新团</Text>
          <Text className="badge">{activityId ? '' : '已选'}</Text>
        </View>
        {activities.map((activity) => (
          <View
            key={activity.id}
            className="row row--between"
            style={{ marginBlockStart: '12px' }}
            onClick={() => setActivityId(activity.id)}
          >
            <Text>
              {activity.joined}/{activity.target} 人 · 还差 {Math.max(0, activity.target - activity.joined)} 人
            </Text>
            <Text className="badge badge--success">{activityId === activity.id ? '已选' : '参团'}</Text>
          </View>
        ))}
      </View>

      <View className="card" style={{ marginBlockStart: '20px' }}>
        <View className="row row--between">
          <Text className="label">收货地址</Text>
          <Text className="muted tiny" onClick={() => void Taro.navigateTo({ url: '/subpackages/trade/addresses/index?select=1' })}>
            {address ? '更换' : '选择'}
          </Text>
        </View>
        {address ? (
          <View style={{ marginBlockStart: '8px' }}>
            <Text className="strong">
              {address.nativeName || '收件人'} · {address.phone}
            </Text>
            <Text>{addressHeadline(address)}</Text>
          </View>
        ) : (
          <Text className="muted tiny">可稍后补充；实物商品发货前需要收货地址。</Text>
        )}
      </View>

      <View className="card" style={{ marginBlockStart: '20px' }}>
        <View className="field">
          <Text className="label">联系邮箱</Text>
          <Input
            className="input"
            type="text"
            value={email}
            placeholder="用于接收订单通知"
            onInput={(event) => setEmail(event.detail.value)}
          />
        </View>
        <View className="row row--between" style={{ marginBlockStart: '20px' }}>
          <Text className="muted">数量</Text>
          <QtyStepper value={qty} max={maxQty} onChange={setQty} />
        </View>
      </View>

      <View className="notice" style={{ marginBlockStart: '20px' }}>
        <Text>
          拼团价按团购规则结算，不叠市场换算、税费与等级折扣；支付后等待成团，超时未成团会原路退款。
        </Text>
      </View>

      <View className="form-actions">
        <PrimaryButton loading={busy} disabled={busy} onClick={() => void submit()}>
          {activityId ? '参团并支付' : '开团并支付'}
        </PrimaryButton>
      </View>
    </View>
  )
}

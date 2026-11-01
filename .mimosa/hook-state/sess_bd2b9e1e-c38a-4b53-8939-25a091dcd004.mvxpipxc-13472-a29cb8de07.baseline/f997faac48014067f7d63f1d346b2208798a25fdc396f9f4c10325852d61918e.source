import { useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidShow } from '@tarojs/taro'

import { Cover, Empty, Loading, Money, PrimaryButton, QtyStepper } from '@/components/ui'
import { coverUrl } from '@/lib/cover'
import { setTitle, toast, toastError, openTab } from '@/lib/feedback'
import { trackPageView } from '@/lib/analytics'
import { refreshCart, removeFromCart, setCartQty, useCartStore } from '@/stores/cart'

export default function CartPage() {
  const cart = useCartStore((state) => state.cart)
  const loading = useCartStore((state) => state.loading)
  const [busySku, setBusySku] = useState('')
  const items = cart?.items ?? []
  const total = cart?.totalMinor ?? 0

  useDidShow(() => {
    setTitle('购物车')
    trackPageView('/pages/cart/index')
    void refreshCart().catch(() => undefined)
  })

  const changeQty = async (skuId: string, qty: number) => {
    if (busySku) return
    setBusySku(skuId)
    try {
      await setCartQty(skuId, qty)
    } catch (error) {
      toastError(error)
    } finally {
      setBusySku('')
    }
  }

  const remove = async (skuId: string) => {
    if (busySku) return
    setBusySku(skuId)
    try {
      await removeFromCart(skuId)
      toast('已移除', 'success')
    } catch (error) {
      toastError(error)
    } finally {
      setBusySku('')
    }
  }

  return (
    <View className="page page--flush">
      <View className="page">
        <View className="row row--between">
          <Text className="greeting">购物车</Text>
          <Text className="muted">{items.length} 件</Text>
        </View>

        {loading && !cart ? <Loading /> : null}

        {!loading && items.length === 0 ? (
          <Empty text="购物车还是空的">
            <View
              className="btn btn--ghost btn--small"
              style={{ margin: '24px auto 0', width: '220px' }}
              onClick={() => openTab('/pages/home/index')}
            >
              <Text>去逛逛</Text>
            </View>
          </Empty>
        ) : null}

        {items.map((item) => (
          <View key={item.skuId} className="card">
            <View className="row">
              <Cover url={coverUrl(item.cover)} width={160} className="thumb" />
              <View className="grow">
                <Text className="strong">{item.title}</Text>
                <View className="row row--between" style={{ marginBlockStart: '12px' }}>
                  <Money minor={item.unitMinor} currency={item.currency} expert={item.currencyExpert} />
                  <Text className="muted tiny" onClick={() => void remove(item.skuId)}>
                    删除
                  </Text>
                </View>
                <View className="row row--between" style={{ marginBlockStart: '16px' }}>
                  <QtyStepper
                    value={item.qty}
                    disabled={Boolean(busySku)}
                    onChange={(next) => void changeQty(item.skuId, next)}
                  />
                  <Money
                    minor={item.totalMinor}
                    currency={item.currency}
                    expert={item.currencyExpert}
                    className="strong"
                  />
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>

      {items.length > 0 ? (
        <View className="bottom-bar">
          <View className="bottom-bar__total">
            <Text className="bottom-bar__label">合计</Text>
            <View>
              <Money minor={total} currency={cart?.currency || 'CNY'} expert={cart?.currencyExpert || 2} />
            </View>
          </View>
          <View style={{ width: '260px' }}>
            <PrimaryButton
              disabled={Boolean(busySku)}
              onClick={() => {
                void Taro.navigateTo({ url: '/subpackages/trade/checkout/index' })
              }}
            >
              去结算
            </PrimaryButton>
          </View>
        </View>
      ) : null}
    </View>
  )
}

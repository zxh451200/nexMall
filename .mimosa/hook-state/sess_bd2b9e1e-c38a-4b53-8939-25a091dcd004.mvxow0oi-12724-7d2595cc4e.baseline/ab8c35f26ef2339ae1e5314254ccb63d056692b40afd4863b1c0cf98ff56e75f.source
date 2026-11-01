import { Text, View } from '@tarojs/components'
import Taro from '@tarojs/taro'

import { coverUrl } from '@/lib/cover'
import { formatMoney } from '@/lib/money'
import type { Product } from '@/types/mall'
import { Cover } from './ui'

export function ProductCard({ product }: { product: Product }) {
  const image = coverUrl(product.cover)
  return (
    <View
      className="product-card"
      onClick={() => {
        void Taro.navigateTo({ url: `/subpackages/product/index?id=${encodeURIComponent(product.id)}` })
      }}
    >
      <Cover url={image} width={320} className="product-card__image" />
      <View className="product-card__body">
        <Text className="product-card__title">{product.title}</Text>
        <View className="product-card__meta">
          <Text className="money">{formatMoney(product.baseAmount, product.currency, product.currencyExpert)}</Text>
          {product.shopName ? <Text className="product-card__shop">{product.shopName}</Text> : null}
        </View>
      </View>
    </View>
  )
}

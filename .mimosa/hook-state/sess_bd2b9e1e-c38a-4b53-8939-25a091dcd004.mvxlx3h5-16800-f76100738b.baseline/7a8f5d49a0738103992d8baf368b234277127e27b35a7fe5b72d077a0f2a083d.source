import { useCallback, useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useDidShow, useRouter, useReachBottom } from '@tarojs/taro'

import { ProductCard } from '@/components/product-card'
import { Empty, ErrorState, Loading, Money } from '@/components/ui'
import { formatMoney } from '@/lib/money'
import { remainingText } from '@/lib/date'
import { trackPageView } from '@/lib/analytics'
import { setTitle } from '@/lib/feedback'
import { fetchProductFacets, fetchProducts } from '@/services/catalog'
import { fetchFlashSales, fetchGroupbuys } from '@/services/marketing'
import { usePrefs } from '@/stores/prefs'
import type { FacetCategory, FlashItem, GroupbuyItem, Product } from '@/types/mall'

type Tab = 'all' | 'flash' | 'groupbuy'

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'all', label: '全部商品' },
  { key: 'flash', label: '限时活动' },
  { key: 'groupbuy', label: '拼团' },
]

const SORTS: Array<{ key: string; label: string }> = [
  { key: '', label: '最新' },
  { key: 'price_asc', label: '价格从低到高' },
  { key: 'price_desc', label: '价格从高到低' },
]

function tabOf(value: string | undefined): Tab {
  return value === 'flash' || value === 'groupbuy' ? value : 'all'
}

export default function CategoryPage() {
  const router = useRouter()
  const market = usePrefs((state) => state.market)
  const [tab, setTab] = useState<Tab>(tabOf(router.params.tab))
  const [categories, setCategories] = useState<FacetCategory[]>([])
  const [categoryId, setCategoryId] = useState('')
  const [sort, setSort] = useState('')
  const [products, setProducts] = useState<Product[]>([])
  const [flash, setFlash] = useState<FlashItem[]>([])
  const [groupbuys, setGroupbuys] = useState<GroupbuyItem[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchProducts({
        page: 1,
        pageSize: 20,
        categoryId: categoryId || undefined,
        sort: sort || undefined,
      })
      setProducts(res.list)
      setTotal(res.total)
      setPage(1)
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [categoryId, sort])

  const loadOther = useCallback(async (next: Tab) => {
    setLoading(true)
    setError('')
    try {
      if (next === 'flash') setFlash(await fetchFlashSales())
      if (next === 'groupbuy') setGroupbuys(await fetchGroupbuys())
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setTitle('分类')
    void fetchProductFacets()
      .then((facets) => setCategories(facets.categories))
      .catch(() => undefined)
  }, [market])

  useEffect(() => {
    if (tab === 'all') void loadProducts()
    else void loadOther(tab)
  }, [tab, loadProducts, loadOther])

  useDidShow(() => {
    trackPageView('/pages/category/index')
    // TabBar 页面无法携带 query：首页活动入口用本地存储交接目标页签。
    try {
      const next = Taro.getStorageSync<string>('mall-category-tab')
      if (next === 'all' || next === 'flash' || next === 'groupbuy') {
        setTab(next)
        Taro.removeStorageSync('mall-category-tab')
      }
    } catch {
      // 忽略存储异常
    }
  })

  useReachBottom(() => {
    if (tab !== 'all' || loading || products.length >= total) return
    void fetchProducts({
      page: page + 1,
      pageSize: 20,
      categoryId: categoryId || undefined,
      sort: sort || undefined,
    })
      .then((res) => {
        setProducts((current) => [...current, ...res.list])
        setPage(res.page)
        setTotal(res.total)
      })
      .catch(() => undefined)
  })

  return (
    <View className="page">
      <View className="search-bar" onClick={() => void Taro.navigateTo({ url: '/pages/search/index' })}>
        <Text>搜索商品、店铺、SKU</Text>
      </View>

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

      {tab === 'all' && categories.length > 0 ? (
        <View className="chip-row" style={{ marginBlockEnd: '12px' }}>
          <Text
            className={`chip ${categoryId === '' ? 'chip--active' : ''}`}
            onClick={() => setCategoryId('')}
          >
            全部
          </Text>
          {categories.map((item) => (
            <Text
              key={item.id}
              className={`chip ${categoryId === item.id ? 'chip--active' : ''}`}
              onClick={() => setCategoryId(item.id)}
            >
              {item.name}（{item.count}）
            </Text>
          ))}
        </View>
      ) : null}

      {tab === 'all' ? (
        <View className="chip-row" style={{ marginBlockEnd: '16px' }}>
          {SORTS.map((item) => (
            <Text
              key={item.key || 'newest'}
              className={`chip ${sort === item.key ? 'chip--active' : ''}`}
              onClick={() => setSort(item.key)}
            >
              {item.label}
            </Text>
          ))}
        </View>
      ) : null}

      {loading ? <Loading /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={() => (tab === 'all' ? void loadProducts() : void loadOther(tab))} /> : null}

      {!loading && !error && tab === 'all' ? (
        products.length === 0 ? (
          <Empty text="这个分类下暂时没有在售商品" />
        ) : (
          <View className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </View>
        )
      ) : null}

      {!loading && !error && tab === 'flash' ? (
        flash.length === 0 ? (
          <Empty text="当前没有进行中的限时活动" />
        ) : (
          <View>
            {flash.map((item) => (
              <View
                key={item.id}
                className="card"
                onClick={() => {
                  if (item.productId) {
                    void Taro.navigateTo({
                      url: `/subpackages/product/index?id=${encodeURIComponent(item.productId)}`,
                    })
                  }
                }}
              >
                <View className="row row--between">
                  <Text className="strong">{item.title}</Text>
                  <Text className="badge">剩 {item.remaining}</Text>
                </View>
                <View className="row row--between" style={{ marginBlockStart: '16px' }}>
                  <Money minor={item.priceMinor} currency={item.currency} expert={item.currencyExpert} />
                  <Text className="muted">{remainingText(item.endAt)}后结束</Text>
                </View>
                <Text className="muted tiny">活动价在活动开始后由商家按活动规则履约，下单前请确认商品详情。</Text>
              </View>
            ))}
          </View>
        )
      ) : null}

      {!loading && !error && tab === 'groupbuy' ? (
        groupbuys.length === 0 ? (
          <Empty text="当前没有拼团活动" />
        ) : (
          <View>
            {groupbuys.map((item) => {
              const activity = item.activities?.[0]
              return (
                <View
                  key={item.id}
                  className="card"
                  onClick={() => {
                    if (item.productId) {
                      void Taro.navigateTo({
                        url: `/subpackages/product/index?id=${encodeURIComponent(item.productId)}`,
                      })
                    }
                  }}
                >
                  <View className="row row--between">
                    <Text className="strong">{item.title}</Text>
                    <Text className="badge badge--success">{item.minMembers} 人成团</Text>
                  </View>
                  <View className="row row--between" style={{ marginBlockStart: '16px' }}>
                    <Money minor={item.priceMinor} currency={item.currency} expert={item.currencyExpert} />
                    <Text className="muted">
                      {activity ? `${activity.joined}/${activity.target} 人` : `剩 ${item.remaining} 件`}
                    </Text>
                  </View>
                </View>
              )
            })}
          </View>
        )
      ) : null}
    </View>
  )
}

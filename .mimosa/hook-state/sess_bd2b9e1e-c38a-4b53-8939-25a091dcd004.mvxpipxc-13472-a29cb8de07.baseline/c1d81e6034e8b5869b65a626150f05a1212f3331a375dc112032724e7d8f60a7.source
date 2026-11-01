import { useCallback, useEffect, useState } from 'react'
import { ScrollView, Swiper, SwiperItem, Text, View } from '@tarojs/components'
import Taro, { useDidShow, useReachBottom } from '@tarojs/taro'
import Search from '@taroify/icons/Search'

import { ProductCard } from '@/components/product-card'
import { Cover, Empty, ErrorState, Loading, Money, Section } from '@/components/ui'
import { coverUrl } from '@/lib/cover'
import { formatMoney } from '@/lib/money'
import { trackPageView } from '@/lib/analytics'
import { setTitle, toast } from '@/lib/feedback'
import { loadRecentlyViewed } from '@/lib/recently-viewed'
import { fetchProducts } from '@/services/catalog'
import { fetchBanners } from '@/services/content'
import { fetchFlashSales } from '@/services/marketing'
import { usePrefs, marketOption } from '@/stores/prefs'
import { refreshCart } from '@/stores/cart'
import type { Banner, FlashItem, Product } from '@/types/mall'

const TABS = new Set([
  '/pages/home/index',
  '/pages/category/index',
  '/pages/search/index',
  '/pages/cart/index',
  '/pages/member/index',
])

function openBanner(link?: string): void {
  if (!link) return
  if (link.startsWith('/')) {
    if (TABS.has(link)) void Taro.switchTab({ url: link })
    else void Taro.navigateTo({ url: link })
    return
  }
  void Taro.setClipboardData({ data: link }).then(() => toast('活动链接已复制'))
}

export default function HomePage() {
  const market = usePrefs((state) => state.market)
  const [banners, setBanners] = useState<Banner[]>([])
  const [flash, setFlash] = useState<FlashItem[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [recent, setRecent] = useState<Product[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const [bannerRes, flashRes, productRes] = await Promise.allSettled([
      fetchBanners(market),
      fetchFlashSales(),
      fetchProducts({ page: 1, pageSize: 10 }),
    ])
    if (bannerRes.status === 'fulfilled') setBanners(bannerRes.value)
    if (flashRes.status === 'fulfilled') setFlash(flashRes.value)
    if (productRes.status === 'fulfilled') {
      setProducts(productRes.value.list)
      setTotal(productRes.value.total)
      setPage(1)
    } else {
      setError(productRes.reason instanceof Error ? productRes.reason.message : '商品加载失败')
    }
    setLoading(false)
  }, [market])

  useEffect(() => {
    void load()
  }, [load])

  useDidShow(() => {
    setTitle('NexMall 商城')
    trackPageView('/pages/home/index')
    setRecent(loadRecentlyViewed())
    void refreshCart().catch(() => undefined)
  })

  useReachBottom(() => {
    if (loadingMore || products.length >= total) return
    setLoadingMore(true)
    fetchProducts({ page: page + 1, pageSize: 10 })
      .then((res) => {
        setProducts((current) => [...current, ...res.list])
        setPage(res.page)
        setTotal(res.total)
      })
      .catch(() => undefined)
      .finally(() => setLoadingMore(false))
  })

  return (
    <View className="page page--flush">
      <View className="home-header">
        <View className="row row--between">
          <View>
            <Text className="greeting">NexMall</Text>
            <View>
              <Text className="muted">{marketOption(market).label} · {marketOption(market).currency}</Text>
            </View>
          </View>
          <Text className="link" onClick={() => void Taro.switchTab({ url: '/pages/category/index' })}>
            全部分类
          </Text>
        </View>
        <View
          className="search-bar home-search"
          onClick={() => void Taro.navigateTo({ url: '/pages/search/index' })}
        >
          <Search size={18} style={{ color: 'var(--color-muted)' }} />
          <Text>搜索商品、店铺、SKU</Text>
        </View>
        <View className="chip-row home-search">
          {[
            { label: '全部', tab: 'all' },
            { label: '秒杀', tab: 'flash' },
            { label: '拼团', tab: 'groupbuy' },
          ].map((item) => (
            <Text
              key={item.tab}
              className="chip"
              onClick={() => {
                try {
                  Taro.setStorageSync('mall-category-tab', item.tab)
                } catch {
                  // 存储不可用时仍进入分类页
                }
                void Taro.switchTab({ url: '/pages/category/index' })
              }}
            >
              {item.label}
            </Text>
          ))}
        </View>
      </View>

      {loading ? <Loading /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={() => void load()} /> : null}

      {!loading && !error ? (
        <View className="page">
          {banners.length > 0 ? (
            <Swiper className="cover-banner" indicatorDots autoplay circular interval={4500}>
              {banners.map((banner) => (
                <SwiperItem key={banner.id || banner.title}>
                  <View className="cover-banner" onClick={() => openBanner(banner.link)}>
                    <Cover url={banner.image} width={960} className="cover" />
                    {!banner.image ? (
                      <View className="empty">
                        <Text>{banner.title}</Text>
                      </View>
                    ) : null}
                  </View>
                </SwiperItem>
              ))}
            </Swiper>
          ) : null}

          {flash.length > 0 ? (
            <Section
              title="限时活动"
              extra="更多"
              onExtra={() => void Taro.switchTab({ url: '/pages/category/index' })}
            >
              <ScrollView scrollX className="h-scroll">
                {flash.slice(0, 10).map((item) => {
                  const cover = coverUrl(item.cover)
                  return (
                    <View
                      key={item.id}
                      className="flash"
                      onClick={() => {
                        if (item.productId) {
                          void Taro.navigateTo({
                            url: `/subpackages/product/index?id=${encodeURIComponent(item.productId)}`,
                          })
                        }
                      }}
                    >
                      <View className="flash__image">
                        {cover ? (
                          <Cover url={cover} width={320} className="cover" />
                        ) : (
                          <View className="empty">
                            <Text className="tiny">限时价</Text>
                          </View>
                        )}
                      </View>
                      <Text className="flash__title">{item.title}</Text>
                      <View className="flash__price">
                        <Text className="money">{formatMoney(item.priceMinor, item.currency, item.currencyExpert)}</Text>
                        <Text className="flash__origin">剩 {item.remaining}</Text>
                      </View>
                    </View>
                  )
                })}
              </ScrollView>
            </Section>
          ) : null}

          {recent.length > 0 ? (
            <Section title="最近浏览">
              <View className="product-grid">
                {recent.slice(0, 4).map((item) => (
                  <ProductCard key={item.id} product={item} />
                ))}
              </View>
            </Section>
          ) : null}

          <Section title="为你推荐" extra={total > 0 ? `${total} 件` : undefined}>
            {products.length === 0 ? (
              <Empty text="暂时没有在售商品" />
            ) : (
              <View className="product-grid">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </View>
            )}
            {loadingMore ? <Loading text="加载更多…" /> : null}
          </Section>

          <View className="row" style={{ justifyContent: 'center', padding: '32px 0' }}>
            <Text
              className="muted"
              onClick={() => void Taro.navigateTo({ url: '/subpackages/content/articles/index' })}
            >
              商城资讯
            </Text>
            <Text className="muted">·</Text>
            <Text
              className="muted"
              onClick={() => void Taro.navigateTo({ url: '/subpackages/content/legal/index?type=privacy' })}
            >
              隐私政策
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { Input, Text, View } from '@tarojs/components'
import Taro, { useRouter, useReachBottom } from '@tarojs/taro'
import Search from '@taroify/icons/Search'

import { ProductCard } from '@/components/product-card'
import { Empty, ErrorState, Loading } from '@/components/ui'
import { setTitle } from '@/lib/feedback'
import { track } from '@/lib/analytics'
import { fetchProducts } from '@/services/catalog'
import type { Product } from '@/types/mall'

const HISTORY_KEY = 'mall-search-history'
const HOT = ['衬衫', '咖啡', '耳机', '护肤', '家居']

function readHistory(): string[] {
  try {
    const value = Taro.getStorageSync<string[]>(HISTORY_KEY)
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string').slice(0, 8) : []
  } catch {
    return []
  }
}

function saveHistory(keyword: string): void {
  const next = [keyword, ...readHistory().filter((item) => item !== keyword)].slice(0, 8)
  try {
    Taro.setStorageSync(HISTORY_KEY, next)
  } catch {
    // 存储不可用时忽略
  }
}

export default function SearchPage() {
  const router = useRouter()
  const [keyword, setKeyword] = useState(router.params.keyword || '')
  const [submitted, setSubmitted] = useState(router.params.keyword || '')
  const [history, setHistory] = useState<string[]>(readHistory())
  const [products, setProducts] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const search = useCallback(async (value: string) => {
    const term = value.trim()
    if (!term) return
    setSubmitted(term)
    setLoading(true)
    setError('')
    try {
      const res = await fetchProducts({ page: 1, pageSize: 20, keyword: term })
      setProducts(res.list)
      setTotal(res.total)
      setPage(1)
      saveHistory(term)
      setHistory(readHistory())
      track('search', { path: '/pages/search/index', props: { keyword: term } })
    } catch (err) {
      setError(err instanceof Error ? err.message : '搜索失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setTitle('搜索')
    if (router.params.keyword?.trim()) void search(router.params.keyword)
  }, [router.params.keyword, search])

  useReachBottom(() => {
    if (loading || !submitted || products.length >= total) return
    setLoading(true)
    fetchProducts({ page: page + 1, pageSize: 20, keyword: submitted })
      .then((res) => {
        setProducts((current) => [...current, ...res.list])
        setPage(res.page)
        setTotal(res.total)
      })
      .catch(() => undefined)
      .finally(() => setLoading(false))
  })

  return (
    <View className="page">
      <View className="row">
        <Input
          className="input grow"
          value={keyword}
          placeholder="搜索商品、店铺、SKU"
          confirmType="search"
          onInput={(event) => setKeyword(event.detail.value)}
          onConfirm={() => void search(keyword)}
        />
        <View className="btn btn--small" style={{ gap: '6px' }} onClick={() => void search(keyword)}>
          <Search size={16} style={{ color: 'var(--color-surface)' }} />
          <Text>搜索</Text>
        </View>
      </View>

      {!submitted ? (
        <View className="section">
          {history.length > 0 ? (
            <View>
              <View className="row row--between">
                <Text className="strong">最近搜索</Text>
                <Text
                  className="muted"
                  onClick={() => {
                    setHistory([])
                    try {
                      Taro.removeStorageSync(HISTORY_KEY)
                    } catch {
                      // 忽略
                    }
                  }}
                >
                  清空
                </Text>
              </View>
              <View className="chip-row" style={{ marginBlockStart: '16px' }}>
                {history.map((item) => (
                  <Text
                    key={item}
                    className="chip"
                    onClick={() => {
                      setKeyword(item)
                      void search(item)
                    }}
                  >
                    {item}
                  </Text>
                ))}
              </View>
            </View>
          ) : null}

          <View className="section">
            <Text className="strong">热门搜索</Text>
            <View className="chip-row" style={{ marginBlockStart: '16px' }}>
              {HOT.map((item) => (
                <Text
                  key={item}
                  className="chip"
                  onClick={() => {
                    setKeyword(item)
                    void search(item)
                  }}
                >
                  {item}
                </Text>
              ))}
            </View>
          </View>
        </View>
      ) : null}

      {loading && products.length === 0 ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void search(submitted)} /> : null}

      {!error && submitted && !loading && products.length === 0 ? (
        <Empty text={`没有找到与「${submitted}」相关的商品`} />
      ) : null}

      {products.length > 0 ? (
        <View className="section">
          <Text className="muted">共 {total} 件商品</Text>
          <View className="product-grid" style={{ marginBlockStart: '16px' }}>
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </View>
          {loading ? <Loading text="加载更多…" /> : null}
        </View>
      ) : null}
    </View>
  )
}

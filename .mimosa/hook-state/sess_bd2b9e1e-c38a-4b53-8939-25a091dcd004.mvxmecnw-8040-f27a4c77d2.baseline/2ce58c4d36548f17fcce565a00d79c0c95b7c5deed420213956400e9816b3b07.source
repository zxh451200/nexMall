import { useCallback, useEffect, useState } from 'react'
import { Text, View } from '@tarojs/components'
import Taro, { useReachBottom } from '@tarojs/taro'

import { Empty, ErrorState, Loading } from '@/components/ui'
import { formatDay } from '@/lib/date'
import { setTitle } from '@/lib/feedback'
import { fetchArticles } from '@/services/content'
import type { ArticleSummary } from '@/types/mall'

export default function ArticlesPage() {
  const [list, setList] = useState<ArticleSummary[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchArticles({ lang: 'zh-CN', page: 1, pageSize: 20 })
      setList(res.list)
      setTotal(res.total)
      setPage(1)
    } catch (err) {
      setError(err instanceof Error ? err.message : '资讯加载失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setTitle('商城资讯')
    void load()
  }, [load])

  useReachBottom(() => {
    if (loading || list.length >= total) return
    setLoading(true)
    fetchArticles({ lang: 'zh-CN', page: page + 1, pageSize: 20 })
      .then((res) => {
        setList((current) => [...current, ...res.list])
        setPage(res.page)
        setTotal(res.total)
      })
      .catch(() => undefined)
      .finally(() => setLoading(false))
  })

  return (
    <View className="page">
      <Text className="greeting">商城资讯</Text>
      {loading && list.length === 0 ? <Loading /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!loading && !error && list.length === 0 ? <Empty text="暂无资讯" /> : null}

      {list.map((article) => (
        <View
          key={article.id || article.slug}
          className="card"
          style={{ marginBlockStart: '20px' }}
          onClick={() =>
            void Taro.navigateTo({
              url: `/subpackages/content/article/index?slug=${encodeURIComponent(article.slug)}`,
            })
          }
        >
          <Text className="strong">{article.title}</Text>
          {article.summary ? (
            <View style={{ marginBlockStart: '8px' }}>
              <Text className="muted">{article.summary}</Text>
            </View>
          ) : null}
          <View className="row row--between" style={{ marginBlockStart: '12px' }}>
            <Text className="muted tiny">{formatDay(article.publishedAt)}</Text>
            <Text className="muted">›</Text>
          </View>
        </View>
      ))}

      {loading && list.length > 0 ? <Loading text="加载更多…" /> : null}
    </View>
  )
}

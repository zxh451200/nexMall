import { useCallback, useEffect, useState } from 'react'
import { RichText, Text, View } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'

import { ErrorState, Loading } from '@/components/ui'
import { formatDay } from '@/lib/date'
import { setTitle } from '@/lib/feedback'
import { sanitizeHtml } from '@/lib/sanitize'
import { fetchArticle } from '@/services/content'
import type { ArticleDetail } from '@/types/mall'

export default function ArticlePage() {
  const router = useRouter()
  const slug = router.params.slug || ''
  const [article, setArticle] = useState<ArticleDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!slug) {
      setError('缺少文章参数')
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    try {
      const data = await fetchArticle(slug, 'zh-CN')
      setArticle(data)
      setTitle(data.title || '资讯')
    } catch (err) {
      setError(err instanceof Error ? err.message : '文章加载失败')
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) {
    return (
      <View className="page">
        <Loading />
      </View>
    )
  }

  if (error || !article) {
    return (
      <View className="page">
        <ErrorState message={error || '文章不存在'} onRetry={() => void load()} />
      </View>
    )
  }

  return (
    <View className="page">
      <Text style={{ fontSize: '40px', fontWeight: 600 }}>{article.title}</Text>
      <View style={{ marginBlock: '8px 20px' }}>
        <Text className="muted tiny">{formatDay(article.publishedAt)}</Text>
      </View>
      <View className="article-body">
        {sanitizeHtml(article.bodyHtml) ? (
          <RichText nodes={sanitizeHtml(article.bodyHtml)} />
        ) : (
          <Text className="muted">暂无正文</Text>
        )}
      </View>
    </View>
  )
}

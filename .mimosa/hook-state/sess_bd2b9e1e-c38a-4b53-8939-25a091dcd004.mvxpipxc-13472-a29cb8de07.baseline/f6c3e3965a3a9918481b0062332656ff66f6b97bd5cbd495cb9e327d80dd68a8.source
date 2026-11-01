import { useCallback, useEffect, useState } from 'react'
import { RichText, Text, View } from '@tarojs/components'
import { useRouter } from '@tarojs/taro'

import { ErrorState, Loading } from '@/components/ui'
import { formatDay } from '@/lib/date'
import { setTitle } from '@/lib/feedback'
import { sanitizeHtml } from '@/lib/sanitize'
import { fetchLegal } from '@/services/content'
import { usePrefs } from '@/stores/prefs'
import type { LegalDocument, LegalType } from '@/types/mall'

const TITLES: Record<LegalType, string> = {
  privacy: '隐私政策',
  terms: '服务条款',
  returns: '退换货政策',
  shipping: '配送政策',
  impressum: '经营信息',
}

const TYPES: LegalType[] = ['privacy', 'terms', 'returns', 'shipping', 'impressum']

function typeOf(value: string | undefined): LegalType {
  return TYPES.includes(value as LegalType) ? (value as LegalType) : 'privacy'
}

export default function LegalPage() {
  const router = useRouter()
  const type = typeOf(router.params.type)
  const market = usePrefs((state) => state.market)
  const [doc, setDoc] = useState<LegalDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setTitle(TITLES[type])
    setLoading(true)
    setError('')
    try {
      setDoc(await fetchLegal(type, market, 'zh-CN'))
    } catch (err) {
      setError(err instanceof Error ? err.message : '法务文本加载失败')
    } finally {
      setLoading(false)
    }
  }, [market, type])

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

  if (error || !doc) {
    return (
      <View className="page">
        <Text style={{ fontSize: '40px', fontWeight: 600 }}>{TITLES[type]}</Text>
        <ErrorState message={error || '内容未配置'} onRetry={() => void load()} />
      </View>
    )
  }

  const placeholder = doc.html.includes('[PLACEHOLDER]')
  const html = sanitizeHtml(doc.html)

  return (
    <View className="page">
      <Text style={{ fontSize: '40px', fontWeight: 600 }}>{TITLES[type]}</Text>
      <Text className="muted tiny" style={{ display: 'block', marginBlock: '8px 20px' }}>
        {doc.market || market} · {doc.lang} {doc.effectiveAt ? `· 生效 ${formatDay(doc.effectiveAt)}` : ''}
      </Text>

      {placeholder ? (
        <View className="notice" style={{ marginBlockEnd: '20px' }}>
          <Text>该文本仍为占位内容，上线前必须由法务替换；请勿据此作购买决策。</Text>
        </View>
      ) : null}

      <View className="article-body">
        {html ? <RichText nodes={html} /> : <Text className="muted">暂无内容</Text>}
      </View>
    </View>
  )
}

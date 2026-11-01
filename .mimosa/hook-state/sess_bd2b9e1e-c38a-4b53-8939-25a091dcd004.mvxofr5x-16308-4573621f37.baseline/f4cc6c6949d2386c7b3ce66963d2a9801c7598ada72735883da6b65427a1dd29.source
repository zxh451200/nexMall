import { useEffect } from 'react'

import { t, useI18n, type MessageKey } from '@/i18n'

/**
 * 设置 document.title。
 * mode='key' 时 title 是字典 key；mode='text' 时是后端返回的原始标题（如商品名）。
 */
export function usePageTitle(
  title?: string | null,
  mode: 'key' | 'text' = 'key',
): void {
  const { locale } = useI18n()

  useEffect(() => {
    if (!title) {
      document.title = t('meta.title')
      return
    }
    const resolved = mode === 'text' ? title : t(title as MessageKey)
    document.title = `${resolved} · NexMall`
  }, [title, mode, locale])
}

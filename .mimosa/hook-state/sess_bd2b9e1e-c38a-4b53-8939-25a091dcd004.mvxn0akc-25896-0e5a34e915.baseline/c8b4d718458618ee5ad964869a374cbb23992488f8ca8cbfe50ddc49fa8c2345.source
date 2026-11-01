import { useState } from 'react'
import { Link } from 'react-router-dom'

import { useI18n } from '@/i18n'
import { readConsent, writeConsent, type ConsentChoice } from '@/lib/consent'

/**
 * Cookie 同意横幅：默认只展示一次。
 * 必要 Cookie（登录、购物车）不依赖同意；分析类埋点必须通过 hasAnalyticsConsent()。
 */
export function CookieConsent() {
  const { t } = useI18n()
  const [visible, setVisible] = useState(() => readConsent() === null)

  if (!visible) return null

  const choose = (choice: ConsentChoice) => {
    writeConsent(choice)
    setVisible(false)
  }

  return (
    <div
      role="region"
      aria-label={t('cookie.title')}
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-border bg-background/95 px-4 py-4 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur md:px-6"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-3 md:flex-row md:items-center md:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">{t('cookie.title')}</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {t('cookie.description')}{' '}
            <Link to="/legal/privacy" className="underline underline-offset-2 hover:text-foreground">
              {t('cookie.privacy')}
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 md:flex-row">
          <button
            type="button"
            className="min-h-11 rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            onClick={() => choose('necessary')}
          >
            {t('cookie.necessaryOnly')}
          </button>
          <button
            type="button"
            className="min-h-11 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onClick={() => choose('all')}
          >
            {t('cookie.acceptAll')}
          </button>
        </div>
      </div>
    </div>
  )
}

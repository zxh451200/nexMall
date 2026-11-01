import { useState } from 'react'

import { eraseMyAccount, exportMyData } from '@/api/member'
import { useToast } from '@/components/toast'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { clearMemberToken } from '@/lib/session'

/**
 * 数据主体自助入口：下载本人全部数据、注销账号。
 * 注销是不可恢复动作，要求输入固定确认词后才允许提交。
 */
export function PrivacyCard() {
  const { t } = useI18n()
  const { toast } = useToast()
  const [exporting, setExporting] = useState(false)
  const [eraseOpen, setEraseOpen] = useState(false)
  const [eraseWord, setEraseWord] = useState('')
  const [erasing, setErasing] = useState(false)

  const confirmWord = t('privacy.eraseWord')

  const onExport = async () => {
    setExporting(true)
    try {
      await exportMyData()
      toast(t('privacy.exported'))
    } catch (err) {
      toast(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  const onErase = async () => {
    if (eraseWord.trim() !== confirmWord) return
    setErasing(true)
    try {
      await eraseMyAccount()
      clearMemberToken()
      toast(t('privacy.erased'))
      window.location.href = '/'
    } catch (err) {
      toast(errorMessage(err))
      setErasing(false)
    }
  }

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
      <h2 className="text-base font-semibold">{t('privacy.title')}</h2>
      <p className="mt-1 text-sm leading-6 text-muted-foreground">{t('privacy.description')}</p>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void onExport()}
          disabled={exporting}
          className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium disabled:opacity-60"
        >
          {exporting ? t('privacy.exporting') : t('privacy.export')}
        </button>
        <button
          type="button"
          onClick={() => setEraseOpen((v) => !v)}
          className="inline-flex min-h-11 items-center rounded-xl border border-destructive/40 px-4 text-sm font-medium text-destructive"
        >
          {t('privacy.erase')}
        </button>
      </div>

      {eraseOpen ? (
        <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm font-medium text-destructive">{t('privacy.eraseHint')}</p>
          <label className="mt-3 grid gap-1 text-sm">
            <span className="text-muted-foreground">
              {t('privacy.eraseWordHint')} <bdi className="font-mono">{confirmWord}</bdi>
            </span>
            <input
              className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-destructive"
              value={eraseWord}
              onChange={(e) => setEraseWord(e.target.value)}
              placeholder={t('privacy.erasePlaceholder')}
              autoComplete="off"
            />
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void onErase()}
              disabled={erasing || eraseWord.trim() !== confirmWord}
              className="inline-flex min-h-11 items-center rounded-xl bg-destructive px-4 text-sm font-semibold text-destructive-foreground disabled:opacity-50"
            >
              {erasing ? t('privacy.erasing') : t('privacy.eraseConfirm')}
            </button>
            <button
              type="button"
              onClick={() => {
                setEraseOpen(false)
                setEraseWord('')
              }}
              className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 text-sm font-medium"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}

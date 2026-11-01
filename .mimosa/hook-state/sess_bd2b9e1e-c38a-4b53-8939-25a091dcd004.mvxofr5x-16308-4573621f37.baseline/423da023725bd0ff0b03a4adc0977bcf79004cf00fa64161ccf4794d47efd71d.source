import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import { verifyEmail } from '@/api/member'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { usePageTitle } from '@/lib/use-page-title'

/** 邮箱验证落地页：带着邮件里的 token 打开后自动提交，只允许提交一次。 */
export function VerifyEmailPage() {
  const { t } = useI18n()
  usePageTitle('verify.pageTitle')
  const [params] = useSearchParams()
  const token = params.get('token')?.trim() ?? ''
  const started = useRef(false)
  const [done, setDone] = useState(false)

  const mutation = useMutation({
    mutationFn: (value: string) => verifyEmail(value),
    onSuccess: () => setDone(true),
  })

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    mutation.mutate(token)
    // mutation 是稳定对象；这里只关心 token 首次出现。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 md:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
        {t('account.eyebrow')}
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{t('verify.pageTitle')}</h1>

      <div className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
        {!token ? (
          <div role="alert">
            <p className="flex items-start gap-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              {t('verify.invalidLink')}
            </p>
            <Link
              to="/account"
              className="mt-5 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
            >
              {t('verify.back')}
            </Link>
          </div>
        ) : done ? (
          <div role="status">
            <p className="flex items-start gap-2 text-sm font-medium text-foreground">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              {t('verify.success')}
            </p>
            <Link
              to="/account"
              className="mt-5 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
            >
              {t('verify.back')}
            </Link>
          </div>
        ) : mutation.isError ? (
          <div role="alert">
            <p className="flex items-start gap-2 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              {errorMessage(mutation.error)}
            </p>
            <Link
              to="/account"
              className="mt-5 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
            >
              {t('verify.resend')}
            </Link>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {t('verify.verifying')}
          </p>
        )}
      </div>
    </div>
  )
}

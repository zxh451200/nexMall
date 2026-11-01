import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { requestPasswordReset } from '@/api/member'
import { useI18n, type MessageKey } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { cn } from '@/lib/cn'
import { usePageTitle } from '@/lib/use-page-title'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const inputBase =
  'mt-1.5 h-12 w-full rounded-xl border border-border bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20'

/** 申请密码重置链接。无论邮箱是否注册，成功页文案一致，避免枚举账号。 */
export function ForgotPasswordPage() {
  const { t } = useI18n()
  usePageTitle('forgot.pageTitle')
  const [email, setEmail] = useState('')
  const [formError, setFormError] = useState<MessageKey | null>(null)
  const [sent, setSent] = useState(false)

  const mutation = useMutation({
    mutationFn: (value: string) => requestPasswordReset(value),
    onSuccess: () => setSent(true),
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (mutation.isPending) return
    const value = email.trim()
    if (!EMAIL_PATTERN.test(value)) {
      setFormError('forgot.errorEmail')
      return
    }
    setFormError(null)
    mutation.mutate(value)
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-10 md:py-16">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
        {t('account.eyebrow')}
      </p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">{t('forgot.title')}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t('forgot.subtitle')}</p>

      <div className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
        {sent ? (
          <div role="status">
            <p className="flex items-start gap-2 text-sm font-medium text-foreground">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              {t('forgot.sent')}
            </p>
            <Link
              to="/account"
              className="mt-5 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
            >
              {t('forgot.back')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="forgot-email" className="block text-sm font-medium">
              {t('forgot.email')}
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (formError) setFormError(null)
                }}
                autoComplete="email"
                inputMode="email"
                placeholder="name@example.com"
                aria-invalid={formError === 'forgot.errorEmail'}
                className={cn(inputBase, 'mt-1.5')}
              />
            </label>

            {formError ? (
              <p className="mt-3 flex items-start gap-1.5 text-sm text-destructive" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {t(formError)}
              </p>
            ) : null}
            {mutation.isError ? (
              <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
                {errorMessage(mutation.error)}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={mutation.isPending}
              className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {mutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              {t(mutation.isPending ? 'forgot.sending' : 'forgot.submit')}
            </button>
            <Link
              to="/account"
              className="mt-4 inline-flex h-11 items-center text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              {t('forgot.back')}
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}

import { useMutation } from '@tanstack/react-query'
import { Loader2, Mail } from 'lucide-react'

import { resendEmailVerification } from '@/api/member'
import { useToast } from '@/components/toast'
import { useI18n } from '@/i18n'
import { errorMessage } from '@/lib/api'

/**
 * 未验证邮箱提示条：只提示不拦路，点按钮重新发送验证邮件。
 * 已验证（或后端老版本不返回字段）时不渲染。
 */
export function EmailVerifyBanner({ verified }: { verified: boolean }) {
  const { t } = useI18n()
  const { toast } = useToast()
  const mutation = useMutation({
    mutationFn: resendEmailVerification,
    onSuccess: () => toast(t('account.verifySent')),
  })

  if (verified) return null

  return (
    <section className="mt-6 rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{t('account.verifyTitle')}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t('account.verifyBody')}</p>
            {mutation.isError ? (
              <p className="mt-1 text-xs text-destructive" role="alert">
                {errorMessage(mutation.error)}
              </p>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-primary/40 bg-card px-4 text-sm font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-60"
        >
          {mutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Mail className="h-4 w-4" aria-hidden="true" />
          )}
          {t(mutation.isPending ? 'account.verifyResending' : 'account.verifyResend')}
        </button>
      </div>
    </section>
  )
}

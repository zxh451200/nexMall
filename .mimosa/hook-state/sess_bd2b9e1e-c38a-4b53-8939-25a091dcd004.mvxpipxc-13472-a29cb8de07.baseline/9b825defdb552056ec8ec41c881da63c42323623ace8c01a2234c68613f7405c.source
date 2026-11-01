import { ArrowRight, Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { subscribeNewsletter } from '@/api/content'
import { useI18n, type MessageKey } from '@/i18n'
import type { LegalType } from '@/types/mall'

const LEGAL_LINKS: ReadonlyArray<{ type: LegalType; labelKey: MessageKey }> = [
  { type: 'privacy', labelKey: 'legal.type.privacy' },
  { type: 'terms', labelKey: 'legal.type.terms' },
  { type: 'returns', labelKey: 'legal.type.returns' },
  { type: 'shipping', labelKey: 'legal.type.shipping' },
]

function FooterLink({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-9 items-center text-sm text-background/65 transition hover:text-background"
    >
      {label}
    </Link>
  )
}

export function SiteFooter() {
  const { t, locale } = useI18n()
  const year = new Date().getFullYear()
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<MessageKey | null>(null)

  const handleSubscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError('footer.newsletterInvalid')
      return
    }
    setPending(true)
    setError(null)
    try {
      await subscribeNewsletter({ email: value, locale })
      setDone(true)
      setEmail('')
    } catch {
      setError('footer.newsletterFailed')
    } finally {
      setPending(false)
    }
  }

  return (
    <footer className="mt-20 border-t border-foreground/10 bg-foreground text-background">
      {/* 订阅带：大牌页脚标配，落库到 biz_newsletter_subscriber */}
      <div className="border-b border-background/10">
        <div className="mx-auto grid w-full max-w-[1440px] items-center gap-6 px-5 py-12 md:grid-cols-2 md:px-8 md:py-14">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-background/40">
              {t('footer.newsletterEyebrow')}
            </p>
            <h2 className="mt-2 font-display text-2xl tracking-[-0.02em] text-background md:text-3xl">
              {t('footer.newsletterTitle')}
            </h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-background/60">
              {t('footer.newsletterNote')}
            </p>
          </div>
          <form onSubmit={(event) => void handleSubscribe(event)} noValidate className="w-full md:justify-self-end md:max-w-md">
            <div className="flex items-center gap-3 border-b border-background/30 pb-2 transition focus-within:border-background">
              <input
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (error || done) {
                    setError(null)
                    setDone(false)
                  }
                }}
                placeholder={t('footer.newsletterPlaceholder')}
                aria-label={t('footer.newsletterAction')}
                autoComplete="email"
                className="h-11 w-full bg-transparent text-sm text-background placeholder:text-background/40 focus:outline-none"
              />
              <button
                type="submit"
                disabled={pending}
                aria-label={t('footer.newsletterAction')}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background text-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                )}
              </button>
            </div>
            {done ? (
              <p className="mt-2 text-xs text-background/75" role="status">
                {t('footer.newsletterSuccess')}
              </p>
            ) : null}
            {error ? (
              <p className="mt-2 text-xs text-red-300" role="alert">
                {t(error)}
              </p>
            ) : null}
            <p className="mt-2 text-[11px] text-background/40">{t('footer.newsletterPrivacy')}</p>
          </form>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1440px] gap-12 px-5 py-14 md:grid-cols-[1.2fr_0.6fr_0.6fr_0.6fr] md:px-8 md:py-20">
        <div>
          <Link to="/" className="font-display text-4xl tracking-[-0.04em] text-background md:text-5xl">
            {t('brand.name')}
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-6 text-background/60">{t('footer.note')}</p>
          <p className="mt-8 text-[10px] font-semibold uppercase tracking-[0.28em] text-background/40">
            {t('footer.payments')}
          </p>
          <p className="mt-2 text-xs tracking-[0.08em] text-background/55">
            VISA · MASTERCARD · STRIPE · WECHAT PAY
          </p>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-background/40">
            {t('footer.shop')}
          </p>
          <div className="mt-4 flex flex-col items-start">
            <FooterLink to="/shop" label={t('nav.shop')} />
            <FooterLink to="/deals" label={t('nav.deals')} />
            <FooterLink to="/articles" label={t('nav.articles')} />
            <FooterLink to="/shop" label={t('catalog.title')} />
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-background/40">
            {t('footer.help')}
          </p>
          <div className="mt-4 flex flex-col items-start">
            <FooterLink to="/orders/lookup" label={t('nav.lookup')} />
            <FooterLink to="/legal/returns" label={t('legal.type.returns')} />
            <FooterLink to="/legal/shipping" label={t('legal.type.shipping')} />
            <FooterLink to="/account" label={t('account.entry')} />
          </div>
        </div>

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-background/40">
            {t('footer.company')}
          </p>
          <div className="mt-4 flex flex-col items-start">
            {LEGAL_LINKS.filter((item) => item.type === 'privacy' || item.type === 'terms' || item.type === 'impressum').map((item) => (
              <FooterLink key={item.type} to={`/legal/${item.type}`} label={t(item.labelKey)} />
            ))}
            <FooterLink to="/articles" label={t('articles.title')} />
          </div>
        </div>
      </div>

      <div className="border-t border-background/10">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-5 py-6 text-[10px] uppercase tracking-[0.16em] text-background/35 md:flex-row md:items-center md:justify-between md:px-8">
          <p>{t('footer.copyright', { year })}</p>
          <p>{t('footer.note')}</p>
        </div>
      </div>
    </footer>
  )
}

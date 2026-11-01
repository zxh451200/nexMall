import { useEffect, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Chrome,
  Loader2,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  User,
} from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'

import {
  createAddress,
  deleteAddress,
  fetchOAuthProviders,
  loginByPhoneCode,
  loginMember,
  logoutMember,
  oauthStartURL,
  registerByPhone,
  registerMember,
  sendPhoneLoginCode,
  updateAddress,
} from '@/api/member'
import { mergeCart } from '@/api/mall'
import { AddressForm } from '@/components/address-form'
import { EmailVerifyBanner } from '@/components/email-verify-banner'
import { FavoritesCard } from '@/components/favorites-card'
import { OrdersCard } from '@/components/orders-card'
import { PointsCard } from '@/components/points-card'
import { PrivacyCard } from '@/components/privacy-card'
import { TierCard } from '@/components/tier-card'
import { WalletCard } from '@/components/wallet-card'
import { useToast } from '@/components/toast'
import { useI18n, type MessageKey } from '@/i18n'
import { errorMessage } from '@/lib/api'
import { addressHeadline, addressRegion } from '@/lib/address'
import { cn } from '@/lib/cn'
import { countryName } from '@/lib/countries'
import {
  memberDisplayName,
  memberInitial,
  memberKeys,
  useAddressesQuery,
  useCountriesQuery,
  useMemberQuery,
} from '@/lib/member'
import {
  clearMemberToken,
  consumeOAuthTokens,
  getAnonToken,
  setAnonToken,
  setMemberRefresh,
  setMemberToken,
  useMemberToken,
} from '@/lib/session'
import { usePageTitle } from '@/lib/use-page-title'
import type { Address, AddressInput, AuthResult, Member } from '@/types/mall'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9]{7,15}$/

type AuthMode = 'login' | 'register'
type LoginMethod = 'password' | 'code'
type RegisterType = 'email' | 'phone'

const inputBase =
  'mt-1.5 h-12 w-full rounded-xl border bg-background px-3.5 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2'
const inputNormal = 'border-border focus:border-primary focus:ring-primary/20'

function AuthPanel() {
  const { t } = useI18n()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [entryParams] = useSearchParams()
  // 首页「我的京东」面板的注册入口用 ?mode=register 直达。
  const [mode, setMode] = useState<AuthMode>(entryParams.get('mode') === 'register' ? 'register' : 'login')
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('password')
  const [registerType, setRegisterType] = useState<RegisterType>('email')
  const [account, setAccount] = useState('') // 密码登录：邮箱或手机号
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('') // 验证码登录与手机注册共用
  const [code, setCode] = useState('')
  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [formError, setFormError] = useState<MessageKey | null>(null)
  const [cooldown, setCooldown] = useState(0)

  // 登录 / 注册成功后把本设备游客车并入会员车；合并失败（如币种不同）保持原车不动。
  const mergeCartMutation = useMutation({
    mutationFn: (anonToken: string) => mergeCart(anonToken),
    onSuccess: (cart) => {
      if (cart.anonToken) setAnonToken(cart.anonToken)
      void queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })

  const afterAuth = (data: AuthResult, kind: 'login' | 'register') => {
    setMemberToken(data.accessToken)
    if (data.refreshToken) setMemberRefresh(data.refreshToken)
    queryClient.setQueryData(memberKeys.me(data.accessToken), data.member)
    void queryClient.invalidateQueries({ queryKey: ['member'] })
    toast(t(kind === 'register' ? 'account.registerSuccess' : 'account.loginSuccess'))
    const anonToken = getAnonToken()
    if (anonToken) mergeCartMutation.mutate(anonToken)
  }

  const passwordMutation = useMutation({
    mutationFn: (input: { account: string; password: string }) => loginMember(input),
    onSuccess: (data) => afterAuth(data, 'login'),
  })
  const codeLoginMutation = useMutation({
    mutationFn: (input: { phone: string; code: string }) => loginByPhoneCode(input),
    onSuccess: (data) => afterAuth(data, 'login'),
  })
  const emailRegisterMutation = useMutation({
    mutationFn: (input: { email: string; password: string; nickname?: string }) =>
      registerMember(input),
    onSuccess: (data) => afterAuth(data, 'register'),
  })
  const phoneRegisterMutation = useMutation({
    mutationFn: (input: { phone: string; code: string; password?: string; nickname?: string }) =>
      registerByPhone(input),
    onSuccess: (data) => afterAuth(data, 'register'),
  })
  const sendCodeMutation = useMutation({
    mutationFn: (phone: string) => sendPhoneLoginCode(phone),
    onSuccess: (seconds) => {
      setCooldown(Math.max(1, seconds))
      toast(t('account.codeSent'))
    },
  })

  // 第三方快捷登录回跳：消费地址栏 fragment 里的令牌（不进服务器日志），并合并购物袋。
  useEffect(() => {
    if (!consumeOAuthTokens()) return
    toast(t('account.loginSuccess'))
    void queryClient.invalidateQueries({ queryKey: ['member'] })
    const anonToken = getAnonToken()
    if (anonToken) mergeCartMutation.mutate(anonToken)
    // 仅挂载时消费一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const switchMode = (next: AuthMode) => {
    if (next === mode) return
    setMode(next)
    setFormError(null)
    passwordMutation.reset()
    codeLoginMutation.reset()
    emailRegisterMutation.reset()
    phoneRegisterMutation.reset()
  }

  const handleSendCode = () => {
    if (sendCodeMutation.isPending || cooldown > 0) return
    if (!PHONE_PATTERN.test(phone.trim().replace(/[\s-]/g, ''))) {
      setFormError('account.errorPhone')
      return
    }
    setFormError(null)
    sendCodeMutation.mutate(phone.trim())
  }

  const handleLoginPassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const id = account.trim()
    const isEmail = EMAIL_PATTERN.test(id)
    const isPhone = PHONE_PATTERN.test(id.replace(/[\s-]/g, ''))
    if (!isEmail && !isPhone) {
      setFormError('account.errorIdentifier')
      return
    }
    if (!password) {
      setFormError('account.errorPassword')
      return
    }
    setFormError(null)
    passwordMutation.mutate({ account: id, password })
  }

  const handleLoginCode = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!PHONE_PATTERN.test(phone.trim().replace(/[\s-]/g, ''))) {
      setFormError('account.errorPhone')
      return
    }
    if (!code.trim()) {
      setFormError('account.errorCode')
      return
    }
    setFormError(null)
    codeLoginMutation.mutate({ phone: phone.trim(), code: code.trim() })
  }

  const handleRegisterEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!EMAIL_PATTERN.test(email.trim())) {
      setFormError('account.errorEmail')
      return
    }
    if (!password) {
      setFormError('account.errorPassword')
      return
    }
    setFormError(null)
    emailRegisterMutation.mutate({
      email: email.trim(),
      password,
      nickname: nickname.trim() || undefined,
    })
  }

  const handleRegisterPhone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!PHONE_PATTERN.test(phone.trim().replace(/[\s-]/g, ''))) {
      setFormError('account.errorPhone')
      return
    }
    if (!code.trim()) {
      setFormError('account.errorCode')
      return
    }
    if (password && password.length < 8) {
      setFormError('account.errorPassword')
      return
    }
    setFormError(null)
    phoneRegisterMutation.mutate({
      phone: phone.trim(),
      code: code.trim(),
      password: password || undefined,
      nickname: nickname.trim() || undefined,
    })
  }

  const handleOAuth = async (provider: 'google' | 'wechat') => {
    try {
      const providers = await fetchOAuthProviders()
      if (!providers.includes(provider)) {
        toast(t('account.oauthNotConfigured'))
        return
      }
      window.location.href = oauthStartURL(provider, '/account')
    } catch {
      toast(t('account.oauthNotConfigured'))
    }
  }

  const busy =
    passwordMutation.isPending ||
    codeLoginMutation.isPending ||
    emailRegisterMutation.isPending ||
    phoneRegisterMutation.isPending

  const activeMutation = (() => {
    if (mode === 'login') return loginMethod === 'password' ? passwordMutation : codeLoginMutation
    return registerType === 'email' ? emailRegisterMutation : phoneRegisterMutation
  })()
  const mutationError = activeMutation.isError ? errorMessage(activeMutation.error) : ''
  const sendError = sendCodeMutation.isError ? errorMessage(sendCodeMutation.error) : ''

  const renderCodeField = (id: string) => (
    <>
      <label htmlFor={id} className="mt-4 block text-sm font-medium">
        {t('account.code')} <span className="text-destructive">*</span>
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            if (formError) setFormError(null)
          }}
          autoComplete="one-time-code"
          placeholder={t('account.codePlaceholder')}
          className={cn(inputBase, inputNormal, 'flex-1')}
        />
        <button
          type="button"
          onClick={handleSendCode}
          disabled={cooldown > 0 || sendCodeMutation.isPending}
          className="mt-1.5 inline-flex h-12 shrink-0 items-center justify-center rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sendCodeMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : cooldown > 0 ? (
            t('account.codeResendIn', { seconds: cooldown })
          ) : (
            t('account.sendCode')
          )}
        </button>
      </div>
      {sendError ? <p className="mt-1.5 text-xs text-destructive">{sendError}</p> : null}
    </>
  )

  const renderOAuthRow = () => (
    <>
      <div className="mt-6 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
        {t('account.oauthDivider')}
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => void handleOAuth('google')}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-primary"
        >
          <Chrome className="h-5 w-5" aria-hidden="true" />
          {t('account.oauthGoogle')}
        </button>
        <button
          type="button"
          onClick={() => void handleOAuth('wechat')}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm font-medium text-foreground transition hover:border-primary/50 hover:text-primary"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          {t('account.oauthWechat')}
        </button>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">{t('account.oauthHint')}</p>
    </>
  )

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div
        role="tablist"
        aria-label={t('account.title')}
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => switchMode('login')}
          disabled={busy}
          className={cn(
            'inline-flex h-11 items-center justify-center rounded-lg text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
            mode === 'login'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t('account.tabLogin')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          onClick={() => switchMode('register')}
          disabled={busy}
          className={cn(
            'inline-flex h-11 items-center justify-center rounded-lg text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
            mode === 'register'
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t('account.tabRegister')}
        </button>
      </div>

      {mode === 'login' ? (
        <div className="mt-4 flex gap-1 rounded-xl bg-muted/60 p-1" role="group" aria-label={t('account.methodLabel')}>
          <button
            type="button"
            aria-pressed={loginMethod === 'password'}
            onClick={() => setLoginMethod('password')}
            className={cn(
              'h-9 flex-1 rounded-lg text-xs font-medium transition',
              loginMethod === 'password'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('account.methodPassword')}
          </button>
          <button
            type="button"
            aria-pressed={loginMethod === 'code'}
            onClick={() => setLoginMethod('code')}
            className={cn(
              'h-9 flex-1 rounded-lg text-xs font-medium transition',
              loginMethod === 'code'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('account.methodCode')}
          </button>
        </div>
      ) : (
        <div className="mt-4 flex gap-1 rounded-xl bg-muted/60 p-1" role="group">
          <button
            type="button"
            aria-pressed={registerType === 'email'}
            onClick={() => setRegisterType('email')}
            className={cn(
              'h-9 flex-1 rounded-lg text-xs font-medium transition',
              registerType === 'email'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('account.registerEmail')}
          </button>
          <button
            type="button"
            aria-pressed={registerType === 'phone'}
            onClick={() => setRegisterType('phone')}
            className={cn(
              'h-9 flex-1 rounded-lg text-xs font-medium transition',
              registerType === 'phone'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t('account.registerPhone')}
          </button>
        </div>
      )}

      {mode === 'login' && loginMethod === 'password' ? (
        <form onSubmit={handleLoginPassword} noValidate className="mt-5">
          <label htmlFor="account-identifier" className="block text-sm font-medium">
            {t('account.identifier')} <span className="text-destructive">*</span>
          </label>
          <input
            id="account-identifier"
            type="text"
            value={account}
            onChange={(event) => {
              setAccount(event.target.value)
              if (formError) setFormError(null)
            }}
            autoComplete="username"
            placeholder={t('account.identifierPlaceholder')}
            className={cn(inputBase, inputNormal)}
          />

          <label htmlFor="account-password" className="mt-4 block text-sm font-medium">
            {t('account.password')} <span className="text-destructive">*</span>
          </label>
          <input
            id="account-password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (formError) setFormError(null)
            }}
            autoComplete="current-password"
            aria-invalid={formError === 'account.errorPassword'}
            className={cn(inputBase, inputNormal)}
          />

          <div className="mt-2 text-end">
            <Link to="/account/forgot" className="text-xs font-medium text-primary hover:underline">
              {t('account.forgotLink')}
            </Link>
          </div>
          <SubmitButton busy={busy} label={t('account.loginAction')} loadingLabel={t('account.loggingIn')} />
        </form>
      ) : null}

      {mode === 'login' && loginMethod === 'code' ? (
        <form onSubmit={handleLoginCode} noValidate className="mt-5">
          <label htmlFor="login-phone" className="block text-sm font-medium">
            {t('account.phone')} <span className="text-destructive">*</span>
          </label>
          <input
            id="login-phone"
            type="tel"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              if (formError) setFormError(null)
            }}
            autoComplete="tel"
            inputMode="tel"
            placeholder={t('account.phonePlaceholder')}
            className={cn(inputBase, inputNormal)}
          />
          {renderCodeField('login-code')}
          <SubmitButton busy={busy} label={t('account.loginAction')} loadingLabel={t('account.loggingIn')} />
        </form>
      ) : null}

      {mode === 'register' && registerType === 'email' ? (
        <form onSubmit={handleRegisterEmail} noValidate className="mt-5">
          <label htmlFor="register-email" className="block text-sm font-medium">
            {t('account.email')} <span className="text-destructive">*</span>
          </label>
          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (formError) setFormError(null)
            }}
            autoComplete="email"
            inputMode="email"
            placeholder="name@example.com"
            className={cn(inputBase, inputNormal)}
          />

          <label htmlFor="register-email-password" className="mt-4 block text-sm font-medium">
            {t('account.password')} <span className="text-destructive">*</span>
          </label>
          <input
            id="register-email-password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (formError) setFormError(null)
            }}
            autoComplete="new-password"
            className={cn(inputBase, inputNormal)}
          />

          <label htmlFor="register-email-nickname" className="mt-4 block text-sm font-medium">
            {t('account.nickname')}
          </label>
          <input
            id="register-email-nickname"
            type="text"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            autoComplete="nickname"
            className={cn(inputBase, inputNormal)}
          />
          <p className="mt-1.5 text-xs text-muted-foreground">{t('account.nicknameHint')}</p>
          <SubmitButton busy={busy} label={t('account.registerAction')} loadingLabel={t('account.registering')} />
        </form>
      ) : null}

      {mode === 'register' && registerType === 'phone' ? (
        <form onSubmit={handleRegisterPhone} noValidate className="mt-5">
          <label htmlFor="register-phone" className="block text-sm font-medium">
            {t('account.phone')} <span className="text-destructive">*</span>
          </label>
          <input
            id="register-phone"
            type="tel"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              if (formError) setFormError(null)
            }}
            autoComplete="tel"
            inputMode="tel"
            placeholder={t('account.phonePlaceholder')}
            className={cn(inputBase, inputNormal)}
          />
          {renderCodeField('register-code')}

          <label htmlFor="register-phone-password" className="mt-4 block text-sm font-medium">
            {t('account.passwordOptional')}
          </label>
          <input
            id="register-phone-password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (formError) setFormError(null)
            }}
            autoComplete="new-password"
            className={cn(inputBase, inputNormal)}
          />

          <label htmlFor="register-phone-nickname" className="mt-4 block text-sm font-medium">
            {t('account.nickname')}
          </label>
          <input
            id="register-phone-nickname"
            type="text"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            autoComplete="nickname"
            className={cn(inputBase, inputNormal)}
          />
          <SubmitButton busy={busy} label={t('account.registerAction')} loadingLabel={t('account.registering')} />
        </form>
      ) : null}

      {formError ? (
        <p
          className="mt-4 flex items-start gap-1.5 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {t(formError)}
        </p>
      ) : null}

      {mutationError ? (
        <p className="mt-4 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {mutationError}
        </p>
      ) : null}

      {renderOAuthRow()}
    </section>
  )
}

function SubmitButton({ busy, label, loadingLabel }: { busy: boolean; label: string; loadingLabel: string }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {busy ? loadingLabel : label}
    </button>
  )
}

interface MemberPanelProps {
  member?: Member
  loading: boolean
  loadError?: string | null
}

function MemberPanel({ member, loading, loadError }: MemberPanelProps) {
  const { t, locale } = useI18n()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const countriesQuery = useCountriesQuery()
  const addressesQuery = useAddressesQuery()
  const addresses = addressesQuery.data ?? []

  const [editing, setEditing] = useState<Address | 'new' | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)

  const invalidateMember = () => {
    void queryClient.invalidateQueries({ queryKey: ['member'] })
  }

  /**
   * 本地会话立即失效，后端注销在后台完成：
   * 后端未就绪或超时也不会把用户困在“正在退出”。
   */
  const handleLogout = () => {
    void logoutMember().catch(() => {
      // 后端不可用时同样完成本地退出
    })
    clearMemberToken()
    queryClient.removeQueries({ queryKey: ['member'] })
    toast(t('account.logoutSuccess'))
  }

  const saveMutation = useMutation({
    mutationFn: (input: AddressInput) =>
      editing && editing !== 'new' ? updateAddress(editing.id, input) : createAddress(input),
    onSuccess: () => {
      setEditing(null)
      toast(t('account.addressSaved'))
      invalidateMember()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteAddress(id),
    onSuccess: () => {
      setConfirmingId(null)
      toast(t('account.addressDeleted'))
      invalidateMember()
    },
  })

  const displayName = memberDisplayName(member)
  const initial = memberInitial(member)
  const deleting = deleteMutation.isPending

  return (
    <>
      <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
        <h2 className="text-base font-semibold">{t('account.profileTitle')}</h2>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-lg font-semibold text-primary">
              {initial ? (
                <bdi>{initial}</bdi>
              ) : (
                <User className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              {loading && !member ? (
                <div className="space-y-2">
                  <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-44 animate-pulse rounded bg-muted" />
                </div>
              ) : (
                <>
                  <p className="truncate text-base font-semibold">
                    {displayName || t('account.notSet')}
                  </p>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    <bdi>{member?.email || '—'}</bdi>
                  </p>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:border-destructive/50 hover:text-destructive"
          >
            <LogOut className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
            {t('account.logout')}
          </button>
        </div>

        <dl className="mt-4 grid gap-3 border-t border-border pt-4 text-sm sm:grid-cols-2">
          {loading && !member ? (
            <>
              <div className="space-y-2">
                <div className="h-3 w-12 animate-pulse rounded bg-muted" />
                <div className="h-4 w-40 animate-pulse rounded bg-muted" />
              </div>
              <div className="space-y-2">
                <div className="h-3 w-12 animate-pulse rounded bg-muted" />
                <div className="h-4 w-28 animate-pulse rounded bg-muted" />
              </div>
            </>
          ) : (
            <>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{t('account.emailLabel')}</dt>
                <dd className="mt-0.5 break-all font-medium">
                  <bdi>{member?.email || t('account.notSet')}</bdi>
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted-foreground">{t('account.nicknameLabel')}</dt>
                <dd className="mt-0.5 font-medium">
                  {member?.nickname || t('account.notSet')}
                </dd>
              </div>
            </>
          )}
        </dl>

        {loadError ? (
          <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive" role="alert">
            {loadError}
          </p>
        ) : null}
      </section>

      <EmailVerifyBanner verified={Boolean(member?.emailVerified)} />

      {/* 首页「我的京东」快捷入口用锚点直达对应卡片。 */}
      <div id="favorites" className="scroll-mt-32">
        <FavoritesCard />
      </div>
      <div id="orders" className="scroll-mt-32">
        <OrdersCard email={member?.email} />
      </div>

      {/* 等级、积分与卡包是同一组会员资产信息，紧邻展示。 */}
      <div id="tier" className="scroll-mt-32">
        <TierCard />
      </div>
      <div id="points" className="scroll-mt-32">
        <PointsCard />
      </div>
      <div id="wallet" className="scroll-mt-32">
        <WalletCard />
      </div>
      <div id="privacy" className="scroll-mt-32">
        <PrivacyCard />
      </div>

      <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
              {t('account.addressesTitle')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('account.addressesSubtitle')}</p>
          </div>
          {editing === null ? (
            <button
              type="button"
              onClick={() => {
                saveMutation.reset()
                setEditing('new')
              }}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t('account.addAddress')}
            </button>
          ) : null}
        </div>

        {countriesQuery.usingFallback ? (
          <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
            {t('account.countriesFallback')}
          </p>
        ) : null}

        {editing === null ? null : (
          <div>
            <h3 className="mt-4 text-sm font-semibold">
              {editing === 'new' ? t('account.formTitleNew') : t('account.formTitleEdit')}
            </h3>
            <AddressForm
              key={editing === 'new' ? 'new' : editing.id}
              initial={editing === 'new' ? null : editing}
              countries={countriesQuery.countries}
              saving={saveMutation.isPending}
              error={saveMutation.isError ? errorMessage(saveMutation.error) : null}
              onSubmit={(input) => saveMutation.mutate(input)}
              onCancel={() => {
                saveMutation.reset()
                setEditing(null)
              }}
            />
          </div>
        )}

        {addressesQuery.isLoading ? (
          <div className="mt-4 space-y-3">
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
          </div>
        ) : addressesQuery.isError ? (
          <div className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
            <p className="text-sm font-medium text-destructive">{t('account.addressesError')}</p>
            <p className="mt-1 break-words text-xs text-muted-foreground">
              {errorMessage(addressesQuery.error)}
            </p>
            <button
              type="button"
              onClick={() => void addressesQuery.refetch()}
              className="mt-3 inline-flex h-11 items-center rounded-xl bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
            >
              {t('common.retry')}
            </button>
          </div>
        ) : addresses.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-border px-5 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold">{t('account.addressesEmpty')}</p>
            <p className="mt-1 text-xs text-muted-foreground">{t('account.addressesEmptyBody')}</p>
            {editing === null ? (
              <button
                type="button"
                onClick={() => {
                  saveMutation.reset()
                  setEditing('new')
                }}
                className="mt-4 inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t('account.addAddress')}
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {addresses.map((address) => {
              const pendingDelete = deleting && deleteMutation.variables === address.id
              return (
                <li
                  key={address.id}
                  className={cn(
                    'rounded-2xl border p-4',
                    editing !== null && editing !== 'new' && editing.id === address.id
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-border',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold">
                          <bdi>{countryName(address.country, locale)}</bdi>
                        </p>
                        {address.isDefault ? (
                          <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                            {t('account.defaultBadge')}
                          </span>
                        ) : null}
                      </div>
                      {address.nativeName.trim() ? (
                        <p className="mt-1 text-sm font-medium">{address.nativeName}</p>
                      ) : null}
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {addressHeadline(address) || '—'}
                      </p>
                      {addressRegion(address) ? (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {addressRegion(address)}
                        </p>
                      ) : null}
                      <p className="mt-1 text-xs text-muted-foreground">
                        <bdi>{address.phone || '—'}</bdi>
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          saveMutation.reset()
                          setConfirmingId(null)
                          setEditing(address)
                        }}
                        aria-label={t('account.editAddress')}
                        title={t('account.editAddress')}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(address.id)}
                        disabled={pendingDelete}
                        aria-label={t('account.deleteAddress')}
                        title={t('account.deleteAddress')}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {confirmingId === address.id ? (
                    <div className="mt-3 rounded-xl bg-destructive/10 p-3">
                      <p className="text-sm text-destructive">{t('account.deleteConfirm')}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(address.id)}
                          disabled={pendingDelete}
                          className="inline-flex h-11 items-center gap-2 rounded-xl bg-destructive px-4 text-sm font-semibold text-destructive-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {pendingDelete ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : null}
                          {pendingDelete
                            ? t('account.deleting')
                            : t('account.deleteConfirmAction')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          disabled={pendingDelete}
                          className="inline-flex h-11 items-center rounded-xl border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {t('account.deleteCancel')}
                        </button>
                      </div>
                      {deleteMutation.isError ? (
                        <p className="mt-2 text-xs text-destructive" role="alert">
                          {errorMessage(deleteMutation.error)}
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </>
  )
}

export function AccountPage() {
  usePageTitle('account.pageTitle')
  const { t } = useI18n()
  const token = useMemberToken()
  const memberQuery = useMemberQuery()

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 pb-24 pt-8 md:px-8 md:pt-12">
      <div>
        <p className="editorial-label">{t('account.eyebrow')}</p>
        <h1 className="font-display mt-3 text-4xl tracking-[-0.04em] md:text-6xl">
          {t('account.title')}
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
          {token ? t('account.subtitleMember') : t('account.subtitleGuest')}
        </p>
      </div>

      {token ? (
        <MemberPanel
          member={memberQuery.data}
          loading={memberQuery.isLoading}
          loadError={memberQuery.isError ? errorMessage(memberQuery.error) : null}
        />
      ) : (
        <AuthPanel />
      )}
    </div>
  )
}

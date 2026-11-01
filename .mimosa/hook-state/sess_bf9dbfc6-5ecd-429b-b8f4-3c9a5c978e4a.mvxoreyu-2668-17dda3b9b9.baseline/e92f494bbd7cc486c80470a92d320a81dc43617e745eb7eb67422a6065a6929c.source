// 模拟收银台：金额大字 + 支付方式单选（几何图形占位）+ 6 位虚拟数字键盘 → 验证 → 成功对勾 + 假交易单号
import { useEffect, useState } from 'react'
import { Check, Delete, Loader2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { fmt } from './data'
import { useMall } from './store'

type PayMethod = 'balance' | 'wechat' | 'alipay'

/** 几何图形占位图标（非真实品牌 logo） */
function MethodIcon({ method }: { method: PayMethod }) {
  if (method === 'balance') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <circle cx="12" cy="12" r="10" fill="#f59e0b" />
        <text x="12" y="16.5" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
          ¥
        </text>
      </svg>
    )
  }
  if (method === 'wechat') {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
        <rect x="2" y="2" width="20" height="20" rx="6" fill="#22c55e" />
        <ellipse cx="10" cy="10.5" rx="6" ry="5" fill="#fff" />
        <ellipse cx="16" cy="14.5" rx="4.5" ry="3.8" fill="#fff" fillOpacity="0.85" />
        <circle cx="8" cy="10" r="1" fill="#22c55e" />
        <circle cx="12.5" cy="10" r="1" fill="#22c55e" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="6" fill="#3b82f6" />
      <path d="M6 8h9a3 3 0 0 1 0 6h-3l3.5 4" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 8v8M6 11h6" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/** 收银台浮层：支付成功才生成订单；取消/关闭回结算浮层 */
export function CashierSheet() {
  const { t } = useTranslation()
  const pendingPay = useMall((s) => s.pendingPay)
  const closeCashier = useMall((s) => s.closeCashier)
  const closeSettle = useMall((s) => s.closeSettle)
  const openView = useMall((s) => s.openView)
  const [method, setMethod] = useState<PayMethod>('balance')
  const [pwd, setPwd] = useState('')
  const [phase, setPhase] = useState<'input' | 'verifying' | 'done'>('input')
  const [txnNo, setTxnNo] = useState('')

  const amount = pendingPay?.total ?? 0

  // 验证动画 → 成功面板
  useEffect(() => {
    if (phase !== 'verifying') return
    const tm = window.setTimeout(() => {
      // 支付成功：此刻才真正生成订单（复用 placeOrder，含清购物车/核销逻辑）
      const p = useMall.getState().pendingPay
      if (p) {
        useMall.getState().placeOrder(p.items, p.couponAmount, p.fromCart)
      }
      setTxnNo(`TX${Date.now()}`)
      setPhase('done')
    }, 1000)
    return () => window.clearTimeout(tm)
  }, [phase])

  // 成功面板短暂停留后跳我的订单
  useEffect(() => {
    if (phase !== 'done') return
    const tm = window.setTimeout(() => {
      closeCashier()
      closeSettle()
      openView('orders')
    }, 1600)
    return () => window.clearTimeout(tm)
  }, [phase, closeCashier, closeSettle, openView])

  const press = (d: string) => {
    if (phase !== 'input' || pwd.length >= 6) return
    const next = pwd + d
    setPwd(next)
    if (next.length === 6) {
      window.setTimeout(() => setPhase('verifying'), 250)
    }
  }

  const backspace = () => {
    if (phase !== 'input') return
    setPwd((p) => p.slice(0, -1))
  }

  const cancel = () => {
    // 取消支付：订单不生成，回结算浮层
    setPwd('')
    setPhase('input')
    closeCashier()
  }

  const methods: { key: PayMethod; label: string; sub: string }[] = [
    { key: 'balance', label: t('mallMp.pay.mBalance'), sub: t('mallMp.pay.mBalanceSub') },
    { key: 'wechat', label: t('mallMp.pay.mWechat'), sub: t('mallMp.pay.mWechatSub') },
    { key: 'alipay', label: t('mallMp.pay.mAlipay'), sub: t('mallMp.pay.mAlipaySub') },
  ]

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del']

  return (
    <div className="absolute inset-0 z-50">
      <button
        type="button"
        aria-label={t('mallMp.common.close')}
        onClick={cancel}
        className="mpm-fade-in absolute inset-0 bg-black/60"
      />
      <div className="mpm-sheet-up absolute inset-x-0 bottom-0 overflow-hidden rounded-t-2xl bg-background shadow-2xl">
        {phase === 'done' ? (
          // 支付成功面板：对勾展开 + 假交易单号
          <div className="flex flex-col items-center gap-3 p-8">
            <span className="mpm-check grid h-16 w-16 place-items-center rounded-full bg-[var(--mpm-red)] text-white shadow-lg">
              <Check className="h-8 w-8" strokeWidth={3} />
            </span>
            <p className="text-base font-bold text-foreground">{t('mallMp.pay.success')}</p>
            <p className="text-sm font-semibold tabular-nums text-[var(--mpm-red)]">
              ¥{fmt(amount)}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('mallMp.pay.txn')}: {txnNo}
            </p>
            <p className="text-[10px] text-muted-foreground">{t('mallMp.pay.goingOrders')}</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {/* 头部 */}
            <div className="flex items-center justify-between border-b p-3">
              <p className="text-sm font-bold">{t('mallMp.pay.title')}</p>
              <button
                type="button"
                aria-label={t('mallMp.pay.cancel')}
                onClick={cancel}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-transform active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4">
              {/* 金额大字 */}
              <div className="text-center">
                <p className="text-xs text-muted-foreground">{t('mallMp.pay.amountLabel')}</p>
                <p className="mt-1 text-3xl font-bold tabular-nums text-foreground">
                  <span className="text-lg">¥</span>
                  {fmt(amount)}
                </p>
              </div>

              {/* 支付方式单选 */}
              <p className="mb-1.5 mt-4 text-xs font-medium text-muted-foreground">
                {t('mallMp.pay.methodLabel')}
              </p>
              <div className="space-y-1.5">
                {methods.map((m) => {
                  const active = m.key === method
                  return (
                    <button
                      key={m.key}
                      type="button"
                      disabled={phase !== 'input'}
                      onClick={() => setMethod(m.key)}
                      className={`flex min-h-[52px] w-full items-center gap-2.5 rounded-xl border-2 px-3 text-start transition-colors ${
                        active ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)]/5' : 'border-border'
                      }`}
                    >
                      <MethodIcon method={m.key} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold text-foreground">{m.label}</span>
                        <span className="block text-[10px] text-muted-foreground">{m.sub}</span>
                      </span>
                      <span
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${
                          active ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)] text-white' : 'border-muted-foreground/40'
                        }`}
                      >
                        {active && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* 密码格 + 虚拟键盘 */}
              <p className="mb-1.5 mt-4 text-xs font-medium text-muted-foreground">
                {phase === 'verifying' ? t('mallMp.pay.verifying') : t('mallMp.pay.pwdLabel')}
              </p>

              {phase === 'verifying' ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                  <Loader2 className="mpm-spin h-4 w-4 text-[var(--mpm-red)]" />
                  {t('mallMp.pay.verifying')}
                </div>
              ) : (
                <>
                  <div className="mpm-pay-verify mx-auto flex w-fit items-center overflow-hidden rounded-lg border">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <span
                        key={i}
                        className={`grid h-10 w-10 place-items-center border-e border-border last:border-e-0 ${
                          i < pwd.length ? 'bg-accent' : ''
                        }`}
                      >
                        {i < pwd.length && (
                          <span className="mpm-dot-pop h-2.5 w-2.5 rounded-full bg-foreground" />
                        )}
                      </span>
                    ))}
                  </div>
                  <p className="mt-1.5 text-center text-[10px] text-muted-foreground">
                    {t('mallMp.pay.pwdHint')}
                  </p>

                  {/* 数字键盘 */}
                  <div className="mt-3 grid grid-cols-3 gap-1.5" aria-label={t('mallMp.pay.pwdLabel')}>
                    {keys.map((k, i) =>
                      k === '' ? (
                        <span key={i} />
                      ) : (
                        <button
                          key={i}
                          type="button"
                          onClick={() => (k === 'del' ? backspace() : press(k))}
                          aria-label={k === 'del' ? t('mallMp.pay.backspace') : k}
                          className="mpm-key flex h-11 items-center justify-center rounded-lg bg-card text-base font-semibold text-foreground shadow-sm"
                        >
                          {k === 'del' ? <Delete className="h-4 w-4 text-muted-foreground" /> : k}
                        </button>
                      ),
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

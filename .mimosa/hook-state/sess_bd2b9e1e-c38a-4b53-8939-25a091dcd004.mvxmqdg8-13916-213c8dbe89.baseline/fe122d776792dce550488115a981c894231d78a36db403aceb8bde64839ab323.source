/**
 * PlusModal：PLUS 会员浮层（复用 Modal 弹层骨架）。
 * 黑金渐变头部（PLUS 大字标 + 当前状态）、6 张渐变边框权益卡、
 * 月卡/季卡/年卡价格方案（选中态高亮）、「立即开通/已开通」按钮。
 * 开通动作：loading 转圈 800ms → 对勾弹出成功动画 + toast，isPlus 置 true（store 持久化）。
 */
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BadgePercent, Coins, Gift, Headset, Ticket, Truck, type LucideIcon } from 'lucide-react'
import { useStore } from '../store'
import { Modal } from './Modal'

interface Benefit {
  icon: LucideIcon
  titleKey: string
  descKey: string
}

const BENEFITS: Benefit[] = [
  { icon: Truck, titleKey: 'mallPc.plus.bFreeShip', descKey: 'mallPc.plus.dFreeShip' },
  { icon: Ticket, titleKey: 'mallPc.plus.bCoupon', descKey: 'mallPc.plus.dCoupon' },
  { icon: BadgePercent, titleKey: 'mallPc.plus.bPrice', descKey: 'mallPc.plus.dPrice' },
  { icon: Coins, titleKey: 'mallPc.plus.bPoints', descKey: 'mallPc.plus.dPoints' },
  { icon: Headset, titleKey: 'mallPc.plus.bService', descKey: 'mallPc.plus.dService' },
  { icon: Gift, titleKey: 'mallPc.plus.bGift', descKey: 'mallPc.plus.dGift' },
]

interface Plan {
  key: string
  labelKey: string
  price: number
  perKey: string
}

const PLANS: Plan[] = [
  { key: 'monthly', labelKey: 'mallPc.plus.planMonthly', price: 19, perKey: 'mallPc.plus.perMonthly' },
  { key: 'quarterly', labelKey: 'mallPc.plus.planQuarterly', price: 49, perKey: 'mallPc.plus.perQuarterly' },
  { key: 'yearly', labelKey: 'mallPc.plus.planYearly', price: 149, perKey: 'mallPc.plus.perYearly' },
]

type Phase = 'idle' | 'loading' | 'success'

export function PlusModal() {
  const { t } = useTranslation()
  const store = useStore()
  const [plan, setPlan] = useState('yearly')
  const [phase, setPhase] = useState<Phase>('idle')
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    if (!store.plusOpen) {
      setPhase('idle')
      timers.current.forEach(clearTimeout)
      timers.current = []
    }
  }, [store.plusOpen])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  const activate = () => {
    if (store.isPlus || phase !== 'idle') return
    setPhase('loading')
    timers.current.push(
      setTimeout(() => {
        setPhase('success')
        store.activatePlus()
        store.showToast('mallPc.plus.successToast')
        timers.current.push(setTimeout(() => setPhase('idle'), 1800))
      }, 800),
    )
  }

  return (
    <Modal open={store.plusOpen} onClose={store.closePlus} title={t('mallPc.plus.title')} width="max-w-md">
      {/* 黑金渐变头部 */}
      <div
        className="relative -mx-5 -mt-4 mb-4 overflow-hidden px-5 pb-5 pt-6 text-center"
        style={{ background: 'linear-gradient(150deg, #17130c 0%, #2c2110 45%, #4a3714 80%, #6b4f1c 100%)' }}
      >
        <svg viewBox="0 0 400 120" className="pointer-events-none absolute inset-0 h-full w-full opacity-25" aria-hidden="true">
          <circle cx="46" cy="18" r="52" fill="none" stroke="var(--mpc-gold)" strokeWidth="1" />
          <circle cx="360" cy="104" r="66" fill="none" stroke="var(--mpc-gold)" strokeWidth="1" />
          <circle cx="330" cy="10" r="20" fill="rgba(255,184,0,0.35)" />
        </svg>
        <p className="relative text-4xl font-black tracking-[0.22em] text-[var(--mpc-gold)] drop-shadow" style={{ fontFamily: 'ui-sans-serif, system-ui' }}>
          PLUS
        </p>
        <p className="relative mt-1.5 text-sm text-[#e8d9ae]">{t('mallPc.plus.heroSub')}</p>
        <span
          className="relative mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--mpc-gold)]/50 px-3 py-1 text-xs text-[#ffe9b8]"
          data-state={store.isPlus ? 'active' : 'none'}
        >
          <span className={`size-1.5 rounded-full ${store.isPlus ? 'bg-[var(--mpc-gold)]' : 'bg-[#8a6d1f]'}`} aria-hidden="true" />
          {store.isPlus ? t('mallPc.plus.stateActive') : t('mallPc.plus.stateNone')}
        </span>
      </div>

      {/* 6 张权益卡（渐变描边） */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {BENEFITS.map(({ icon: Icon, titleKey, descKey }) => (
          <div key={titleKey} className="rounded-lg p-px" style={{ background: 'linear-gradient(140deg, rgba(255,184,0,0.75), rgba(255,184,0,0.12) 55%, rgba(255,255,255,0.08))' }}>
            <div className="flex h-full flex-col gap-1 rounded-[inherit] bg-background p-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-[var(--mpc-gold)]/15 text-[var(--mpc-gold)]">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold">{t(titleKey)}</p>
              <p className="text-[11px] leading-snug text-muted-foreground">{t(descKey)}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 价格方案 */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {PLANS.map((p) => {
          const active = plan === p.key
          return (
            <button
              key={p.key}
              type="button"
              onClick={() => setPlan(p.key)}
              aria-pressed={active}
              className={`mpc-plus-plan flex min-h-24 flex-col items-center justify-center gap-0.5 rounded-lg border-2 px-2 py-3 transition ${
                active
                  ? 'border-[var(--mpc-gold)] bg-[var(--mpc-gold)]/10 shadow-sm'
                  : 'border-border hover:border-[var(--mpc-gold)]/60'
              }`}
            >
              <span className={`text-sm font-semibold ${active ? 'text-[var(--mpc-gold)]' : ''}`}>{t(p.labelKey)}</span>
              <span className="text-xl font-bold">
                <span className="text-xs">¥</span>
                {p.price}
              </span>
              <span className="text-[10px] text-muted-foreground">{t(p.perKey)}</span>
              <span
                className={`mt-0.5 rounded-full px-1.5 py-px text-[9px] font-bold ${
                  p.key === 'yearly' ? 'bg-[var(--mpc-red)] text-white' : 'text-transparent'
                }`}
              >
                {t('mallPc.plus.bestValue')}
              </span>
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">{t('mallPc.plus.autoRenew')}</p>

      {/* 开通按钮 */}
      <button
        type="button"
        onClick={activate}
        disabled={store.isPlus || phase === 'loading'}
        className={`mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-bold text-[#3a2c11] transition ${
          store.isPlus
            ? 'cursor-default bg-[var(--mpc-gold)]/60'
            : 'bg-gradient-to-r from-[var(--mpc-gold)] to-[#ffdf7e] hover:brightness-105 active:scale-[0.99]'
        }`}
      >
        {phase === 'loading' && (
          <span className="size-4 animate-spin rounded-full border-2 border-[#3a2c11]/30 border-t-[#3a2c11]" aria-hidden="true" />
        )}
        {phase === 'loading' ? t('mallPc.plus.opening') : store.isPlus ? t('mallPc.plus.opened') : t('mallPc.plus.open')}
      </button>

      {/* 成功动画：对勾弹出 */}
      {phase === 'success' && (
        <div className="pointer-events-none fixed inset-0 z-[75] flex items-center justify-center">
          <span className="mpc-plus-success flex size-20 items-center justify-center rounded-full bg-[var(--mpc-gold)] shadow-2xl">
            <svg viewBox="0 0 24 24" className="size-10 text-[#3a2c11]" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      )}
    </Modal>
  )
}

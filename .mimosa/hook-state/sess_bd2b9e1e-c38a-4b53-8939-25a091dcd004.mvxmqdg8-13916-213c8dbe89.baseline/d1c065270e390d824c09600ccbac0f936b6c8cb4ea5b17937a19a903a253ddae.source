// PLUS 会员体系：开通浮层（权益列表 + 价格方案 + 模拟开通动画）
import { useEffect, useState } from 'react'
import { Check, Crown, Gift, Headset, Percent, Ticket, X, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useMall } from './store'

type PlanKey = 'm' | 'q' | 'y'

const PLANS: { key: PlanKey; price: number; tagKey: string | null }[] = [
  { key: 'm', price: 19, tagKey: 'planMTip' },
  { key: 'q', price: 45, tagKey: 'planQTip' },
  { key: 'y', price: 158, tagKey: 'planYTip' },
]

const BENEFITS: { icon: LucideIcon; nameKey: string; descKey: string; bg: string }[] = [
  { icon: Percent, nameKey: 'ship', descKey: 'shipD', bg: 'bg-rose-500/10 text-rose-500' },
  { icon: Ticket, nameKey: 'coupons', descKey: 'couponsD', bg: 'bg-amber-500/10 text-amber-500' },
  { icon: Crown, nameKey: 'price', descKey: 'priceD', bg: 'bg-yellow-600/10 text-yellow-600' },
  { icon: Zap, nameKey: 'points', descKey: 'pointsD', bg: 'bg-sky-500/10 text-sky-500' },
  { icon: Headset, nameKey: 'service', descKey: 'serviceD', bg: 'bg-violet-500/10 text-violet-500' },
  { icon: Gift, nameKey: 'gift', descKey: 'giftD', bg: 'bg-emerald-500/10 text-emerald-500' },
]

/** PLUS 会员中心浮层：权益 + 套餐 + 模拟开通 */
export function PlusSheet() {
  const { t } = useTranslation()
  const isPlus = useMall((s) => s.isPlus)
  const closePlus = useMall((s) => s.closePlus)
  const activatePlus = useMall((s) => s.activatePlus)
  const [plan, setPlan] = useState<PlanKey>('y')
  const [phase, setPhase] = useState<'idle' | 'loading' | 'done'>('idle')

  // 开通成功短暂展示对勾后关闭
  useEffect(() => {
    if (phase !== 'done') return
    const tm = window.setTimeout(() => {
      activatePlus()
      toast.success(t('mallMp.plus.done'), { description: t('mallMp.plus.doneSub') })
    }, 900)
    return () => window.clearTimeout(tm)
  }, [phase, activatePlus, t])

  const open = () => {
    if (phase !== 'idle') return
    setPhase('loading')
    window.setTimeout(() => setPhase('done'), 800)
  }

  const cur = PLANS.find((p) => p.key === plan) ?? PLANS[2]

  return (
    <div className="absolute inset-0 z-40">
      <button
        type="button"
        aria-label={t('mallMp.common.close')}
        onClick={closePlus}
        className="mpm-fade-in absolute inset-0 bg-black/60"
      />
      <div className="mpm-sheet-up absolute inset-x-0 bottom-0 max-h-[88%] overflow-hidden rounded-t-2xl bg-background shadow-2xl">
        <div className="flex max-h-[82vh] flex-col">
          {/* 顶部黑金头图 */}
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-zinc-900 via-stone-900 to-amber-950 px-5 pb-5 pt-4 text-white">
            <span className="absolute -end-6 -top-6 h-24 w-24 rounded-full bg-[var(--mpm-gold)]/20 blur-xl" />
            <div className="relative flex items-start justify-between">
              <div>
                <p className="flex items-center gap-1.5 text-lg font-bold tracking-wide">
                  <Crown className="h-5 w-5 text-[var(--mpm-gold)]" />
                  {t('mallMp.plus.sheetTitle')}
                </p>
                <p className="mt-1 text-[11px] text-white/70">
                  {isPlus ? t('mallMp.plus.activeHint') : t('mallMp.plus.sheetSub')}
                </p>
              </div>
              <button
                type="button"
                aria-label={t('mallMp.common.close')}
                onClick={closePlus}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition-transform active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mpm-no-scrollbar flex-1 overflow-y-auto overscroll-contain p-4">
            {/* 权益列表 */}
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              {t('mallMp.plus.benefitsTitle')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {BENEFITS.map((b, i) => (
                <div
                  key={b.nameKey}
                  className="mpm-benefit-in flex items-start gap-2 rounded-xl bg-card p-2.5 shadow-sm"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${b.bg}`}>
                    <b.icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-foreground">
                      {t(`mallMp.plus.benefit.${b.nameKey}`)}
                    </span>
                    <span className="mt-0.5 block text-[10px] leading-4 text-muted-foreground">
                      {t(`mallMp.plus.benefit.${b.descKey}`)}
                    </span>
                  </span>
                </div>
              ))}
            </div>

            {/* 价格方案 */}
            <p className="mb-2 mt-4 text-xs font-semibold text-muted-foreground">
              {t('mallMp.plus.planTitle')}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PLANS.map((p) => {
                const active = p.key === plan
                return (
                  <button
                    key={p.key}
                    type="button"
                    disabled={phase !== 'idle'}
                    onClick={() => setPlan(p.key)}
                    className={`mpm-press-sm relative flex min-h-[76px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-2 transition-colors ${
                      active
                        ? 'border-[var(--mpm-gold)] bg-[var(--mpm-gold)]/10'
                        : 'border-border'
                    }`}
                  >
                    {p.tagKey && (
                      <span className="absolute -top-2 rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] px-2 py-px text-[9px] font-bold text-white">
                        {t(`mallMp.plus.${p.tagKey}`)}
                      </span>
                    )}
                    <span className={`text-xs font-semibold ${active ? 'text-[var(--mpm-gold)]' : 'text-foreground'}`}>
                      {t(`mallMp.plus.plan.${p.key}`)}
                    </span>
                    <span className="text-lg font-bold tabular-nums text-foreground">
                      ¥{p.price}
                    </span>
                    {active && (
                      <span className="absolute end-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full bg-[var(--mpm-gold)] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <p className="mt-3 text-center text-[10px] leading-4 text-muted-foreground">
              {t('mallMp.plus.notice')}
            </p>
          </div>

          {/* 开通按钮：loading 800ms → 对勾弹出 */}
          <div className="shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={phase === 'idle' ? open : undefined}
              disabled={phase === 'loading'}
              className={`mpm-press relative h-12 w-full overflow-hidden rounded-full text-sm font-bold text-zinc-950 shadow-lg ${
                phase === 'loading' ? 'bg-gradient-to-r from-[var(--mpm-gold)]/80 to-amber-400/80' : 'bg-gradient-to-r from-[var(--mpm-gold)] to-amber-400'
              }`}
            >
              {phase === 'idle' && (
                <span className="mpm-plus-shine absolute inset-y-0 w-1/4 bg-white/40" />
              )}
              <span className="relative flex h-full items-center justify-center gap-1.5">
                {phase === 'idle' && (
                  <>
                    <Crown className="h-4 w-4" />
                    {t('mallMp.plus.pay', { n: cur.price })}
                  </>
                )}
                {phase === 'loading' && t('mallMp.plus.paying')}
                {phase === 'done' && (
                  <span className="mpm-check grid h-7 w-7 place-items-center rounded-full bg-zinc-950 text-[var(--mpm-gold)]">
                    <Check className="h-4 w-4" strokeWidth={3} />
                  </span>
                )}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

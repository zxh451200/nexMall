import { Ticket } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { COUPONS, pick } from './data'
import { ViewHeader } from './orders'
import { useMall, useZh } from './store'

export function CouponsView() {
  const { t } = useTranslation()
  const zh = useZh()
  const claimed = useMall((s) => s.claimedCoupons)
  const claimCoupon = useMall((s) => s.claimCoupon)

  const claimable = COUPONS.filter((c) => !claimed.includes(c.id))
  const mine = COUPONS.filter((c) => claimed.includes(c.id))

  return (
    <>
      <ViewHeader title={t('mallMp.coupons.title')} />
      <div className="mpm-no-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain p-3">
        {/* 可领取 */}
        <div>
          <p className="mb-2 text-sm font-semibold">{t('mallMp.coupons.claimable')}</p>
          {claimable.length === 0 ? (
            <p className="rounded-xl bg-card p-4 text-center text-xs text-muted-foreground shadow-sm">
              {t('mallMp.coupons.allClaimed')}
            </p>
          ) : (
            <div className="space-y-2">
              {claimable.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] p-3 text-white shadow-md"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/20">
                    <Ticket className="h-6 w-6" />
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-bold">¥{c.amount}</p>
                    <p className="text-[10px] opacity-90">
                      {c.min > 0 ? t('mallMp.coupons.threshold', { n: c.min }) : t('mallMp.coupons.noThreshold')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (claimCoupon(c.id)) toast.success(t('mallMp.coupons.claimedToast', { title: pick(c.title, zh) }))
                    }}
                    className="mpm-press h-9 rounded-full bg-white px-4 text-xs font-bold text-[var(--mpm-red)] shadow"
                  >
                    {t('mallMp.coupons.claim')}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 我的卡包 */}
        <div>
          <p className="mb-2 text-sm font-semibold">{t('mallMp.coupons.mine')}</p>
          {mine.length === 0 ? (
            <p className="rounded-xl bg-card p-4 text-center text-xs text-muted-foreground shadow-sm">
              {t('mallMp.coupons.mineEmpty')}
            </p>
          ) : (
            <div className="space-y-2">
              {mine.map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded-2xl border border-dashed border-[var(--mpm-red)]/40 bg-card p-3 shadow-sm">
                  <span className="text-lg font-bold text-[var(--mpm-red)]">¥{c.amount}</span>
                  <div className="flex-1">
                    <p className="text-xs font-medium">{pick(c.title, zh)}</p>
                    <p className="text-[10px] text-muted-foreground">
                      {c.min > 0 ? t('mallMp.coupons.threshold', { n: c.min }) : t('mallMp.coupons.noThreshold')}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--mpm-red)]/10 px-2.5 py-1 text-[10px] font-semibold text-[var(--mpm-red)]">
                    {t('mallMp.coupons.toUse')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

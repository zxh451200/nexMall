/**
 * 商品楼层 ×3：不同主题色（chart-1..5 token），网格商品卡。
 * 楼层标题带装饰线扫光动画；整层滚动进入视口时上浮入场（Reveal）。
 * 另含领券楼层：点击领取后按钮变「已领取」。
 */
import { useTranslation } from 'react-i18next'
import { Ticket } from 'lucide-react'
import { COUPONS, FLOOR_PRODUCTS, PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

export function FloorTitle({ id, titleKey, subKey, tone }: { id?: string; titleKey: string; subKey: string; tone: number }) {
  const { t } = useTranslation()
  return (
    <div id={id} className="mb-4 flex items-end justify-center gap-3 scroll-mt-20">
      <span className="mpc-shine h-1 w-10 rounded" style={{ background: `hsl(var(--chart-${tone}))` }} aria-hidden="true" />
      <div className="text-center">
        <h2 className="text-xl font-bold md:text-2xl">{t(titleKey)}</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{t(subKey)}</p>
      </div>
      <span className="mpc-shine h-1 w-10 rounded" style={{ background: `hsl(var(--chart-${tone}))` }} aria-hidden="true" />
    </div>
  )
}

export function ProductFloor({ floorId, titleKey, subKey, tone }: { floorId: string; titleKey: string; subKey: string; tone: number }) {
  const { t } = useTranslation()
  const ids = FLOOR_PRODUCTS[floorId] ?? []
  return (
    <Reveal className="scroll-mt-20">
      <section id={`mpc-floor-${floorId}`}>
        <FloorTitle titleKey={titleKey} subKey={subKey} tone={tone} />
        <div
          className="rounded-lg p-3 md:p-4"
          style={{ background: `linear-gradient(180deg, hsl(var(--chart-${tone}) / 0.12), transparent 70%)` }}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {ids.map((id) => {
              const p = PRODUCT_MAP[id]
              return p ? <ProductCard key={id} product={p} /> : null
            })}
            {/* 楼层活动位 */}
            <div
              className="hidden flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-center xl:flex"
              style={{ borderColor: `hsl(var(--chart-${tone}) / 0.4)`, color: `hsl(var(--chart-${tone}))` }}
            >
              <p className="text-lg font-bold">{t(titleKey)}</p>
              <p className="text-xs text-muted-foreground">{t('mallPc.floor.adLine')}</p>
              <span className="rounded-full px-3 py-1 text-xs font-medium text-white" style={{ background: `hsl(var(--chart-${tone}))` }}>
                {t(subKey)}
              </span>
            </div>
          </div>
        </div>
      </section>
    </Reveal>
  )
}

export function CouponFloor() {
  const { t } = useTranslation()
  const store = useStore()
  return (
    <Reveal className="scroll-mt-20">
      <section id="mpc-floor-coupon">
        <FloorTitle titleKey="mallPc.coupon.title" subKey="mallPc.coupon.sub" tone={4} />
        <div className="grid gap-3 sm:grid-cols-3">
          {COUPONS.map((c) => {
            const claimed = store.claimedCoupons.includes(c.id)
            return (
              <div
                key={c.id}
                className="flex items-center gap-3 overflow-hidden rounded-lg bg-background p-4 shadow-sm transition hover:shadow-md"
              >
                <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-md bg-[hsl(var(--chart-4)/0.15)] text-[hsl(var(--chart-4))]">
                  <Ticket className="size-5" aria-hidden="true" />
                  <span className="text-[10px] font-bold">¥{c.off}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{t(c.titleKey)}</p>
                  <p className="text-xs text-muted-foreground">{t(c.scopeKey)} · {t('mallPc.coupon.min', { min: c.min })}</p>
                </div>
                <button
                  type="button"
                  disabled={claimed}
                  onClick={() => {
                    const ok = store.claimCoupon(c.id)
                    store.showToast(ok ? 'mallPc.coupon.claimSuccess' : 'mallPc.coupon.alreadyClaimed')
                  }}
                  className={`min-h-9 shrink-0 rounded-full px-4 text-xs font-medium transition ${
                    claimed
                      ? 'cursor-not-allowed bg-muted text-muted-foreground'
                      : 'bg-[var(--mpc-red)] text-white hover:bg-[var(--mpc-red-dark)] hover:scale-105'
                  }`}
                >
                  {claimed ? t('mallPc.coupon.claimed') : t('mallPc.coupon.claim')}
                </button>
              </div>
            )
          })}
        </div>
      </section>
    </Reveal>
  )
}

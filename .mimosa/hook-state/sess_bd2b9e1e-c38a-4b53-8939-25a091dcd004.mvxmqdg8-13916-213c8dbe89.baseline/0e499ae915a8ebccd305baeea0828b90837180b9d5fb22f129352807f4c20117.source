/**
 * 商品楼层 ×3：京东式「楼层」感——标题行左侧色条 + 大字标题 + 副标题 + 底部分隔线；
 * 商品网格 4 列，白底楼层容器；整层滚动进入视口时微弱上浮入场（Reveal）。
 * 另含领券楼层：点击领取后按钮变「已领取」。
 */
import { useTranslation } from 'react-i18next'
import { Ticket } from 'lucide-react'
import { COUPONS, FLOOR_PHOTO, FLOOR_PRODUCTS, PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { ProductCard } from './ProductCard'
import { Reveal } from './Reveal'

export function FloorTitle({ id, titleKey, subKey, tone }: { id?: string; titleKey: string; subKey: string; tone: number }) {
  const { t } = useTranslation()
  void tone // 京东全站红系：楼层标题条统一品牌红（tone 仅保留兼容旧调用）
  return (
    <div
      id={id}
      className="mb-3 flex items-baseline gap-2.5 border-b-2 border-[var(--mpc-red)] pb-2 scroll-mt-20"
    >
      <span className="h-4 w-1 self-center rounded-sm bg-[var(--mpc-red)]" aria-hidden="true" />
      <h2 className="text-xl font-bold leading-none">{t(titleKey)}</h2>
      <span className="text-xs text-muted-foreground">{t(subKey)}</span>
    </div>
  )
}

export function ProductFloor({ floorId, titleKey, subKey, tone }: { floorId: string; titleKey: string; subKey: string; tone: number }) {
  const { t } = useTranslation()
  void tone
  const ids = FLOOR_PRODUCTS[floorId] ?? []
  return (
    <Reveal className="scroll-mt-20">
      <section id={`mpc-floor-${floorId}`}>
        <FloorTitle titleKey={titleKey} subKey={subKey} tone={tone} />
        <div className="border border-[var(--mpc-line)] bg-white p-3">
          <div className="grid grid-cols-2 gap-px bg-[var(--mpc-line)] sm:grid-cols-3 lg:grid-cols-4">
            {ids.map((id) => {
              const p = PRODUCT_MAP[id]
              return p ? <ProductCard key={id} product={p} /> : null
            })}
            {/* 楼层活动位（补满 4 列网格的最后一块；真实照片 + 浅红半透明压底） */}
            <div className="relative hidden flex-col items-center justify-center gap-2 overflow-hidden bg-[var(--mpc-red-soft)] p-4 text-center text-[var(--mpc-red)] lg:flex">
              {FLOOR_PHOTO && (
                <>
                  <img src={FLOOR_PHOTO} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" />
                  <span className="absolute inset-0 bg-[var(--mpc-red-soft)]/85" aria-hidden="true" />
                </>
              )}
              <p className="relative text-lg font-bold">{t(titleKey)}</p>
              <p className="relative text-xs text-muted-foreground">{t('mallPc.floor.adLine')}</p>
              <span className="relative bg-[var(--mpc-red)] px-3 py-1 text-xs font-medium text-white">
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
        <div className="grid gap-px border border-[var(--mpc-line)] bg-[var(--mpc-line)] sm:grid-cols-3">
          {COUPONS.map((c) => {
            const claimed = store.claimedCoupons.includes(c.id)
            return (
              <div key={c.id} className="flex items-center gap-3 bg-[var(--mpc-red-soft)] p-4">
                <div className="flex size-14 shrink-0 flex-col items-center justify-center bg-white text-[var(--mpc-red)]">
                  <Ticket className="size-5" aria-hidden="true" />
                  <span className="text-[10px] font-bold">¥{c.off}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[var(--mpc-red)]">{t(c.titleKey)}</p>
                  <p className="text-xs text-muted-foreground">{t(c.scopeKey)} · {t('mallPc.coupon.min', { min: c.min })}</p>
                </div>
                <button
                  type="button"
                  disabled={claimed}
                  onClick={() => {
                    const ok = store.claimCoupon(c.id)
                    store.showToast(ok ? 'mallPc.coupon.claimSuccess' : 'mallPc.coupon.alreadyClaimed')
                  }}
                  className={`min-h-8 shrink-0 px-4 text-xs font-medium transition-colors ${
                    claimed
                      ? 'cursor-not-allowed bg-muted text-muted-foreground'
                      : 'bg-[var(--mpc-red)] text-white hover:bg-[var(--mpc-red-dark)]'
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

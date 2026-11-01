/**
 * 购物车抽屉：增删改数量、勾选结算、已领券选择与合计实时计算、去结算（演示提示）。
 * 数据来自 store（React state + localStorage 持久化），纯前端。
 */
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { COUPON_MAP, PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'

export function CartDrawer() {
  const { t } = useTranslation()
  const store = useStore()

  useEffect(() => {
    if (!store.cartOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.setCartOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [store.cartOpen, store])

  if (!store.cartOpen) return null

  const items = store.cart
  const checked = items.filter((x) => x.checked)
  const subtotal = store.cartSubtotal
  const allChecked = items.length > 0 && checked.length === items.length
  const availableCoupons = store.claimedCoupons.map((id) => COUPON_MAP[id]).filter(Boolean)
  const applied = store.cartCoupon ? COUPON_MAP[store.cartCoupon] : undefined
  const discount = applied && subtotal >= applied.min ? applied.off : 0
  const payable = Math.max(0, subtotal - discount)

  return (
    <div className="mpc-overlay fixed inset-0 z-[60] bg-black/45" onClick={() => store.setCartOpen(false)} role="dialog" aria-modal="true" aria-label={t('mallPc.cart.title')}>
      <aside
        className="mpc-drawer absolute end-0 top-0 flex h-full w-full max-w-[430px] flex-col bg-background shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b px-4 py-3.5">
          <h3 className="text-base font-semibold">
            {t('mallPc.cart.title')}
            <span className="ms-1.5 text-xs font-normal text-muted-foreground">{t('mallPc.cart.count', { count: store.cartCount })}</span>
          </h3>
          <button type="button" onClick={() => store.setCartOpen(false)} className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label={t('mallPc.cart.close')}>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <svg viewBox="0 0 24 24" className="size-14 opacity-30" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <circle cx="9" cy="20" r="1.6" />
              <circle cx="17" cy="20" r="1.6" />
              <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 8H6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="text-sm">{t('mallPc.cart.empty')}</p>
            <button type="button" onClick={() => store.setCartOpen(false)} className="min-h-9 rounded-full bg-[var(--mpc-red)] px-5 text-sm text-white hover:bg-[var(--mpc-red-dark)]">
              {t('mallPc.cart.goBrowse')}
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto">
              {items.map((item) => {
                const p = PRODUCT_MAP[item.productId]
                if (!p) return null
                return (
                  <li key={`${item.productId}#${item.spec}`} className="flex gap-3 p-3.5">
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => store.toggleChecked(item.productId, item.spec)}
                      className="mt-10 size-4 accent-[var(--mpc-red)]"
                      aria-label={t('mallPc.cart.select')}
                    />
                    <ArtImage product={p} className="h-20 w-20 shrink-0 rounded-md" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm leading-snug">{t(p.nameKey)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{t(item.spec)}</p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span className="flex items-center gap-1 text-sm font-bold text-[var(--mpc-red)]">
                          {store.isPlus && p.plusPrice !== undefined && <span className="mpc-plus-red">PLUS</span>}
                          ¥{store.isPlus && p.plusPrice !== undefined ? p.plusPrice : p.price}
                        </span>
                        <div className="flex items-center rounded-sm border">
                          <button type="button" className="flex size-7 items-center justify-center transition hover:bg-muted" onClick={() => store.setQty(item.productId, item.spec, item.qty - 1)} aria-label="-">−</button>
                          <span className="w-8 text-center text-xs tabular-nums">{item.qty}</span>
                          <button type="button" className="flex size-7 items-center justify-center transition hover:bg-muted" onClick={() => store.setQty(item.productId, item.spec, item.qty + 1)} aria-label="+">+</button>
                        </div>
                      </div>
                    </div>
                    <button type="button" onClick={() => store.removeItem(item.productId, item.spec)} className="self-start text-xs text-muted-foreground transition hover:text-[var(--mpc-red)]">
                      {t('mallPc.cart.remove')}
                    </button>
                  </li>
                )
              })}
            </ul>

            <div className="border-t px-4 py-3">
              {/* 优惠券选择 */}
              <div className="flex flex-wrap items-center gap-2 pb-2.5 text-sm">
                <span className="text-muted-foreground">{t('mallPc.cart.coupon')}</span>
                {store.claimedCoupons.length === 0 ? (
                  <span className="text-xs text-muted-foreground">{t('mallPc.cart.noCoupon')}</span>
                ) : (
                  availableCoupons.map((c) => {
                    const usable = subtotal >= c.min
                    const selected = store.cartCoupon === c.id && usable
                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={!usable}
                        onClick={() => store.setCartCoupon(selected ? null : c.id)}
                        className={`min-h-8 rounded-full border px-3 text-xs transition ${
                          selected
                            ? 'border-[var(--mpc-red)] bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]'
                            : usable
                              ? 'border-border hover:border-[var(--mpc-red)]'
                              : 'cursor-not-allowed border-border text-muted-foreground/50 line-through'
                        }`}
                      >
                        {t(c.titleKey)}
                        {!usable && <span className="ms-1 no-underline">{t('mallPc.cart.couponLocked', { min: c.min })}</span>}
                      </button>
                    )
                  })
                )}
              </div>

              <label className="flex items-center gap-2 pb-1 text-sm">
                <input type="checkbox" checked={allChecked} onChange={(e) => store.setAllChecked(e.target.checked)} className="size-4 accent-[var(--mpc-red)]" />
                {t('mallPc.cart.selectAll')}
              </label>
              <div className="flex items-end justify-between pt-1.5">
                <div className="text-sm text-muted-foreground">
                  {t('mallPc.cart.checked', { count: checked.reduce((n, x) => n + x.qty, 0) })}
                  {store.cartSavings > 0 && <span className="ms-2 text-[var(--mpc-red)]">{t('mallPc.cart.plusSaved', { saved: store.cartSavings })}</span>}
                  {discount > 0 && <span className="ms-2 text-[var(--mpc-red)]">{t('mallPc.cart.discount', { off: discount })}</span>}
                </div>
                <div className="text-end">
                  <p className="text-xs text-muted-foreground">{t('mallPc.cart.payable')}</p>
                  <p className="text-xl font-bold text-[var(--mpc-red)]">
                    <span className="text-sm">¥</span>
                    {payable}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={checked.length === 0}
                onClick={() => {
                  store.showToast('mallPc.cart.orderSuccess')
                  store.setCartCoupon(null)
                }}
                className={`mt-2.5 min-h-11 w-full rounded-full text-sm font-semibold text-white transition ${
                  checked.length === 0 ? 'cursor-not-allowed bg-muted-foreground/40' : 'bg-[var(--mpc-red)] hover:bg-[var(--mpc-red-dark)]'
                }`}
              >
                {t('mallPc.cart.checkout')}
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}

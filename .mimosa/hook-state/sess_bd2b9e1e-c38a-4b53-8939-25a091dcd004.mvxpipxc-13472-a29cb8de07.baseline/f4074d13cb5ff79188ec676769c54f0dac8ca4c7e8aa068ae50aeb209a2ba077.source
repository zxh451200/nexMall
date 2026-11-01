import { useMemo, useState } from 'react'
import { Check, ChevronRight, Crown, MapPin, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { COUPONS, fmt, pick, productById, unitPriceOf } from './data'
import { cartLinesDetail, useMall, useZh } from './store'

export function SettleSheet() {
  const { t } = useTranslation()
  const zh = useZh()
  const settleItems = useMall((s) => s.settleItems)
  const closeSettle = useMall((s) => s.closeSettle)
  const cart = useMall((s) => s.cart)
  const addresses = useMall((s) => s.addresses)
  const selectedAddressId = useMall((s) => s.selectedAddressId)
  const selectAddress = useMall((s) => s.selectAddress)
  const claimedCoupons = useMall((s) => s.claimedCoupons)
  const isPlus = useMall((s) => s.isPlus)
  const openCashier = useMall((s) => s.openCashier)
  const openView = useMall((s) => s.openView)
  const [couponId, setCouponId] = useState<string | null>(null)
  const [showAddrList, setShowAddrList] = useState(false)

  // 结算明细：settleItems 为 null 表示来自购物车勾选
  const details = useMemo(() => {
    if (settleItems) {
      return settleItems
        .map((it) => {
          const p = productById(it.productId)
          const sku = p?.skus.find((s) => s.id === it.skuId)
          if (!p || !sku) return null
          return { product: p, sku, qty: it.qty, unitPrice: p.price + sku.delta }
        })
        .filter((d): d is NonNullable<typeof d> => d !== null)
    }
    return cartLinesDetail(cart.filter((l) => l.selected)).map((d) => ({
      product: d.product,
      sku: d.sku,
      qty: d.line.qty,
      unitPrice: d.unitPrice,
    }))
  }, [settleItems, cart])

  const goodsTotal = details.reduce((s, d) => s + d.unitPrice * d.qty, 0)
  const usableCoupons = COUPONS.filter(
    (c) => claimedCoupons.includes(c.id) && c.min <= goodsTotal,
  )
  const couponAmount = couponId ? (COUPONS.find((c) => c.id === couponId)?.amount ?? 0) : 0
  // 会员优惠：PLUS 生效时按会员价计算差额
  const plusCut = isPlus
    ? details.reduce(
        (s, d) => s + Math.max(0, d.unitPrice - unitPriceOf(d.product, d.sku, true)) * d.qty,
        0,
      )
    : 0
  const payable = Math.max(0, goodsTotal - couponAmount - plusCut)
  const addr = addresses.find((a) => a.id === selectedAddressId) ?? addresses.find((a) => a.isDefault) ?? addresses[0]

  const submit = () => {
    if (details.length === 0) return
    // 提交后进入收银台，支付成功才生成订单
    openCashier({
      items: details.map((d) => ({
        productId: d.product.id,
        skuId: d.sku.id,
        qty: d.qty,
        price: isPlus ? unitPriceOf(d.product, d.sku, true) : d.unitPrice,
      })),
      couponAmount,
      fromCart: settleItems === null,
      total: payable,
    })
  }

  return (
    <div className="absolute inset-0 z-40">
      <button
        type="button"
        aria-label={t('mallMp.common.close')}
        onClick={closeSettle}
        className="mpm-fade-in absolute inset-0 bg-black/50"
      />
      <div className="mpm-sheet-up absolute inset-x-0 bottom-0 max-h-[86%] overflow-hidden rounded-t-2xl bg-background shadow-2xl">
        <div className="flex max-h-[86vh] flex-col">
            <div className="flex items-center justify-between border-b p-3">
              <p className="text-sm font-bold">{t('mallMp.settle.title')}</p>
              <button
                type="button"
                aria-label={t('mallMp.common.close')}
                onClick={closeSettle}
                className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-transform active:scale-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mpm-no-scrollbar flex-1 space-y-3 overflow-y-auto p-3">
              {/* 地址 */}
              <div className="rounded-xl bg-card p-3 shadow-sm">
                {addr ? (
                  <button type="button" onClick={() => setShowAddrList((v) => !v)} className="flex w-full items-start gap-2 text-start">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--mpm-red)]" />
                    <span className="flex-1">
                      <span className="block text-sm font-medium">
                        {addr.name} <span className="ms-1 text-xs text-muted-foreground">{addr.phone}</span>
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{pick(addr.addr, zh)}</span>
                    </span>
                    <ChevronRight className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${showAddrList ? 'rotate-90' : ''}`} />
                  </button>
                ) : (
                  <p className="text-sm text-muted-foreground">{t('mallMp.settle.noAddress')}</p>
                )}
                {showAddrList && (
                  <div className="mt-2 space-y-1 border-t pt-2">
                    {addresses.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          selectAddress(a.id)
                          setShowAddrList(false)
                        }}
                        className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2 text-start text-xs transition-colors hover:bg-accent"
                      >
                        <span
                          className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ${
                            a.id === selectedAddressId ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)] text-white' : 'border-muted-foreground/40'
                          }`}
                        >
                          {a.id === selectedAddressId && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                        </span>
                        <span className="truncate">
                          {a.name} · {pick(a.addr, zh)}
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        closeSettle()
                        openView('addresses')
                      }}
                      className="min-h-[44px] w-full text-xs text-[var(--mpm-red)]"
                    >
                      {t('mallMp.settle.manageAddress')}
                    </button>
                  </div>
                )}
              </div>

              {/* 商品清单 */}
              <div className="space-y-2 rounded-xl bg-card p-3 shadow-sm">
                {details.map((d) => (
                  <div key={`${d.product.id}:${d.sku.id}`} className="flex items-center gap-2">
                    <span className={`h-12 w-12 shrink-0 rounded-lg bg-gradient-to-br ${d.product.gradient}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs">{pick(d.product.name, zh)}</p>
                      <p className="text-[10px] text-muted-foreground">{pick(d.sku.label, zh)} × {d.qty}</p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums">¥{fmt(d.unitPrice * d.qty)}</span>
                  </div>
                ))}
              </div>

              {/* 优惠券 */}
              <div className="rounded-xl bg-card p-3 shadow-sm">
                <p className="mb-2 text-xs font-medium">{t('mallMp.settle.coupon')}</p>
                {usableCoupons.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{t('mallMp.settle.noCoupon')}</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCouponId(null)}
                      className={`mpm-press-sm rounded-full border px-3 py-1.5 text-xs ${
                        couponId === null ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)]/10 text-[var(--mpm-red)]' : 'border-border text-muted-foreground'
                      }`}
                    >
                      {t('mallMp.settle.noUseCoupon')}
                    </button>
                    {usableCoupons.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCouponId(c.id)}
                        className={`mpm-press-sm rounded-full border px-3 py-1.5 text-xs ${
                          couponId === c.id ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)]/10 text-[var(--mpm-red)]' : 'border-border text-muted-foreground'
                        }`}
                      >
                        -¥{c.amount} {pick(c.title, zh)}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* 金额明细 */}
              <div className="space-y-1 rounded-xl bg-card p-3 text-xs shadow-sm">
                <p className="flex justify-between">
                  <span className="text-muted-foreground">{t('mallMp.settle.goodsTotal')}</span>
                  <span className="tabular-nums">¥{fmt(goodsTotal)}</span>
                </p>
                {plusCut > 0 && (
                  <p className="flex justify-between">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Crown className="h-3 w-3 text-[var(--mpm-gold)]" />
                      {t('mallMp.settle.plusCut')}
                    </span>
                    <span className="tabular-nums text-[var(--mpm-red)]">-¥{fmt(plusCut)}</span>
                  </p>
                )}
                <p className="flex justify-between">
                  <span className="text-muted-foreground">{t('mallMp.settle.couponCut')}</span>
                  <span className="tabular-nums text-[var(--mpm-red)]">-¥{fmt(couponAmount)}</span>
                </p>
                <p className="flex justify-between border-t pt-1.5 text-sm font-bold">
                  <span>{t('mallMp.cart.total')}</span>
                  <span className="text-[var(--mpm-red)]">¥{fmt(payable)}</span>
                </p>
              </div>
            </div>

            <div className="shrink-0 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={submit}
                disabled={details.length === 0}
                className="mpm-press h-12 w-full rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-sm font-bold text-white shadow disabled:opacity-40"
              >
                {t('mallMp.settle.submit', { n: fmt(payable) })}
              </button>
            </div>
          </div>
      </div>
    </div>
  )
}

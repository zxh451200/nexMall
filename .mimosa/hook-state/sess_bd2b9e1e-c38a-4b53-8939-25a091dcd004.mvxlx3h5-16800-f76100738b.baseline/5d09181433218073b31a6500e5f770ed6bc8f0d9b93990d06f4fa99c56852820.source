import { Check, Minus, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { fmt, pick } from './data'
import { cartLinesDetail, useCartCount, useMall, useZh } from './store'

export function CartPage() {
  const { t } = useTranslation()
  const zh = useZh()
  const cart = useMall((s) => s.cart)
  const updateQty = useMall((s) => s.updateQty)
  const removeLine = useMall((s) => s.removeLine)
  const toggleLine = useMall((s) => s.toggleLine)
  const toggleAllLines = useMall((s) => s.toggleAllLines)
  const openSettle = useMall((s) => s.openSettle)
  const setTab = useMall((s) => s.setTab)
  const count = useCartCount()

  const details = cartLinesDetail(cart)
  const selected = details.filter((d) => d.line.selected)
  const allSelected = details.length > 0 && details.every((d) => d.line.selected)
  const total = selected.reduce((sum, d) => sum + d.unitPrice * d.line.qty, 0)

  if (cart.length === 0) {
    return (
      <div className="mpm-no-scrollbar flex flex-1 flex-col items-center justify-center gap-3 overflow-y-auto p-6">
        {/* 空购物车自绘插画 */}
        <svg viewBox="0 0 160 120" className="h-32 w-44 text-[var(--mpm-red)]/30" aria-hidden>
          <ellipse cx="80" cy="104" rx="52" ry="8" fill="currentColor" fillOpacity="0.4" />
          <path
            d="M28 34h14l12 46h54l12-34H48"
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="62" cy="94" r="8" fill="none" stroke="currentColor" strokeWidth="5" />
          <circle cx="104" cy="94" r="8" fill="none" stroke="currentColor" strokeWidth="5" />
          <path d="M120 18l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="var(--mpm-gold)" fillOpacity="0.8" />
          <path d="M36 12l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="var(--mpm-pink)" fillOpacity="0.6" />
        </svg>
        <p className="text-sm font-medium text-foreground">{t('mallMp.cart.emptyTitle')}</p>
        <p className="text-xs text-muted-foreground">{t('mallMp.cart.emptySub')}</p>
        <button
          type="button"
          onClick={() => setTab('home')}
          className="mpm-press mt-1 h-10 rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] px-6 text-sm font-medium text-white shadow"
        >
          {t('mallMp.cart.emptyGo')}
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="mpm-no-scrollbar flex-1 space-y-2 overflow-y-auto overscroll-contain p-3">
        <p className="text-sm font-semibold">
          {t('mallMp.tabs.cart')}
          <span className="ms-1 text-xs font-normal text-muted-foreground">
            {t('mallMp.cart.count', { n: count })}
          </span>
        </p>
        {details.map(({ line, product, sku, unitPrice }) => (
          <div key={line.key} className="flex items-center gap-2 rounded-xl bg-card p-2 shadow-sm">
            {/* 勾选圆钮 */}
            <button
              type="button"
              aria-label={t('mallMp.cart.select')}
              onClick={() => toggleLine(line.key)}
              className={`mpm-press grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 transition-colors ${
                line.selected
                  ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)] text-white'
                  : 'border-muted-foreground/40 bg-transparent'
              }`}
            >
              {line.selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            </button>
            <button
              type="button"
              onClick={() => useMall.getState().openDetail(product.id)}
              className={`mpm-press-sm h-[72px] w-[72px] shrink-0 overflow-hidden rounded-lg bg-gradient-to-br ${product.gradient}`}
              aria-label={pick(product.name, zh)}
            />
            <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-0.5">
              <p className="line-clamp-2 text-xs leading-4">{pick(product.name, zh)}</p>
              <p className="text-[10px] text-muted-foreground">{t('mallMp.detail.skuLabel')}: {pick(sku.label, zh)}</p>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[var(--mpm-red)]">¥{fmt(unitPrice)}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={t('mallMp.cart.delete')}
                    onClick={() => {
                      removeLine(line.key)
                      toast.success(t('mallMp.cart.removedToast'))
                    }}
                    className="mpm-press grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:text-[var(--mpm-red)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  {/* 数量步进器 */}
                  <div className="flex items-center overflow-hidden rounded-full border">
                    <button
                      type="button"
                      aria-label={t('mallMp.cart.decrease')}
                      onClick={() => updateQty(line.key, -1)}
                      className="grid h-8 w-8 place-items-center text-muted-foreground transition-transform active:scale-75 active:bg-muted"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span key={line.qty} className="mpm-pop w-8 text-center text-xs font-semibold tabular-nums">
                      {line.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={t('mallMp.cart.increase')}
                      onClick={() => updateQty(line.key, 1)}
                      className="grid h-8 w-8 place-items-center text-[var(--mpm-red)] transition-transform active:scale-75 active:bg-muted"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
        <p className="pb-2 pt-1 text-center text-[10px] text-muted-foreground">{t('mallMp.cart.tip')}</p>
      </div>

      {/* 全选 / 合计 / 结算栏 */}
      <div className="flex shrink-0 items-center gap-2 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={toggleAllLines}
          className="flex min-h-[44px] items-center gap-1.5 text-xs text-foreground"
        >
          <span
            className={`grid h-5 w-5 place-items-center rounded-full border-2 transition-colors ${
              allSelected ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)] text-white' : 'border-muted-foreground/40'
            }`}
          >
            {allSelected && <Check className="h-3 w-3" strokeWidth={3} />}
          </span>
          {t('mallMp.cart.selectAll')}
        </button>
        <div className="flex-1 text-end text-xs text-muted-foreground">
          {t('mallMp.cart.total')}:
          <span className="ms-1 text-base font-bold text-[var(--mpm-red)]">¥{fmt(total)}</span>
        </div>
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={() => openSettle(null)}
          className="mpm-press h-11 min-w-[110px] rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] px-4 text-sm font-semibold text-white shadow disabled:opacity-40"
        >
          {t('mallMp.cart.checkout', { n: selected.reduce((s, d) => s + d.line.qty, 0) })}
        </button>
      </div>
    </div>
  )
}

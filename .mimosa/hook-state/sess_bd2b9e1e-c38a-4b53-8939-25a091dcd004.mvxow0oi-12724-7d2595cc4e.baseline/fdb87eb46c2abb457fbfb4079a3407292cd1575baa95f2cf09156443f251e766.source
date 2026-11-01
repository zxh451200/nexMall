/**
 * AddCartBanner：京东式「成功加入购物车」顶部提示条。
 * 白底阴影圆角：绿色对勾 + 「成功加入购物车」+ 商品名缩略 + 数量 + 红字「去购物车结算」
 * + 灰字「继续购物」；3.2s 自动收起（store 计时），点「继续购物」立即收起。
 * 由 page.tsx 渲染在页面层级（z 高于详情弹层），飞入动画开始的同时滑下。
 */
import { useTranslation } from 'react-i18next'
import { PRODUCT_MAP } from '../data'
import { useStore } from '../store'

export function AddCartBanner() {
  const { t } = useTranslation()
  const store = useStore()
  const info = store.addBanner
  if (!info) return null
  const product = PRODUCT_MAP[info.productId]
  if (!product) return null

  return (
    <div
      className="mpc-addbar fixed start-1/2 top-4 z-[95] flex w-[min(560px,92vw)] -translate-x-1/2 items-center gap-3 rounded-md border border-[var(--mpc-line)] bg-white px-4 py-3 shadow-[0_8px_28px_rgba(0,0,0,0.18)] rtl:translate-x-1/2"
      role="status"
    >
      {/* 绿色对勾 */}
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#1a9e53] text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3">
          <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-5">{t('mallPc.cart.addedTitle')}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {t(product.nameKey)} × {info.qty}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          store.hideAddBanner()
          store.setCartOpen(true)
        }}
        className="h-9 shrink-0 bg-[var(--mpc-red)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
      >
        {t('mallPc.cart.addedGo')}
      </button>
      <button
        type="button"
        onClick={store.hideAddBanner}
        className="h-9 shrink-0 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        {t('mallPc.cart.addedKeep')}
      </button>
    </div>
  )
}

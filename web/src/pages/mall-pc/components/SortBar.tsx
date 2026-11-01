/**
 * SortBar：商品列表排序栏（综合 / 销量 / 价格升降切换 / 评分）。
 * 纯前端对 mock 商品数组排序；价格列可点击在升序/降序间切换。
 */
import { useTranslation } from 'react-i18next'
import type { Product } from '../data'

export type SortKey = 'default' | 'sales' | 'price' | 'rating'
export type PriceDir = 'asc' | 'desc'

export function sortProducts(list: Product[], key: SortKey, priceDir: PriceDir): Product[] {
  const next = [...list]
  switch (key) {
    case 'sales':
      return next.sort((a, b) => b.sales - a.sales)
    case 'price':
      return next.sort((a, b) => (priceDir === 'asc' ? a.price - b.price : b.price - a.price))
    case 'rating':
      return next.sort((a, b) => b.rating - a.rating || b.sales - a.sales)
    default:
      return next // 综合 = mock 原始推荐顺序
  }
}

export function SortBar({
  sortKey,
  priceDir,
  onChange,
}: {
  sortKey: SortKey
  priceDir: PriceDir
  onChange: (key: SortKey, dir: PriceDir) => void
}) {
  const { t } = useTranslation()

  const items: { key: SortKey; label: string }[] = [
    { key: 'default', label: t('mallPc.sort.default') },
    { key: 'sales', label: t('mallPc.sort.sales') },
    { key: 'price', label: t('mallPc.sort.price') },
    { key: 'rating', label: t('mallPc.sort.rating') },
  ]

  const handleClick = (key: SortKey) => {
    if (key === 'price') {
      // 价格列：重复点击在升/降序之间切换；首次点击默认升序
      onChange('price', sortKey === 'price' && priceDir === 'asc' ? 'desc' : 'asc')
      return
    }
    onChange(key, 'asc')
  }

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-lg bg-background px-2 py-1.5 shadow-sm">
      {items.map(({ key, label }) => {
        const active = sortKey === key
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleClick(key)}
            className={`flex min-h-9 items-center gap-0.5 rounded-full px-3 text-sm transition ${
              active ? 'bg-[var(--mpc-red-soft)] font-semibold text-[var(--mpc-red)]' : 'text-muted-foreground hover:text-foreground'
            }`}
            aria-pressed={active}
          >
            {label}
            {key === 'price' && (
              <span className="flex flex-col leading-none" aria-hidden="true">
                <svg viewBox="0 0 10 6" className={`h-1.5 w-2.5 ${active && priceDir === 'asc' ? 'opacity-100' : 'opacity-30'}`}>
                  <path d="M5 0 10 6H0Z" fill="currentColor" />
                </svg>
                <svg viewBox="0 0 10 6" className={`h-1.5 w-2.5 ${active && priceDir === 'desc' ? 'opacity-100' : 'opacity-30'}`}>
                  <path d="M5 6 0 0h10Z" fill="currentColor" />
                </svg>
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

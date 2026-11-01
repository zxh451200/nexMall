import { Money } from '@/components/money'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'
import { useBestCoupon } from '@/lib/coupon'

/**
 * 券后价一行：当前小计有可用券时显示「券后价 X · 用券 Y 立减 Z」，否则不渲染。
 * subtotalMinor 必须与 currency/expert 同口径（市场报价后的小计）。
 */
export function CouponAfter({
  subtotalMinor,
  currency,
  expert,
  className,
}: {
  subtotalMinor: number
  currency: string
  expert: number
  className?: string
}) {
  const { t } = useI18n()
  const { best } = useBestCoupon(subtotalMinor)
  if (!best) return null
  const after = subtotalMinor - best.discountMinor
  // 后端会把抵扣封顶到小计：整件商品被抵光是展示口径的假象（券面额大于商品价格），
  // 这种情况不显示券后价，避免把「0 元到手」当成真实承诺。
  if (after <= 0) return null

  return (
    <div className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-xs', className)}>
      <span className="bg-primary/10 px-2 py-1 font-semibold text-primary">
        {t('coupon.after')} <Money minor={after} currency={currency} expert={expert} />
      </span>
      <span className="text-muted-foreground">
        {t('coupon.save', { name: best.name || best.code })}{' '}
        <Money minor={best.discountMinor} currency={currency} expert={expert} />
      </span>
    </div>
  )
}

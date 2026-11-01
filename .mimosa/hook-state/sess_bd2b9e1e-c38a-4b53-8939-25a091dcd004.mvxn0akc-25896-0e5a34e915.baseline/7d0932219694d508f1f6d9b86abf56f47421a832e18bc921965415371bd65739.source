import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'

interface MoneyProps {
  minor: number
  currency?: string
  expert?: number
  className?: string
}

/**
 * 价格统一出口：跟随当前语言格式化，并用 <bdi> 隔离双向文本，
 * 避免 RTL 下“金额 + 货币符号”被相邻文字重排。
 */
export function Money({ minor, currency = 'CNY', expert = 2, className }: MoneyProps) {
  const { locale } = useI18n()
  return (
    <bdi className={cn('inline-block align-baseline', className)}>
      {formatMoney(minor, currency, expert, locale)}
    </bdi>
  )
}

import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'
import { isPositiveStatus, orderStatusLabel } from '@/lib/status'

export function StatusBadge({ status }: { status?: string | null }) {
  // 订阅语言变化，状态文案才会跟着切换。
  useI18n()
  const positive = isPositiveStatus(status)

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium',
        positive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
      )}
    >
      {orderStatusLabel(status)}
    </span>
  )
}

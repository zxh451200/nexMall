import { Minus, Plus } from 'lucide-react'

import { useI18n } from '@/i18n'
import { formatNumber } from '@/lib/money'

interface QuantityStepperProps {
  value: number
  onChange: (next: number) => void
  max?: number
  disabled?: boolean
}

export function QuantityStepper({ value, onChange, max = 99, disabled = false }: QuantityStepperProps) {
  const { t, locale } = useI18n()
  const clamp = (next: number) => Math.min(max, Math.max(1, next))

  return (
    <div className="inline-flex h-12 items-center rounded-xl border border-border bg-card">
      <button
        type="button"
        onClick={() => onChange(clamp(value - 1))}
        disabled={disabled || value <= 1}
        className="inline-flex h-11 w-11 items-center justify-center rounded-s-xl text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={t('quantity.decrease')}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span className="w-10 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        <bdi>{formatNumber(value, locale)}</bdi>
      </span>
      <button
        type="button"
        onClick={() => onChange(clamp(value + 1))}
        disabled={disabled || value >= max}
        className="inline-flex h-11 w-11 items-center justify-center rounded-e-xl text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={t('quantity.increase')}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

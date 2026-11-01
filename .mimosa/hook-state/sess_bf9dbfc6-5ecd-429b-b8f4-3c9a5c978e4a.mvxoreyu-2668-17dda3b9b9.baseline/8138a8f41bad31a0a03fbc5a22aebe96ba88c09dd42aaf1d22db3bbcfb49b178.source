import type { ReactNode } from 'react'
import { AlertCircle, RotateCcw } from 'lucide-react'

import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold text-foreground">{title}</h3>
      {description ? (
        <p className="mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

interface ErrorStateProps {
  message: string
  title?: string
  onRetry?: () => void
}

export function ErrorState({ message, title, onRetry }: ErrorStateProps) {
  const { t } = useI18n()
  const heading = title ?? t('common.errorTitle')

  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-foreground">{heading}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90"
        >
          <RotateCcw className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          {t('common.retry')}
        </button>
      ) : null}
    </div>
  )
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-border bg-card md:rounded-3xl"
        >
          <div className="aspect-[4/5] animate-pulse bg-muted" />
          <div className="space-y-2 p-3 md:p-4">
            <div className="h-2.5 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-5/6 animate-pulse rounded bg-muted" />
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function SkeletonLine({ className }: { className?: string }) {
  return <div className={cn('h-4 animate-pulse rounded bg-muted', className)} />
}

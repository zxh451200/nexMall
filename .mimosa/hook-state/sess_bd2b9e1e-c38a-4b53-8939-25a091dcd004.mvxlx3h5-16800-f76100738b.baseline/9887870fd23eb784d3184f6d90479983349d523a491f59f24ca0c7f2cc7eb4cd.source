import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '@/lib/cn'

export interface MenuOption {
  value: string
  label: ReactNode
}

interface MenuSelectProps {
  value: string
  options: ReadonlyArray<MenuOption>
  onChange: (value: string) => void
  ariaLabel: string
  /** 触发器附加内容（图标等），渲染在文字前。 */
  leading?: ReactNode
  className?: string
  align?: 'start' | 'end'
  /** 无边框的纯文字触发器（页头工具条等轻量场景）。 */
  bare?: boolean
}

/**
 * 定制下拉（替代原生 <select> 的浏览器默认面板）：圆角浮层、选中态打勾、
 * 点击外部 / Escape 关闭；键盘聚焦后可用方向键 + Enter（button 原生行为）。
 */
export function MenuSelect({ value, options, onChange, ariaLabel, leading, className, align = 'end', bare = false }: MenuSelectProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const current = options.find((option) => option.value === value) ?? options[0]

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((state) => !state)}
        className={cn(
          'inline-flex w-full items-center gap-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
          bare
            ? 'h-7 justify-end px-1 text-[10px] uppercase tracking-[0.1em] text-muted-foreground hover:text-primary'
            : 'h-11 rounded-full border border-border bg-card px-3.5 text-sm font-medium text-foreground hover:border-primary/50',
        )}
      >
        {leading}
        <span className="min-w-0 flex-1 truncate text-start">{current?.label}</span>
        <ChevronDown
          className={cn('shrink-0 text-muted-foreground transition duration-200', bare ? 'h-3 w-3' : 'h-4 w-4', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={cn(
            'absolute z-50 mt-2 min-w-44 rounded-2xl border border-border bg-card p-1.5 shadow-xl',
            align === 'end' ? 'end-0' : 'start-0',
          )}
        >
          {options.map((option) => {
            const active = option.value === value
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                }}
                className={cn(
                  'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition',
                  active ? 'bg-primary/10 font-medium text-primary' : 'text-foreground hover:bg-muted',
                )}
              >
                <span className="min-w-0 truncate">{option.label}</span>
                {active ? <Check className="h-4 w-4 shrink-0" aria-hidden="true" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

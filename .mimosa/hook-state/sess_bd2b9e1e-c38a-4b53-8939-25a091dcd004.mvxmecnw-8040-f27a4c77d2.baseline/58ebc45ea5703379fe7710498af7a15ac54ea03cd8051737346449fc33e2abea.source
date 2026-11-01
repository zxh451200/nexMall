import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CheckCircle2, X } from 'lucide-react'
import { Link } from 'react-router-dom'

import { t, useI18n } from '@/i18n'

interface ToastAction {
  label: string
  to: string
}

interface ToastOptions {
  action?: ToastAction
  duration?: number
}

interface ToastItem {
  id: number
  message: string
  action?: ToastAction
}

interface ToastContextValue {
  toast: (message: string, options?: ToastOptions) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer) {
      clearTimeout(timer)
      timers.current.delete(id)
    }
    setItems((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (message: string, options?: ToastOptions) => {
      const id = nextId.current
      nextId.current += 1
      setItems((current) => [...current.slice(-2), { id, message, action: options?.action }])
      const timer = setTimeout(() => dismiss(id), options?.duration ?? 4500)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  useEffect(
    () => () => {
      timers.current.forEach((timer) => clearTimeout(timer))
      timers.current.clear()
    },
    [],
  )

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] flex flex-col items-center gap-2 md:inset-x-auto md:bottom-6 md:end-6 md:items-end"
        role="status"
        aria-live="polite"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-2xl border border-border bg-card p-2 ps-4 text-sm shadow-xl animate-in fade-in slide-in-from-bottom-3 duration-300"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <p className="min-w-0 flex-1 py-2 font-medium text-foreground">{item.message}</p>
            {item.action ? (
              <Link
                to={item.action.to}
                onClick={() => dismiss(item.id)}
                className="inline-flex h-11 shrink-0 items-center rounded-xl px-3 text-sm font-semibold text-primary transition hover:bg-primary/10"
              >
                {item.action.label}
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label={t('toast.close')}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext)
  if (!value) throw new Error(t('toast.providerMissing'))
  return value
}

/**
 * Pagination：轻量分页器（页码窗口 + 上一页/下一页）。
 * 纯前端 mock 分页；页码变化由父组件负责滚动回列表顶部。
 */
import { useTranslation } from 'react-i18next'

function pageWindow(page: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const set = new Set<number>([1, total, page, page - 1, page + 1])
  if (page <= 3) [2, 3, 4].forEach((n) => set.add(n))
  if (page >= total - 2) [total - 3, total - 2, total - 1].forEach((n) => set.add(n))
  const nums = [...set].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b)
  const out: (number | '...')[] = []
  let prev = 0
  for (const n of nums) {
    if (n - prev > 1) out.push('...')
    out.push(n)
    prev = n
  }
  return out
}

export function Pagination({
  page,
  total,
  onChange,
}: {
  page: number
  total: number
  onChange: (page: number) => void
}) {
  const { t } = useTranslation()
  if (total <= 1) return null
  const btn =
    'flex min-h-9 min-w-9 items-center justify-center rounded-sm border px-2 text-sm transition disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <nav className="flex flex-wrap items-center justify-center gap-1.5 pt-4" aria-label={t('mallPc.page.aria')}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={`${btn} hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]`}
      >
        {t('mallPc.page.prev')}
      </button>
      {pageWindow(page, total).map((n, i) =>
        n === '...' ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-muted-foreground">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-current={n === page ? 'page' : undefined}
            className={`${btn} ${
              n === page
                ? 'border-[var(--mpc-red)] bg-[var(--mpc-red)] font-semibold text-white'
                : 'hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]'
            }`}
          >
            {n}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={page >= total}
        onClick={() => onChange(page + 1)}
        className={`${btn} hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]`}
      >
        {t('mallPc.page.next')}
      </button>
    </nav>
  )
}

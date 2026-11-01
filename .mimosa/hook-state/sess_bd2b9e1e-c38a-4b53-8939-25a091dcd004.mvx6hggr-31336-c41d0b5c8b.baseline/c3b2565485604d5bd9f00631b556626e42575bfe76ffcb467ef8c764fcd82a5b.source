/**
 * ReviewsPanel：详情弹层「用户评价」页签。
 * 评分总览（平均分 + 星级分布条形图）、标签筛选（全部/好评/带图）、评价列表（点赞 +1、商家追评）。
 * 通过父组件以 key={product.id} 渲染，切换商品时点赞等内部状态自动重置。
 */
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ThumbsUp } from 'lucide-react'
import { REVIEWS_BY_PRODUCT, SPEC_LABEL_KEY, type Product } from '../data'
import { ArtImage } from './ArtImage'

type ReviewFilter = 'all' | 'good' | 'img'

function Stars({ star, className = 'size-3' }: { star: number; className?: string }) {
  return (
    <span className="flex items-center gap-px text-[var(--mpc-gold)]" aria-label={`${star}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={className} fill={i <= star ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9Z" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  )
}

export function ReviewsPanel({ product }: { product: Product }) {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<ReviewFilter>('all')
  const [liked, setLiked] = useState<Record<string, boolean>>({})

  const reviews = REVIEWS_BY_PRODUCT[product.id] ?? []

  const dist = useMemo(() => {
    const counts = [0, 0, 0, 0, 0] // index 0 = 1 星
    for (const r of reviews) counts[r.star - 1] += 1
    const max = Math.max(...counts, 1)
    return counts.map((c, i) => ({ star: i + 1, count: c, pct: Math.round((c / max) * 100) }))
  }, [reviews])

  const shown = useMemo(() => {
    if (filter === 'good') return reviews.filter((r) => r.star >= 4)
    if (filter === 'img') return reviews.filter((r) => r.images.length > 0)
    return reviews
  }, [reviews, filter])

  const filters: { key: ReviewFilter; label: string }[] = [
    { key: 'all', label: t('mallPc.rev.filterAll') },
    { key: 'good', label: t('mallPc.rev.filterGood') },
    { key: 'img', label: t('mallPc.rev.filterImg') },
  ]

  return (
    <div className="flex flex-col gap-5">
      {/* 评分总览 */}
      <div className="flex flex-wrap items-center gap-5 rounded-lg bg-muted/40 p-4">
        <div className="flex flex-col items-center px-2">
          <p className="text-3xl font-bold text-[var(--mpc-red)]">{product.rating.toFixed(1)}</p>
          <Stars star={Math.round(product.rating)} className="size-3.5" />
          <p className="mt-1 text-xs text-muted-foreground">{t('mallPc.rev.avg')}</p>
        </div>
        <div className="min-w-44 flex-1">
          <p className="mb-1.5 text-xs font-medium text-muted-foreground">{t('mallPc.rev.dist')}</p>
          {[...dist].reverse().map(({ star, count, pct }) => (
            <div key={star} className="flex items-center gap-2 py-0.5 text-xs text-muted-foreground">
              <span className="w-6 shrink-0 text-end tabular-nums">{star}{t('mallPc.rev.starUnit')}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div className="mpc-rate-bar h-full rounded-full bg-[var(--mpc-gold)]" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-10 shrink-0 tabular-nums">{count}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 标签筛选 */}
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`min-h-9 rounded-full border px-4 text-sm transition ${
              filter === f.key
                ? 'border-[var(--mpc-red)] bg-[var(--mpc-red-soft)] font-medium text-[var(--mpc-red)]'
                : 'border-border text-muted-foreground hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]'
            }`}
            aria-pressed={filter === f.key}
          >
            {f.label}
          </button>
        ))}
        <span className="ms-auto text-xs text-muted-foreground">{t('mallPc.rev.shown', { count: shown.length })}</span>
      </div>

      {/* 评价列表 */}
      {shown.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">{t('mallPc.rev.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {shown.map((r) => {
            const isLiked = !!liked[r.id]
            return (
              <li key={r.id} className="flex gap-3 border-b border-border/60 pb-4 last:border-none last:pb-0">
                {/* 头像占位：昵称首字 + 调色板渐变 */}
                <div
                  className="flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ background: `linear-gradient(135deg, var(--mpc-art-${product.art}a), var(--mpc-art-${product.art}b))` }}
                  aria-hidden="true"
                >
                  {r.user.slice(0, 1)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="text-sm font-medium">{r.user}</span>
                    <Stars star={r.star} />
                    <span className="ms-auto text-xs text-muted-foreground">{r.time}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {t(SPEC_LABEL_KEY)}：{t(r.spec)}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed">{t(r.contentKey)}</p>

                  {/* 晒单图 */}
                  {r.images.length > 0 && (
                    <div className="mt-2 flex gap-2">
                      {r.images.map((v) => (
                        <ArtImage key={v} product={product} variant={v} className="h-16 w-16 rounded-sm" />
                      ))}
                    </div>
                  )}

                  {/* 商家追评 */}
                  {r.replyKey && (
                    <div className="mt-2 rounded-sm border-s-2 border-[var(--mpc-red)] bg-muted/50 px-3 py-2">
                      <p className="text-xs font-medium text-[var(--mpc-red)]">{t('mallPc.rev.reply')}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{t(r.replyKey)}</p>
                    </div>
                  )}

                  {/* 点赞 */}
                  <button
                    type="button"
                    disabled={isLiked}
                    onClick={() => setLiked((prev) => ({ ...prev, [r.id]: true }))}
                    className={`mt-2 flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-xs transition ${
                      isLiked
                        ? 'border-[var(--mpc-red)] text-[var(--mpc-red)]'
                        : 'border-border text-muted-foreground hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]'
                    } ${isLiked ? 'mpc-liked' : ''}`}
                    aria-label={isLiked ? t('mallPc.rev.liked') : t('mallPc.rev.like')}
                  >
                    <ThumbsUp className="size-3.5" aria-hidden="true" />
                    {r.likes + (isLiked ? 1 : 0)}
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

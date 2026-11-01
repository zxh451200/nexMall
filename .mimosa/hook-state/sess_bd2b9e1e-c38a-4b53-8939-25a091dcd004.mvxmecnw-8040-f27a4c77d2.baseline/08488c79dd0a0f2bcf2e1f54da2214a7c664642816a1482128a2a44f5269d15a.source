// 评价体系共用组件：星级展示、头像占位、评价列表（总览/筛选/点赞）、写评价弹层
import { useMemo, useState } from 'react'
import { Camera, Star, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { fmt, pick, productById, type Review } from './data'
import { reviewsFor, useMall, useZh } from './store'

/** 五星展示 */
export function Stars({ n, size = 'h-3.5 w-3.5' }: { n: number; size?: string }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= n ? 'fill-[var(--mpm-gold)] text-[var(--mpm-gold)]' : 'text-muted-foreground/40'}`}
        />
      ))}
    </span>
  )
}

/** 渐变占位头像（不打码素材，仅渐变 + 首字） */
export function Avatar({ hue, name }: { hue: number; name: string }) {
  return (
    <span
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
      style={{
        background: `linear-gradient(135deg, hsl(${hue} 70% 62%), hsl(${(hue + 50) % 360} 75% 52%))`,
      }}
      aria-hidden
    >
      {name.slice(0, 1)}
    </span>
  )
}

function ReviewItem({ r }: { r: Review }) {
  const { t } = useTranslation()
  const zh = useZh()
  const liked = useMall((s) => s.likedReviewIds.includes(r.id))
  const toggleLike = useMall((s) => s.toggleReviewLike)
  const [pop, setPop] = useState(0)
  const likes = r.likes + (liked ? 1 : 0)

  const onLike = () => {
    toggleLike(r.id)
    setPop((p) => p + 1)
  }

  return (
    <div className="mpm-review-in flex gap-2.5 border-b border-border/60 py-3 last:border-b-0">
      <Avatar hue={r.hue} name={r.user} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold text-foreground">
            {r.user}
            {r.mine && (
              <span className="ms-1 rounded bg-[var(--mpm-red)]/10 px-1 py-px text-[9px] font-medium text-[var(--mpm-red)]">
                {t('mallMp.reviews.mineTag')}
              </span>
            )}
          </span>
          <Stars n={r.star} size="h-3 w-3" />
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground">
          {pick(r.timeAgo, zh)} · {pick(r.spec, zh)}
        </p>
        <p className="mt-1 text-xs leading-5 text-foreground">{pick(r.content, zh)}</p>
        {r.images.length > 0 && (
          <div className="mt-2 flex gap-1.5">
            {r.images.map((g, i) => (
              <span
                key={i}
                className={`relative h-16 w-16 overflow-hidden rounded-lg bg-gradient-to-br ${g}`}
              >
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-40" aria-hidden>
                  <circle cx="70" cy="26" r="22" fill="white" fillOpacity="0.4" />
                  <circle cx="28" cy="76" r="16" fill="white" fillOpacity="0.32" />
                </svg>
              </span>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={onLike}
          className={`mpm-press-sm mt-2 flex min-h-[32px] items-center gap-1 rounded-full border px-3 text-[11px] transition-colors ${
            liked
              ? 'border-[var(--mpm-pink)] bg-[var(--mpm-pink)]/10 text-[var(--mpm-pink)]'
              : 'border-border text-muted-foreground'
          }`}
        >
          <Star
            key={pop}
            className={`mpm-like-pop h-3 w-3 ${liked ? 'fill-[var(--mpm-pink)] text-[var(--mpm-pink)]' : ''}`}
          />
          <span key={`n${pop}`} className="mpm-like-pop tabular-nums">
            {t('mallMp.reviews.likeCount', { n: likes })}
          </span>
        </button>
      </div>
    </div>
  )
}

/** 详情弹层「评价」页签：评分总览 + 标签筛选 + 评价列表 */
export function ReviewSection({ productId }: { productId: string }) {
  const { t } = useTranslation()
  const zh = useZh()
  const myReviews = useMall((s) => s.myReviews)
  const [filter, setFilter] = useState<'all' | 'good' | 'img'>('all')

  const all = useMemo(() => reviewsFor(productId, myReviews), [productId, myReviews])
  const avg = all.length ? all.reduce((s, r) => s + r.star, 0) / all.length : 0
  const dist = [5, 4, 3, 2, 1].map((star) => ({
    star,
    n: all.filter((r) => r.star === star).length,
  }))
  const list = all.filter((r) =>
    filter === 'good' ? r.star >= 4 : filter === 'img' ? r.images.length > 0 : true,
  )

  const filters: { key: 'all' | 'good' | 'img'; label: string }[] = [
    { key: 'all', label: t('mallMp.reviews.filterAll') },
    { key: 'good', label: t('mallMp.reviews.filterGood') },
    { key: 'img', label: t('mallMp.reviews.filterImages') },
  ]

  return (
    <div>
      {/* 评分总览 */}
      <div className="rounded-2xl bg-muted/50 p-3">
        <div className="flex items-end gap-3">
          <div className="text-center">
            <p className="text-3xl font-bold leading-none text-[var(--mpm-red)]">{avg.toFixed(1)}</p>
            <Stars n={Math.round(avg)} size="h-3 w-3" />
            <p className="mt-1 text-[10px] text-muted-foreground">
              {t('mallMp.reviews.basedOn', { n: all.length })}
            </p>
          </div>
          <div className="min-w-0 flex-1 space-y-1 pb-0.5">
            {dist.map(({ star, n }) => {
              const pct = all.length ? Math.round((n / all.length) * 100) : 0
              return (
                <div key={star} className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="w-3 shrink-0 text-end tabular-nums">{star}</span>
                  <Star className="h-2.5 w-2.5 shrink-0 fill-[var(--mpm-gold)] text-[var(--mpm-gold)]" />
                  <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-border">
                    <span
                      className="block h-full rounded-full bg-[var(--mpm-gold)] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="w-7 shrink-0 tabular-nums">{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* 筛选标签 */}
      <div className="mt-3 flex gap-2">
        {filters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`mpm-press-sm min-h-[36px] rounded-full border px-4 text-xs transition-colors ${
              filter === f.key
                ? 'border-[var(--mpm-red)] bg-[var(--mpm-red)]/10 font-semibold text-[var(--mpm-red)]'
                : 'border-border text-muted-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 评价列表 */}
      <div className="mt-1">
        {list.length === 0 ? (
          <p className="py-10 text-center text-xs text-muted-foreground">{t('mallMp.reviews.empty')}</p>
        ) : (
          list.map((r) => <ReviewItem key={r.id} r={r} />)
        )}
      </div>
    </div>
  )
}

/** 写评价弹层（已完成订单 → 评价） */
export function WriteReviewSheet({
  orderId,
  productId,
  onClose,
}: {
  orderId: string
  productId: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const zh = useZh()
  const product = productById(productId)
  const submitReview = useMall((s) => s.submitReview)
  const [star, setStar] = useState(0)
  const [content, setContent] = useState('')
  const [starPop, setStarPop] = useState(0)

  if (!product) return null

  const submit = () => {
    if (star === 0) {
      toast.warning(t('mallMp.write.needStar'))
      return
    }
    if (!content.trim()) {
      toast.warning(t('mallMp.write.needContent'))
      return
    }
    submitReview(orderId, productId, star, content.trim())
    toast.success(t('mallMp.write.submittedToast'))
    onClose()
  }

  return (
    <div className="absolute inset-0 z-50">
      <button type="button" aria-label={t('mallMp.common.close')} onClick={onClose} className="mpm-fade-in absolute inset-0 bg-black/50" />
      <div className="mpm-sheet-up absolute inset-x-0 bottom-0 overflow-hidden rounded-t-2xl bg-background shadow-2xl">
        <div className="flex flex-col">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <p className="text-sm font-bold">{t('mallMp.write.title')}</p>
            <button
              type="button"
              aria-label={t('mallMp.common.close')}
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-full transition-transform active:scale-90"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mpm-no-scrollbar max-h-[64vh] space-y-4 overflow-y-auto overscroll-contain p-4">
            {/* 商品一行 */}
            <div className="flex items-center gap-2">
              <span className={`h-11 w-11 shrink-0 rounded-lg bg-gradient-to-br ${product.gradient}`} />
              <p className="line-clamp-2 min-w-0 flex-1 text-xs">{pick(product.name, zh)}</p>
              <span className="text-xs font-bold text-[var(--mpm-red)]">¥{fmt(product.price)}</span>
            </div>

            {/* 星级点选 */}
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                {t('mallMp.write.scoreLabel')}
              </p>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <button
                    key={i}
                    type="button"
                    aria-label={t('mallMp.write.starAria', { n: i })}
                    onClick={() => {
                      setStar(i)
                      setStarPop((p) => p + 1)
                    }}
                    className="grid h-11 w-11 place-items-center transition-transform active:scale-90"
                  >
                    <Star
                      key={star >= i ? `on${starPop}` : `off${i}`}
                      className={`h-7 w-7 ${i <= star ? 'mpm-star-pop fill-[var(--mpm-gold)] text-[var(--mpm-gold)]' : 'text-muted-foreground/40'}`}
                    />
                  </button>
                ))}
                <span className="ms-1 text-[10px] text-muted-foreground">{t('mallMp.write.starTip')}</span>
              </div>
            </div>

            {/* 文字输入 */}
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                {t('mallMp.write.contentLabel')}
              </p>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={200}
                rows={4}
                placeholder={t('mallMp.write.contentPlaceholder')}
                className="w-full resize-none rounded-xl border bg-background p-3 text-xs outline-none placeholder:text-muted-foreground/60 focus:border-[var(--mpm-red)]"
              />
              <p className="text-end text-[10px] text-muted-foreground tabular-nums">{content.length}/200</p>
            </div>

            {/* 晒图占位（纯展示，点击仅提示） */}
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                {t('mallMp.write.uploadLabel')}
              </p>
              <div className="flex gap-2">
                {[0, 1, 2].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toast.info(t('mallMp.write.uploadDemo'))}
                    className="mpm-press-sm grid h-20 w-20 place-items-center rounded-xl border-2 border-dashed border-border text-muted-foreground"
                  >
                    <Camera className="h-5 w-5" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="shrink-0 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={submit}
              className="mpm-press h-11 w-full rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-sm font-bold text-white shadow"
            >
              {t('mallMp.write.submit')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

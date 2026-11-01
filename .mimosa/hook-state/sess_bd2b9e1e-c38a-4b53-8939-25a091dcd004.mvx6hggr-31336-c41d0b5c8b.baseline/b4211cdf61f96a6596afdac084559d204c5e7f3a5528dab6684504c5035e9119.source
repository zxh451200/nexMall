/**
 * 秒杀楼层：真实走秒的倒计时（到点自动重置到下一个整点循环）、横向滚动商品卡、
 * 「已抢 xx%」进度条进入视口后动画填充。
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { FLASH_IDS, PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { useInView } from './Reveal'
import { ArtImage } from './ArtImage'

function nextHour(): number {
  const d = new Date()
  d.setMinutes(0, 0, 0)
  d.setHours(d.getHours() + 1)
  return d.getTime()
}

function useCountdown() {
  const [target, setTarget] = useState(nextHour)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => {
      const n = Date.now()
      if (n >= target) setTarget(nextHour())
      setNow(n)
    }, 1000)
    return () => clearInterval(timer)
  }, [target])
  const diff = Math.max(0, target - now)
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  const s = Math.floor((diff % 60_000) / 1000)
  return { h, m, s }
}

function Digit({ value }: { value: string }) {
  return <span className="mpc-digit">{value}</span>
}

function TimeBox({ value }: { value: number }) {
  const str = String(value).padStart(2, '0')
  return (
    <span className="inline-flex min-w-6 justify-center rounded bg-black/80 px-1 py-0.5 font-mono text-lg font-bold tabular-nums text-white md:text-xl">
      {str.split('').map((d, i) => (
        <Digit key={`${i}-${d}`} value={d} />
      ))}
    </span>
  )
}

function FlashCard({ id }: { id: string }) {
  const { t } = useTranslation()
  const store = useStore()
  const product = PRODUCT_MAP[id]
  if (!product || !product.flash) return null
  const { ref, inView } = useInView<HTMLDivElement>(0.3)
  const pct = Math.round((product.flash.sold / product.flash.total) * 100)
  const fav = store.favorites.includes(product.id)

  return (
    <div
      ref={ref}
      className="mpc-card w-40 shrink-0 cursor-pointer rounded-lg bg-background p-2.5 md:w-44"
      onClick={() => store.openDetail(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') store.openDetail(product)
      }}
    >
      <div className="relative">
        <ArtImage product={product} className="aspect-square w-full rounded-md" />
        <span className="absolute start-1.5 top-1.5 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">
          {t('mallPc.flash.tag')}
        </span>
      </div>
      <p className="mt-2 line-clamp-1 text-xs">{t(product.nameKey)}</p>
      <p className="mt-1 flex items-baseline gap-1.5">
        <span className="text-base font-bold text-[var(--mpc-red)]">
          <span className="text-[10px]">¥</span>
          {product.flash.price}
        </span>
        <span className="text-[10px] text-muted-foreground line-through">¥{product.price}</span>
      </p>
      {/* 已抢 xx% 进度条 */}
      <div
        className="mpc-progress-track mt-1.5 h-4 overflow-hidden rounded-full bg-[var(--mpc-red-soft)]"
        style={{ '--mpc-progress': `${pct}%` } as CSSProperties}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`mpc-progress-bar h-full rounded-full bg-[var(--mpc-red)] ${inView ? 'is-live' : ''}`} />
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">{t('mallPc.flash.grabbed', { pct })}</p>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          store.addToCart(product.id, 'mallPc.spec.optA', 1)
          store.showToast('mallPc.cart.addSuccess')
        }}
        className="mt-1.5 min-h-8 w-full rounded-full bg-[var(--mpc-red)] text-xs font-medium text-white transition hover:bg-[var(--mpc-red-dark)]"
      >
        {fav ? t('mallPc.card.buyAgain') : t('mallPc.flash.buy')}
      </button>
    </div>
  )
}

export function FlashSale() {
  const { t } = useTranslation()
  const { h, m, s } = useCountdown()

  return (
    <section id="mpc-floor-flash" className="scroll-mt-4">
      <div className="overflow-hidden rounded-lg bg-gradient-to-b from-[var(--mpc-red)] to-[var(--mpc-red-dark)] shadow-md">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 md:px-5">
          <h2 className="text-xl font-bold text-white md:text-2xl">{t('mallPc.flash.title')}</h2>
          <p className="hidden text-xs text-white/85 md:block">{t('mallPc.flash.sub')}</p>
          <div className="ms-auto flex items-center gap-1.5">
            <span className="me-1 text-xs text-white/90">{t('mallPc.flash.endsIn')}</span>
            <TimeBox value={h} />
            <span className="font-bold text-white">:</span>
            <TimeBox value={m} />
            <span className="font-bold text-white">:</span>
            <TimeBox value={s} />
          </div>
        </div>
        <div className="flex gap-2.5 overflow-x-auto px-4 pb-4 pt-1 md:px-5 mpc-no-scrollbar">
          {FLASH_IDS.map((id) => (
            <FlashCard key={id} id={id} />
          ))}
        </div>
      </div>
    </section>
  )
}

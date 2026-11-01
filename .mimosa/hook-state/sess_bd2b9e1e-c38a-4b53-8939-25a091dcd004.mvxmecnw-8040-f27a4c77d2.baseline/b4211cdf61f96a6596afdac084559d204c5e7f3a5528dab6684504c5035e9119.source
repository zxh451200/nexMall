/**
 * 秒杀楼层（京东式）：
 * 楼层标题行——红色竖条 + 「品牌秒杀」大字 + 分割竖线 + 黑底白字时分秒倒计时小方块
 * + 右侧「更多秒杀 >」；主体——左 190px 竖版渐变大卡（大字文案 + 「立即抢购」按钮），
 * 右侧一行 4 个白底商品卡（图、价、进度条「已抢 xx%」），hover 阴影。
 * 倒计时真实走秒（到点自动重置到下一个整点循环）。
 */
import { useEffect, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronRight } from 'lucide-react'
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
    <span className="mpc-timebox font-mono text-sm font-bold">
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

  return (
    <div
      ref={ref}
      className="mpc-card min-w-0 flex-1 cursor-pointer bg-white p-3"
      onClick={() => store.openDetail(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') store.openDetail(product)
      }}
    >
      <ArtImage product={product} className="aspect-square w-full" />
      <p className="mt-2 line-clamp-1 text-xs leading-5">{t(product.nameKey)}</p>
      <p className="mt-0.5 flex items-baseline gap-1.5">
        <span className="text-base font-bold text-[var(--mpc-red)]">
          <span className="text-[10px]">¥</span>
          {product.flash.price}
        </span>
        <span className="text-[10px] text-muted-foreground line-through">¥{product.price}</span>
      </p>
      {/* 已抢 xx% 进度条 */}
      <div
        className="mpc-progress-track mt-1.5 h-3.5 overflow-hidden rounded-full bg-[var(--mpc-red-soft)]"
        style={{ '--mpc-progress': `${pct}%` } as CSSProperties}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={`mpc-progress-bar h-full rounded-full bg-[var(--mpc-red)] ${inView ? 'is-live' : ''}`} />
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">{t('mallPc.flash.grabbed', { pct })}</p>
    </div>
  )
}

export function FlashSale() {
  const { t } = useTranslation()
  const store = useStore()
  const { h, m, s } = useCountdown()

  return (
    <section id="mpc-floor-flash" className="scroll-mt-4">
      {/* 楼层标题行 */}
      <div className="mb-3 flex items-center gap-2.5">
        <span className="h-4 w-1 rounded-sm bg-[var(--mpc-red)]" aria-hidden="true" />
        <h2 className="text-xl font-bold leading-none">{t('mallPc.flash.floorTitle')}</h2>
        <span className="mx-1 h-4 w-px bg-[var(--mpc-line)]" aria-hidden="true" />
        <span className="text-xs text-muted-foreground">{t('mallPc.flash.endsIn')}</span>
        <TimeBox value={h} />
        <span className="font-bold leading-none">:</span>
        <TimeBox value={m} />
        <span className="font-bold leading-none">:</span>
        <TimeBox value={s} />
        <button
          type="button"
          onClick={() => store.showToast('mallPc.toast.demoOnly')}
          className="ms-auto flex items-center gap-0.5 text-xs text-muted-foreground transition-colors hover:text-[var(--mpc-red)]"
        >
          {t('mallPc.flash.more')}
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* 主体：左 190px 竖版大卡 + 右侧 4 张商品卡 */}
      <div className="flex flex-col border border-[var(--mpc-line)] bg-white md:flex-row">
        {/* 左侧竖版大卡（渐变背景 + 大字文案 + 立即抢购） */}
        <div
          className="relative flex shrink-0 flex-col items-start justify-between overflow-hidden p-5 text-white md:w-[190px]"
          style={{ background: 'linear-gradient(160deg, var(--mpc-red) 0%, var(--mpc-red-dark) 70%, #7c0e12 100%)' }}
        >
          <div className="pointer-events-none absolute -end-6 -top-6 size-24 rounded-full bg-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-8 -start-8 size-28 rounded-full bg-white/10" aria-hidden="true" />
          <div className="relative">
            <p className="text-[10px] tracking-widest text-white/70">SECKILL DAY</p>
            <p className="mt-1 text-2xl font-bold leading-tight">{t('mallPc.flash.sideTitle')}</p>
            <p className="mt-1.5 text-xs text-white/85">{t('mallPc.flash.sideSub')}</p>
          </div>
          <button
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className="relative mt-4 bg-white px-5 py-1.5 text-xs font-semibold text-[var(--mpc-red)] transition-transform hover:scale-105"
          >
            {t('mallPc.flash.sideCta')}
          </button>
        </div>

        {/* 右侧商品卡一行 4 张 */}
        <div className="flex min-w-0 flex-1 flex-col sm:flex-row md:divide-x md:divide-[var(--mpc-line)] rtl:md:divide-x-reverse">
          {FLASH_IDS.slice(0, 4).map((id) => (
            <FlashCard key={id} id={id} />
          ))}
        </div>
      </div>
    </section>
  )
}

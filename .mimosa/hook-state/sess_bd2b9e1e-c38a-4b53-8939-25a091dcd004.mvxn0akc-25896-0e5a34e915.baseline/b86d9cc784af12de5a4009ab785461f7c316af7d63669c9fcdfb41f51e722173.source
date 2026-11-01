/**
 * LiveFloor：首页直播楼层。标题装饰线风格与商品楼层一致（FloorTitle）。
 * 4~6 张直播卡横向滑动（mpc-no-scrollbar）：封面渐变 SVG、左上红色 LIVE 徽标闪烁、
 * 主播渐变头像、在线人数缓慢跳动、商品数角标；点击整卡进直播间全屏浮层。
 */
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, Package } from 'lucide-react'
import { LIVE_ROOMS, type LiveRoom } from '../data'
import { useStore } from '../store'
import { FloorTitle } from './Floors'
import { Reveal } from './Reveal'

export function formatViewers(n: number): string {
  return n >= 10000 ? `${(n / 10000).toFixed(1)}w` : n.toLocaleString()
}

/** 直播封面：有真实照片用 <img>，否则回退与 ArtImage 同族的内联 SVG 渐变占位 */
export function LiveCover({ room, className }: { room: LiveRoom; className?: string }) {
  const gid = `mpclg-${room.id}`
  const Icon = room.icon
  if (room.coverPhoto) {
    return (
      <div className={`mpc-art relative overflow-hidden ${className ?? ''}`}>
        <img src={room.coverPhoto} alt="" loading="lazy" decoding="async" className="block h-full w-full object-cover" aria-hidden="true" />
        <span className="mpc-photo-shade pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>
    )
  }
  return (
    <div className={`mpc-art relative overflow-hidden ${className ?? ''}`}>
      <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`var(--mpc-art-${room.coverArt}a)`} />
            <stop offset="100%" stopColor={`var(--mpc-art-${room.coverArt}b)`} />
          </linearGradient>
        </defs>
        <rect width="160" height="100" fill={`url(#${gid})`} />
        <circle cx="126" cy="18" r="26" fill="rgba(255,255,255,0.2)" />
        <circle cx="20" cy="88" r="30" fill="rgba(255,255,255,0.14)" />
        <path d="M0 78 Q 40 64 80 76 T 160 70 V 100 H 0 Z" fill="rgba(255,255,255,0.16)" />
      </svg>
      <Icon className="absolute inset-0 m-auto size-9 text-white/90 drop-shadow" strokeWidth={1.2} aria-hidden="true" />
    </div>
  )
}

function LiveCard({ room, viewers }: { room: LiveRoom; viewers: number }) {
  const { t } = useTranslation()
  const store = useStore()
  return (
    <button
      type="button"
      onClick={() => store.openLive(room.id)}
      className="mpc-card group w-[210px] shrink-0 overflow-hidden bg-white text-start"
      aria-label={t(room.titleKey)}
    >
      <div className="relative">
        <LiveCover room={room} className="aspect-[8/5] w-full" />
        {/* 左上 LIVE 徽标（闪烁） */}
        <span className="mpc-live-badge absolute start-2 top-2 flex items-center gap-1 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-white">
          <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
          LIVE
        </span>
        {/* 在线人数（缓慢跳动） */}
        <span className="absolute bottom-2 start-2 flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[10px] text-white backdrop-blur">
          <Eye className="size-3" aria-hidden="true" />
          <span className="mpc-live-count tabular-nums" key={viewers}>
            {formatViewers(viewers)}
          </span>
          {t('mallPc.live.viewersUnit')}
        </span>
        {/* 商品数角标 */}
        <span className="absolute bottom-2 end-2 flex items-center gap-0.5 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-[var(--mpc-red)]">
          <Package className="size-3" aria-hidden="true" />
          {t('mallPc.live.productCount', { count: room.productIds.length })}
        </span>
      </div>
      <div className="flex items-center gap-2 p-2.5">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ring-white"
          style={{ background: `linear-gradient(135deg, var(--mpc-art-${room.coverArt}a), var(--mpc-art-${room.coverArt}b))` }}
          aria-hidden="true"
        >
          {room.streamer.slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 text-sm font-medium">
            {room.streamer}
            <span className="mpc-live-anchorTag shrink-0">主播</span>
          </span>
          <span className="block truncate text-xs text-muted-foreground">{t(room.titleKey)}</span>
        </span>
      </div>
    </button>
  )
}

export function LiveFloor() {
  const { t } = useTranslation()
  // 在线人数缓慢跳动：每 1.6s 对部分房间随机 ±少额变化
  const [viewers, setViewers] = useState<Record<string, number>>(() =>
    Object.fromEntries(LIVE_ROOMS.map((r) => [r.id, r.viewers])),
  )

  useEffect(() => {
    const timer = setInterval(() => {
      setViewers((prev) => {
        const next = { ...prev }
        for (const r of LIVE_ROOMS) {
          if (Math.random() < 0.6) {
            const delta = (1 + Math.floor(Math.random() * 7)) * (Math.random() < 0.85 ? 1 : -1)
            next[r.id] = Math.max(100, (next[r.id] ?? r.viewers) + delta)
          }
        }
        return next
      })
    }, 1600)
    return () => clearInterval(timer)
  }, [])

  return (
    <Reveal className="scroll-mt-20">
      <section id="mpc-floor-live">
        <FloorTitle titleKey="mallPc.live.floorTitle" subKey="mallPc.live.floorSub" tone={1} />
        <div className="border border-[var(--mpc-line)] bg-white p-3">
          <div className="mpc-no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {LIVE_ROOMS.map((room) => (
              <LiveCard key={room.id} room={room} viewers={viewers[room.id] ?? room.viewers} />
            ))}
          </div>
        </div>
      </section>
    </Reveal>
  )
}

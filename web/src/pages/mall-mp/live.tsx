// 直播间：首页直播楼层（横滑卡）+ 全屏直播间浮层（弹幕/点赞/关注/讲解商品）
import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Heart, Radio, Send, ShoppingBag, UserRound, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LIVE_DANMAKU, LIVE_ROOMS, fmt, pick, productById, type LiveRoom } from './data'
import { useMall, useZh } from './store'

interface DanmakuMsg {
  id: number
  text: string
  hue: number
  self?: boolean
}

interface HeartFly {
  id: number
  x: number
}

/** 首页轮播下方的直播楼层：横滑直播卡 */
export function LiveFloor() {
  const { t } = useTranslation()
  const openLive = useMall((s) => s.openLive)

  return (
    <div className="px-3 pb-1 pt-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-1 text-sm font-semibold text-foreground">
          <Radio className="h-4 w-4 text-[var(--mpm-red)]" />
          {t('mallMp.live.floorTitle')}
        </p>
        <button
          type="button"
          onClick={() => openLive(LIVE_ROOMS[0].id)}
          className="flex items-center text-[11px] text-muted-foreground"
        >
          {t('mallMp.live.floorMore')} <ChevronRight className="h-3 w-3" />
        </button>
      </div>
      <div className="mpm-no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {LIVE_ROOMS.map((room) => (
          <LiveCard key={room.id} room={room} onOpen={() => openLive(room.id)} />
        ))}
      </div>
    </div>
  )
}

function LiveCard({ room, onOpen }: { room: LiveRoom; onOpen: () => void }) {
  const { t } = useTranslation()
  const zh = useZh()
  // 在线人数缓慢跳动
  const [viewers, setViewers] = useState(room.baseViewers)
  useEffect(() => {
    const iv = window.setInterval(() => {
      setViewers((v) => Math.max(room.baseViewers * 0.85, v + Math.floor(Math.random() * 90) - 35))
    }, 2600)
    return () => window.clearInterval(iv)
  }, [room.baseViewers])

  return (
    <button
      type="button"
      onClick={onOpen}
      className="mpm-press-sm relative h-32 w-40 shrink-0 overflow-hidden rounded-xl text-start shadow-sm"
    >
      {/* 封面渐变 + 装饰圆 */}
      <span className={`absolute inset-0 bg-gradient-to-br ${room.cover}`} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-30" aria-hidden>
        <circle cx="80" cy="18" r="26" fill="white" fillOpacity="0.4" />
        <circle cx="14" cy="88" r="20" fill="white" fillOpacity="0.32" />
      </svg>
      {/* LIVE 闪烁徽标 */}
      <span className="mpm-live-blink absolute start-2 top-2 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[9px] font-bold tracking-wider text-white backdrop-blur">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--mpm-pink)]" />
        {t('mallMp.live.liveTag')}
      </span>
      {/* 商品数角标 */}
      <span className="absolute end-2 top-2 flex items-center gap-0.5 rounded-full bg-black/45 px-1.5 py-0.5 text-[9px] text-white backdrop-blur">
        <ShoppingBag className="h-2.5 w-2.5" />
        {t('mallMp.live.goods', { n: room.productIds.length })}
      </span>
      {/* 底部主播信息 */}
      <span className="absolute inset-x-2 bottom-2 flex items-end justify-between gap-1">
        <span className="min-w-0">
          <span className="flex items-center gap-1">
            <span
              className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/70 text-[9px] font-bold text-white"
              style={{ background: `linear-gradient(135deg, hsl(${room.hue} 70% 60%), hsl(${(room.hue + 50) % 360} 75% 50%))` }}
              aria-hidden
            >
              {room.anchor.slice(-1)}
            </span>
            <span className="truncate text-[10px] font-semibold text-white drop-shadow">
              {room.anchor}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-[9px] text-white/85 drop-shadow">
            {pick(room.title, zh)}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-black/40 px-1.5 py-0.5 text-[9px] tabular-nums text-white backdrop-blur">
          {viewers.toLocaleString()}
        </span>
      </span>
    </button>
  )
}

/** 全屏直播间浮层：模拟画面 + 弹幕 + 点赞 + 关注 + 讲解商品轮换 */
export function LiveRoomOverlay({ roomId }: { roomId: string }) {
  const { t } = useTranslation()
  const zh = useZh()
  const room = LIVE_ROOMS.find((r) => r.id === roomId)
  const closeLive = useMall((s) => s.closeLive)
  const openDetail = useMall((s) => s.openDetail)
  const followed = useMall((s) => s.followedLives.includes(roomId))
  const toggleFollowLive = useMall((s) => s.toggleFollowLive)
  const [viewers, setViewers] = useState(room?.baseViewers ?? 0)
  const [danmaku, setDanmaku] = useState<DanmakuMsg[]>([])
  const [input, setInput] = useState('')
  const [hearts, setHearts] = useState<HeartFly[]>([])
  const [presentIdx, setPresentIdx] = useState(0)
  const danmakuBoxRef = useRef<HTMLDivElement>(null)
  const idRef = useRef(1)

  // 弹幕：3s 自动来一条 + 滚到底部
  useEffect(() => {
    const iv = window.setInterval(() => {
      const msg = LIVE_DANMAKU[Math.floor(Math.random() * LIVE_DANMAKU.length)]
      setDanmaku((d) =>
        [
          ...d.slice(-29),
          { id: idRef.current++, text: pick(msg, zh), hue: Math.floor(Math.random() * 360) },
        ],
      )
    }, 3000)
    return () => window.clearInterval(iv)
  }, [zh])

  useEffect(() => {
    const el = danmakuBoxRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [danmaku])

  // 在线人数缓慢跳动
  useEffect(() => {
    if (!room) return
    const iv = window.setInterval(() => {
      setViewers((v) => Math.max(room.baseViewers * 0.85, v + Math.floor(Math.random() * 90) - 35))
    }, 2600)
    return () => window.clearInterval(iv)
  }, [room])

  // 讲解商品每 8s 轮换
  useEffect(() => {
    if (!room) return
    const iv = window.setInterval(() => {
      setPresentIdx((i) => (i + 1) % room.productIds.length)
    }, 8000)
    return () => window.clearInterval(iv)
  }, [room])

  if (!room) return null
  const curProduct = productById(room.productIds[presentIdx] ?? room.productIds[0])

  const sendDanmaku = () => {
    const text = input.trim()
    if (!text) return
    setDanmaku((d) => [...d.slice(-29), { id: idRef.current++, text, hue: 348, self: true }])
    setInput('')
  }

  const like = () => {
    const id = Date.now() + Math.random()
    setHearts((h) => [...h.slice(-11), { id, x: Math.floor(Math.random() * 44) - 22 }])
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 1400)
  }

  const onFollow = () => {
    const r = toggleFollowLive(room.id)
    toast.success(r === 'follow' ? t('mallMp.live.followedToast', { name: room.anchor }) : t('mallMp.live.unfollowedToast', { name: room.anchor }))
  }

  const openCurProduct = () => {
    if (!curProduct) return
    closeLive() // 直播间关闭，商品详情弹层在前台打开
    openDetail(curProduct.id)
  }

  return (
    <div className="mpm-fade-in absolute inset-0 z-40 flex flex-col bg-zinc-950 text-white">
      {/* 模拟画面：渐变 + SVG 呼吸光斑 */}
      <div className={`absolute inset-0 bg-gradient-to-br ${room.cover} opacity-90`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mpm-breath absolute inset-0 h-full w-full opacity-70" aria-hidden>
          <circle cx="72" cy="26" r="26" fill="white" fillOpacity="0.35" />
        </svg>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mpm-breath-slow absolute inset-0 h-full w-full opacity-50" aria-hidden>
          <circle cx="22" cy="74" r="30" fill="white" fillOpacity="0.3" />
          <circle cx="84" cy="82" r="16" fill="white" fillOpacity="0.28" />
        </svg>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full opacity-25" aria-hidden>
          <circle cx="50" cy="48" r="20" fill="white" fillOpacity="0.3" />
        </svg>
      </div>

      {/* 顶部：关闭 + 主播信息 + 关注 + 人数 */}
      <div className="relative z-10 flex items-center gap-2 bg-gradient-to-b from-black/45 to-transparent p-3 pb-6">
        <button
          type="button"
          aria-label={t('mallMp.common.close')}
          onClick={closeLive}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/40 backdrop-blur transition-transform active:scale-90"
        >
          <X className="h-4 w-4" />
        </button>
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-white/70 text-xs font-bold"
          style={{ background: `linear-gradient(135deg, hsl(${room.hue} 70% 60%), hsl(${(room.hue + 50) % 360} 75% 50%))` }}
          aria-hidden
        >
          {room.anchor.slice(-1)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold drop-shadow">{room.anchor}</p>
          <p className="truncate text-[10px] text-white/85 drop-shadow">
            {t('mallMp.live.viewers', { n: viewers.toLocaleString() })}
          </p>
        </div>
        <button
          type="button"
          onClick={onFollow}
          className={`mpm-press flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] font-bold backdrop-blur transition-colors ${
            followed ? 'bg-white/25 text-white' : 'bg-[var(--mpm-red)] text-white shadow'
          }`}
        >
          {followed ? (
            t('mallMp.live.followed')
          ) : (
            <>
              <UserRound className="h-3 w-3" />
              {t('mallMp.live.follow')}
            </>
          )}
        </button>
      </div>

      <p className="relative z-10 -mt-2 px-4 text-xs font-semibold text-white drop-shadow md:text-sm">
        {pick(room.title, zh)}
      </p>

      <div className="flex-1" />

      {/* 弹幕区（自下而上滚动） */}
      <div
        ref={danmakuBoxRef}
        className="mpm-no-scrollbar relative z-10 mx-3 max-h-40 min-h-24 space-y-1.5 overflow-y-auto overscroll-contain"
      >
        {danmaku.map((m) => (
          <p
            key={m.id}
            className={`mpm-danmaku-in w-fit max-w-[85%] rounded-2xl px-2.5 py-1 text-[11px] leading-4 backdrop-blur ${
              m.self ? 'font-semibold' : ''
            }`}
            style={{
              background: m.self ? 'var(--mpm-red)' : 'rgba(0,0,0,0.35)',
              color: m.self ? '#fff' : `hsl(${m.hue} 85% 85%)`,
            }}
          >
            {m.text}
          </p>
        ))}
      </div>

      {/* 底部：讲解商品卡 + 弹幕输入 + 点赞 */}
      <div className="relative z-10 flex items-end gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {/* 讲解中商品卡（轮换） */}
        {curProduct && (
          <button
            key={curProduct.id}
            type="button"
            onClick={openCurProduct}
            className="mpm-present-in mpm-press-sm flex w-36 shrink-0 items-center gap-2 rounded-xl bg-black/55 p-1.5 text-start backdrop-blur"
          >
            <span className={`relative h-10 w-10 shrink-0 rounded-lg bg-gradient-to-br ${curProduct.gradient}`}>
              <span className="absolute inset-x-0 bottom-0 rounded-b-lg bg-[var(--mpm-red)]/90 py-px text-center text-[8px] font-bold text-white">
                {t('mallMp.live.presenting')}
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[10px] leading-[14px] text-white/90">
                {pick(curProduct.name, zh)}
              </span>
              <span className="mt-0.5 block text-xs font-bold text-[var(--mpm-gold)]">
                ¥{fmt(curProduct.price)}
              </span>
            </span>
          </button>
        )}

        {/* 弹幕输入 */}
        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-full bg-black/45 px-3 py-2 backdrop-blur">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') sendDanmaku()
            }}
            maxLength={40}
            placeholder={t('mallMp.live.placeholder')}
            className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-white/50"
          />
          <button
            type="button"
            aria-label={t('mallMp.live.send')}
            onClick={sendDanmaku}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/20 transition-transform active:scale-90"
          >
            <Send className="h-3 w-3" />
          </button>
        </div>

        {/* 点赞（连续点击飘心） */}
        <div className="relative">
          <button
            type="button"
            aria-label={t('mallMp.live.like')}
            onClick={like}
            className="mpm-press grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/45 backdrop-blur transition-transform active:scale-75"
          >
            <Heart className="h-5 w-5 fill-[var(--mpm-pink)] text-[var(--mpm-pink)]" />
          </button>
          {hearts.map((h) => (
            <Heart
              key={h.id}
              className="mpm-heart-fly pointer-events-none absolute bottom-2 start-2.5 h-4 w-4 fill-[var(--mpm-pink)] text-[var(--mpm-pink)]"
              style={{ ['--fly-x' as string]: `${h.x}px` }}
              aria-hidden
            />
          ))}
        </div>
      </div>
    </div>
  )
}

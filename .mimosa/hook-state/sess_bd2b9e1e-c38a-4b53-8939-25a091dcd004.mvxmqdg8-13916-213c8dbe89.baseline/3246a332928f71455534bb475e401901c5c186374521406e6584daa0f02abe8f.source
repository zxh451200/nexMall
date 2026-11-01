/**
 * LiveRoom：直播间全屏浮层（z-[55]，详情弹层 z-[60] 可叠加其上）。
 * 视频区用渐变 + SVG 呼吸光斑占位；顶部主播信息 + 关注（持久化 store）；
 * 右侧点赞飘心动画；底部弹幕区（3s 一条自动生成、可发送自己的弹幕并置顶显示）；
 * 左下讲解中商品卡轮换，「去抢购」打开该商品详情弹层。关闭回到页面。
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Heart, Package, Pin, Send, ShoppingBag } from 'lucide-react'
import { LIVE_CHAT_USERS, LIVE_DM_KEYS, LIVE_MAP, PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'
import { formatSales } from './ProductCard'
import { formatViewers } from './LiveFloor'

interface DmItem {
  id: number
  user: string
  text: string
  color: number // --mpc-dm-N 编号
  mine?: boolean
}

interface HeartItem {
  id: number
  dx: number // 水平漂移 px
  scale: number
}

const DM_COLORS = [1, 2, 3, 4, 5, 6]

let dmSeq = 0
let heartSeq = 0

function randomDm(): DmItem {
  return {
    id: ++dmSeq,
    user: LIVE_CHAT_USERS[Math.floor(Math.random() * LIVE_CHAT_USERS.length)]!,
    text: LIVE_DM_KEYS[Math.floor(Math.random() * LIVE_DM_KEYS.length)]!,
    color: DM_COLORS[Math.floor(Math.random() * DM_COLORS.length)]!,
  }
}

export function LiveRoom() {
  const { t } = useTranslation()
  const store = useStore()
  const room = store.liveRoomId ? LIVE_MAP[store.liveRoomId] : undefined

  const [viewers, setViewers] = useState(0)
  const [likes, setLikes] = useState(0)
  const [hearts, setHearts] = useState<HeartItem[]>([])
  const [dms, setDms] = useState<DmItem[]>([])
  const [pinned, setPinned] = useState<DmItem | null>(null)
  const [draft, setDraft] = useState('')
  const [presenterIdx, setPresenterIdx] = useState(0)
  const heartTimers = useRef<ReturnType<typeof setTimeout>[]>([])

  // 每次进入直播间重置内部状态
  useEffect(() => {
    if (!room) return
    setViewers(room.viewers)
    setLikes(room.likes)
    setHearts([])
    setDms([randomDm(), randomDm(), randomDm(), randomDm(), randomDm()])
    setPinned(null)
    setDraft('')
    setPresenterIdx(0)
  }, [room])

  useEffect(() => {
    if (!room) return
    const pending = heartTimers.current
    return () => {
      pending.forEach(clearTimeout)
      heartTimers.current = []
    }
  }, [room])

  // 直播间各种节奏：在线人数跳动 / 弹幕 3s 一条 / 讲解商品 8s 轮换
  useEffect(() => {
    if (!room) return
    const viewerTimer = setInterval(() => {
      setViewers((v) => Math.max(100, v + (1 + Math.floor(Math.random() * 7)) * (Math.random() < 0.85 ? 1 : -1)))
    }, 1600)
    const dmTimer = setInterval(() => {
      // 详情弹层打开（去抢购查看中）时暂停自动弹幕，避免弹层后持续刷动
      if (!store.detail) setDms((prev) => [...prev.slice(-30), randomDm()])
    }, 3000)
    const presenterTimer = setInterval(() => {
      setPresenterIdx((i) => (i + 1) % room.productIds.length)
    }, 8000)
    return () => {
      clearInterval(viewerTimer)
      clearInterval(dmTimer)
      clearInterval(presenterTimer)
    }
  }, [room, store.detail])

  useEffect(() => {
    if (!room) return
    const onKey = (e: KeyboardEvent) => {
      // 详情弹层等上层浮层打开时不抢占 ESC
      if (store.detail || store.plusOpen) return
      if (e.key === 'Escape') store.closeLive()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [room, store])

  if (!room) return null

  const products = room.productIds.map((id) => PRODUCT_MAP[id]).filter(Boolean)
  const presenter = products[presenterIdx % Math.max(1, products.length)]
  const following = store.followedStreamers.includes(room.id)

  const sendHearts = (n: number) => {
    setLikes((v) => v + n)
    const spawned: HeartItem[] = Array.from({ length: n }, () => ({
      id: ++heartSeq,
      dx: Math.round((Math.random() - 0.5) * 90),
      scale: 0.8 + Math.random() * 0.7,
    }))
    setHearts((prev) => {
      const next = [...prev, ...spawned]
      // 防止连点无限堆积：最多同时保留 26 个
      return next.slice(-26)
    })
    for (const h of spawned) {
      heartTimers.current.push(
        setTimeout(() => setHearts((prev) => prev.filter((x) => x.id !== h.id)), 1500),
      )
    }
  }

  const sendDm = () => {
    const text = draft.trim()
    if (!text) return
    const mine: DmItem = { id: ++dmSeq, user: t('mallPc.live.me'), text, color: 1, mine: true }
    setDms((prev) => [...prev.slice(-30), mine])
    setPinned(mine) // 自己的弹幕置顶显示
    setDraft('')
  }

  return (
    <div className="mpc-overlay fixed inset-0 z-[55] flex flex-col bg-black text-white" role="dialog" aria-modal="true" aria-label={t(room.titleKey)}>
      {/* 视频区：渐变 + 直播封面照片（弱化打底）+ SVG 呼吸光斑占位 */}
      <div
        className="relative flex-1 overflow-hidden"
        style={{ background: `linear-gradient(150deg, var(--mpc-art-${room.coverArt}a) 0%, var(--mpc-art-${room.coverArt}b) 60%, #101014 100%)` }}
      >
        {room.coverPhoto && (
          <img src={room.coverPhoto} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-35" aria-hidden="true" />
        )}
        <span className="mpc-live-blob left-[8%] top-[12%] size-64" aria-hidden="true" />
        <span className="mpc-live-blob right-[6%] top-[30%] size-80 [animation-delay:-2.6s]" aria-hidden="true" />
        <span className="mpc-live-blob bottom-[18%] left-[30%] size-72 [animation-delay:-5.1s]" aria-hidden="true" />
        <svg viewBox="0 0 400 300" className="pointer-events-none absolute inset-0 h-full w-full opacity-20" aria-hidden="true">
          <circle cx="200" cy="140" r="86" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1" />
          <circle cx="200" cy="140" r="120" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" />
          <path d="M0 240 Q 100 214 200 232 T 400 224" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
        </svg>
        <div className="pointer-events-none absolute inset-0 m-auto flex size-24 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm">
          <room.icon className="size-12 text-white/80" strokeWidth={1} aria-hidden="true" />
        </div>

        {/* 顶部主播信息 + 关注 + 关闭 */}
        <header className="absolute inset-x-0 top-0 z-20 flex items-center gap-3 bg-gradient-to-b from-black/65 to-transparent px-4 pb-8 pt-3">
          <button
            type="button"
            onClick={store.closeLive}
            aria-label={t('mallPc.live.close')}
            className="flex size-10 items-center justify-center rounded-full bg-black/40 backdrop-blur transition hover:bg-black/60"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-2 ring-white/70"
            style={{ background: `linear-gradient(135deg, var(--mpc-art-${room.coverArt}a), var(--mpc-art-${room.coverArt}b))` }}
            aria-hidden="true"
          >
            {room.streamer.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              {room.streamer}
              <span className="mpc-live-anchorTag shrink-0">主播</span>
            </span>
            <span className="block truncate text-xs text-white/70">
              {formatViewers(viewers)} {t('mallPc.live.viewersUnit')} · {t(room.titleKey)}
            </span>
          </span>
          <button
            type="button"
            onClick={() => store.toggleFollowStreamer(room.id)}
            className={`flex min-h-10 items-center gap-1 rounded-full px-4 text-xs font-semibold transition ${
              following ? 'bg-white/15 text-white/80' : 'bg-[var(--mpc-red)] text-white hover:bg-[var(--mpc-red-dark)]'
            }`}
          >
            {following ? t('mallPc.live.followed') : t('mallPc.live.follow')}
          </button>
        </header>

        {/* 右侧点赞飘心 */}
        <div className="pointer-events-none absolute bottom-24 end-4 z-20 flex flex-col items-center">
          <span className="relative h-44 w-10">
            {hearts.map((h) => (
              <Heart
                key={h.id}
                className="mpc-heart absolute bottom-0 end-0 size-5 text-[var(--mpc-heart)]"
                style={
                  {
                    '--hx': `${h.dx}px`,
                    transform: `scale(${h.scale})`,
                    fill: 'currentColor',
                  } as CSSProperties
                }
                aria-hidden="true"
              />
            ))}
          </span>
          <span className="mt-1 flex items-center gap-1 text-xs tabular-nums text-white/80">
            <Heart className="size-3.5 fill-current" aria-hidden="true" />
            {formatViewers(likes)}
          </span>
        </div>
        <button
          type="button"
          onClick={() => sendHearts(1 + (Math.random() < 0.35 ? 1 : 0) + (Math.random() < 0.15 ? 1 : 0))}
          className="absolute bottom-24 end-4 z-30 flex size-12 items-center justify-center rounded-full bg-white/15 backdrop-blur transition hover:scale-110 active:scale-95"
          aria-label={t('mallPc.live.like')}
        >
          <Heart className="size-6 fill-current text-[var(--mpc-heart)]" aria-hidden="true" />
        </button>

        {/* 底部：讲解中商品卡 + 弹幕区 */}
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-end gap-3 p-4 pb-3 pe-20">
          {presenter && (
            <div className="w-44 shrink-0 overflow-hidden rounded-lg bg-black/55 backdrop-blur sm:w-56">
              <div className="flex gap-2 p-2">
                <ArtImage product={presenter} className="size-14 shrink-0 rounded-md" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-[10px] font-semibold text-[var(--mpc-gold)]">
                    <ShoppingBag className="size-3" aria-hidden="true" />
                    {t('mallPc.live.presenter')}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-xs leading-snug">{t(presenter.nameKey)}</p>
                  <p className="mt-0.5 text-sm font-bold text-white">
                    <span className="text-[10px]">¥</span>
                    {presenter.flash ? presenter.flash.price : presenter.price}
                    <span className="ms-1 text-[10px] font-normal text-white/60">{t('mallPc.card.sold', { sold: formatSales(presenter.sales) })}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => store.openDetail(presenter)}
                className="flex min-h-9 w-full items-center justify-center gap-1 bg-[var(--mpc-red)] text-xs font-semibold transition hover:bg-[var(--mpc-red-dark)]"
              >
                <ShoppingBag className="size-3.5" aria-hidden="true" />
                {t('mallPc.live.buyNow')}
              </button>
            </div>
          )}

          <div className="mpc-no-scrollbar flex h-36 min-w-0 flex-1 flex-col justify-end overflow-hidden">
            {/* 自己的弹幕置顶显示 */}
            {pinned && (
              <p className="mpc-dm-in mb-1.5 flex w-fit items-center gap-1 rounded-full bg-[var(--mpc-gold)] px-2.5 py-1 text-xs font-medium text-[#3a2c11] shadow">
                <Pin className="size-3" aria-hidden="true" />
                {pinned.text}
              </p>
            )}
            <ul className="flex flex-col justify-end gap-1 overflow-hidden">
              {dms.slice(-7).map((d) => (
                <li key={d.id} className="mpc-dm-in w-fit max-w-full">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 text-xs backdrop-blur"
                    style={{ color: `var(--mpc-dm-${d.color})` }}
                  >
                    <span className="font-medium opacity-80">{d.user}</span>
                    {t(d.text)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 底部输入栏 */}
      <footer className="flex items-center gap-2 bg-black/85 px-4 py-3">
        <Package className="hidden size-4 text-white/40 sm:block" aria-hidden="true" />
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') sendDm()
          }}
          placeholder={t('mallPc.live.dmPlaceholder')}
          aria-label={t('mallPc.live.dmPlaceholder')}
          className="min-h-10 flex-1 rounded-full border border-white/15 bg-white/10 px-4 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-white/40"
        />
        <button
          type="button"
          onClick={sendDm}
          className="flex min-h-10 items-center gap-1 rounded-full bg-[var(--mpc-red)] px-4 text-sm font-semibold transition hover:bg-[var(--mpc-red-dark)]"
        >
          <Send className="size-3.5" aria-hidden="true" />
          {t('mallPc.live.send')}
        </button>
      </footer>
    </div>
  )
}

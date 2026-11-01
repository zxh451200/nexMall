/**
 * 主体四迷你卡行（京东首屏中部式，秒杀楼层之前）：
 * 四张卡都是「整卡铺图 + 文字浮层」的促销海报形态，内容区等高、零空白：
 * 品牌新品（整卡商品照 + 大牌上新角标 + 白底 checklist 浮层 + 右下商品缩略）/
 * 星选直播（整卡直播封面 + LIVE 角标 + 主播信息条 + 悬浮商品小卡）/
 * 品牌秒杀（左右两个商品位：大图在上、价格在下 + 整点开抢橙标）/
 * 9.9 包邮（整卡商品照 + 双角标）。
 * 每卡顶部标题 + 右侧「抢先体验 >」小链接。
 */
import { useTranslation } from 'react-i18next'
import { Check, Eye } from 'lucide-react'
import { LIVE_MAP, PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'
import { LiveCover, formatViewers } from './LiveFloor'

/** 内容区统一高度：四卡视觉对齐 */
const POSTER = 'h-[168px]'

function CardShell({
  titleKey,
  onMore,
  children,
}: {
  titleKey: string
  onMore: () => void
  children: React.ReactNode
}) {
  const { t } = useTranslation()
  return (
    <div className="mpc-card flex flex-col overflow-hidden rounded-sm border border-[var(--mpc-line)] bg-white">
      <div className="flex items-center justify-between px-3 pt-2.5 pb-2">
        <h3 className="text-sm font-semibold">{t(titleKey)}</h3>
        <button type="button" onClick={onMore} className="text-xs text-muted-foreground transition-colors hover:text-[var(--mpc-red)]">
          {t('mallPc.mini.more')} ›
        </button>
      </div>
      {children}
    </div>
  )
}

export function MiniCards() {
  const { t } = useTranslation()
  const store = useStore()

  const pNew = PRODUCT_MAP['p02']
  const pShip = PRODUCT_MAP['p12']
  const pFlashA = PRODUCT_MAP['p13']
  const pFlashB = PRODUCT_MAP['p09']
  const live = LIVE_MAP['lv1']

  return (
    <section aria-label={t('mallPc.mini.label')}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* 1. 品牌新品：整卡商品照 + checklist 浮层 + 右下商品缩略 */}
        <CardShell titleKey="mallPc.mini.new" onMore={() => pNew && store.openDetail(pNew)}>
          {pNew && (
            <button
              type="button"
              onClick={() => store.openDetail(pNew)}
              className={`relative block w-full overflow-hidden text-start ${POSTER}`}
              aria-label={t(pNew.nameKey)}
            >
              <ArtImage product={pNew} className="h-full w-full" />
              <span className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-black/25" aria-hidden="true" />
              <span className="absolute start-2 top-2 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                {t('mallPc.mini.newBadge')}
              </span>
              <span className="absolute start-2 top-9 flex flex-col items-start gap-1">
                {['mallPc.mini.check1', 'mallPc.mini.check2', 'mallPc.mini.check3'].map((k) => (
                  <span key={k} className="flex items-center gap-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] text-foreground backdrop-blur">
                    <span className="flex size-3 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]">
                      <Check className="size-2" aria-hidden="true" />
                    </span>
                    {t(k)}
                  </span>
                ))}
              </span>
              <span className="absolute bottom-2 end-2 w-14 overflow-hidden rounded-sm ring-1 ring-white/70">
                <ArtImage product={pNew} className="aspect-square w-full" />
              </span>
            </button>
          )}
        </CardShell>

        {/* 2. 星选直播：整卡直播封面 + LIVE 角标 + 主播信息条 + 悬浮商品小卡 */}
        <CardShell titleKey="mallPc.mini.live" onMore={() => store.openLive('lv1')}>
          <button
            type="button"
            onClick={() => store.openLive('lv1')}
            className={`relative block w-full overflow-hidden text-start ${POSTER}`}
            aria-label={live ? t('mallPc.live.r1') : undefined}
          >
            {live && <LiveCover room={live} className="h-full w-full" />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/20" aria-hidden="true" />
            <span className="mpc-live-badge absolute start-2 top-2 flex items-center gap-1 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[9px] font-black tracking-wider text-white">
              <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
              LIVE
            </span>
            {live && (
              <span className="absolute bottom-7 start-2 rounded-full bg-black/45 px-2 py-0.5 text-[10px] text-white backdrop-blur">
                {t('mallPc.live.r1').slice(0, 8)} · {live.streamer}
              </span>
            )}
            {live && (
              <span className="absolute bottom-2 start-2 flex items-center gap-1 text-[10px] text-white/90">
                <Eye className="size-3" aria-hidden="true" />
                <span className="tabular-nums">{formatViewers(live.viewers)}</span>
                {t('mallPc.live.viewersUnit')}
              </span>
            )}
            {live && live.productIds[0] && PRODUCT_MAP[live.productIds[0]] && (
              <span className="absolute bottom-2 end-2 w-12 overflow-hidden rounded-sm ring-1 ring-white/70">
                <ArtImage product={PRODUCT_MAP[live.productIds[0]]} className="aspect-square w-full" />
              </span>
            )}
            <span className="absolute bottom-1.5 end-16 rounded-sm bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-[var(--mpc-red)]">
              ¥{live && live.productIds[0] && PRODUCT_MAP[live.productIds[0]] ? PRODUCT_MAP[live.productIds[0]].price : '9.9'}
            </span>
          </button>
        </CardShell>

        {/* 3. 品牌秒杀：左右两个商品位（大图在上 + 价格在下），整点开抢橙标压首图 */}
        <CardShell titleKey="mallPc.mini.flash" onMore={() => store.showToast('mallPc.toast.demoOnly')}>
          <div className={`flex w-full gap-1.5 ${POSTER}`}>
            {[pFlashA, pFlashB].map(
              (p, i) =>
                p?.flash && (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => store.openDetail(p)}
                    className="relative min-w-0 flex-1 overflow-hidden rounded-sm border border-[var(--mpc-line)] bg-white text-start"
                    aria-label={t(p.nameKey)}
                  >
                    <span className="relative block h-[104px] w-full overflow-hidden">
                      <ArtImage product={p} className="h-full w-full" />
                      {i === 0 && (
                        <span className="absolute start-1 top-1 rounded-sm bg-[#fff4e3] px-1.5 py-0.5 text-[9px] font-bold text-[#b26a00]">
                          {t('mallPc.mini.flashChip')}
                        </span>
                      )}
                    </span>
                    <span className="block px-1.5 pb-1.5 pt-1">
                      <span className="block text-sm font-bold leading-4 text-[var(--mpc-red)]">
                        <span className="text-[10px]">¥</span>
                        {p.flash.price}
                      </span>
                      <span className="block text-[10px] text-muted-foreground line-through">¥{p.price}</span>
                    </span>
                  </button>
                ),
            )}
          </div>
        </CardShell>

        {/* 4. 9.9 包邮：整卡商品照 + 双角标 */}
        <CardShell titleKey="mallPc.mini.ship" onMore={() => pShip && store.openDetail(pShip)}>
          {pShip && (
            <button
              type="button"
              onClick={() => store.openDetail(pShip)}
              className={`relative block w-full overflow-hidden text-start ${POSTER}`}
              aria-label={t(pShip.nameKey)}
            >
              <ArtImage product={pShip} className="h-full w-full" />
              <span className="absolute bottom-2 start-2 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                ¥9.9 {t('mallPc.mini.shipTag')}
              </span>
              <span className="absolute end-2 top-2 rounded-sm bg-[#fff4e3] px-1.5 py-0.5 text-[10px] font-bold text-[#b26a00]">
                {t('mallPc.mini.oneYuan')}
              </span>
            </button>
          )}
        </CardShell>
      </div>
    </section>
  )
}

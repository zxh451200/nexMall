/**
 * 主体四迷你卡行（京东首屏中部式，秒杀楼层之前）：
 * 品牌新品（3 条红勾 checklist + 右下商品图）/ 星选直播（渐变封面 + 主播名 + 直播享好价）/
 * 品牌秒杀（倒计时 chip + 两列秒杀价）/ 9.9 包邮（商品图 + 价格角标）。
 * 每卡顶部标题 + 右侧「抢先体验 >」小链接。
 */
import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react'
import { LIVE_MAP, PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'
import { LiveCover } from './LiveFloor'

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
    <div className="mpc-card flex flex-col rounded-sm border border-[var(--mpc-line)] bg-white p-3">
      <div className="mb-2 flex items-center justify-between">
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

  return (
    <section aria-label={t('mallPc.mini.label')}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {/* 1. 品牌新品 */}
        <CardShell titleKey="mallPc.mini.new" onMore={() => pNew && store.openDetail(pNew)}>
          <div className="relative flex flex-1 flex-col justify-center gap-1.5 pb-2">
            {['mallPc.mini.check1', 'mallPc.mini.check2', 'mallPc.mini.check3'].map((k) => (
              <p key={k} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="flex size-4 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]">
                  <Check className="size-2.5" aria-hidden="true" />
                </span>
                {t(k)}
              </p>
            ))}
            {pNew && (
              <button type="button" onClick={() => store.openDetail(pNew)} className="absolute bottom-0 end-0 w-20" aria-label={t(pNew.nameKey)}>
                <ArtImage product={pNew} className="aspect-square w-full" />
              </button>
            )}
          </div>
        </CardShell>

        {/* 2. 星选直播（真实照片封面） */}
        <CardShell titleKey="mallPc.mini.live" onMore={() => store.openLive('lv1')}>
          <button type="button" onClick={() => store.openLive('lv1')} className="relative flex-1 overflow-hidden rounded-sm text-start">
            {LIVE_MAP['lv1'] && <LiveCover room={LIVE_MAP['lv1']} className="h-[104px] w-full" />}
            <span className="mpc-live-badge absolute start-1.5 top-1.5 flex items-center gap-1 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[9px] font-black tracking-wider text-white">
              <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
              LIVE
            </span>
            <span className="absolute bottom-1.5 start-1.5 rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-white backdrop-blur">
              {t('mallPc.live.r1').slice(0, 10)} · {LIVE_MAP['lv1']?.streamer}
            </span>
          </button>
          <p className="mt-1.5 text-xs font-semibold text-[var(--mpc-red)]">{t('mallPc.mini.liveTip')}</p>
        </CardShell>

        {/* 3. 品牌秒杀 */}
        <CardShell titleKey="mallPc.mini.flash" onMore={() => store.showToast('mallPc.toast.demoOnly')}>
          <div className="flex flex-1 flex-col justify-center gap-2">
            <span className="inline-flex w-fit items-center gap-1 rounded-sm bg-[#fff4e3] px-2 py-0.5 text-[10px] font-semibold text-[#b26a00]">
              {t('mallPc.mini.flashChip')}
            </span>
            {[pFlashA, pFlashB].map(
              (p) =>
                p?.flash && (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => store.openDetail(p)}
                    className="flex items-center gap-2 text-start"
                  >
                    <ArtImage product={p} className="size-9 shrink-0 rounded-sm" />
                    <span className="min-w-0">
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

        {/* 4. 9.9 包邮 */}
        <CardShell titleKey="mallPc.mini.ship" onMore={() => pShip && store.openDetail(pShip)}>
          {pShip && (
            <button type="button" onClick={() => store.openDetail(pShip)} className="relative flex-1" aria-label={t(pShip.nameKey)}>
              <ArtImage product={pShip} className="aspect-square w-full" />
              <span className="absolute bottom-1.5 start-1.5 rounded-sm bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                ¥9.9 {t('mallPc.mini.shipTag')}
              </span>
            </button>
          )}
        </CardShell>
      </div>
    </section>
  )
}

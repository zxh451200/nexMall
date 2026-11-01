/**
 * 商品详情弹层：京东 2024+ 新版 item 页式布局，弹层宽约 1100px。
 * - 顶部面包屑 + 店头横幅（店铺 logo + 自营标 + 店名 + 欢迎语；右侧关注/客服描边钮 +
 *   店内搜索框（搜本店/搜全站）+ 灰字热搜词行）；
 * - 左栏：主图左侧竖排缩略图（首格为「视频位」，底部 ∨ 展开更多箭头，可滚动）；
 *   选中视频位时主图区显示播放器样式卡（深色背景 + 大播放键 + 假进度条 + 时间码，
 *   点击播放键进入播放中态：进度条走动动画）；其余为主图（hover 放大镜）；
 * - 中栏：自营标 + 商品名 + 星形收藏（hover 高亮/点击金色）→ 价格区（促 销 优惠折叠 /
 *   领 券）→ 配送至三级联动 → 服务 tooltip → 规格 chip → 已选汇总 → 数量 → 加购（飞入
 *   购物车）+ 立即购买；
 * - 右栏：「看了又看」2×2 推荐网格（hover 上浮红描边 + 快捷操作条：加购/购买，
 *   PLUS 到手价小红标，加载更多）；
 * - tabs（京东新版顺序）：大家评 | 商品详情 | 规格与包装 | 售后保障 | 推荐 | 问大家，
 *   默认激活「大家评」；
 * - 内容滚动越过预览区后：顶部吸顶条（商品名 + 收藏星）+ 底部吸顶加购条。
 * ESC 关闭；规格切换改价、数量、加购、领券联动全部保留。
 */
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronLeft, ChevronRight, Headphones, Heart, Pause, Play, RotateCcw, Search, ShieldCheck, Volume2, Maximize2, Zap } from 'lucide-react'
import { useStore, type DetailTab } from '../store'
import { CATEGORIES, COUPONS, PRODUCTS, PROMO_LINES, REGIONS, reviewCount, SHOP_MAP, SPEC_LABEL_KEY, SPEC_OPTIONS, SPEC_TABLE, type Product } from '../data'
import { ArtImage } from './ArtImage'
import { ReviewsPanel } from './ReviewsPanel'
import { QaPanel } from './QaPanel'
import { flyToCart, productPhoto } from './flyToCart'

const CLOSE_ICON = (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
  </svg>
)

/** 详情页实际成交单价（PLUS 会员价 > 秒杀价 > 售价），加购条与中栏共用 */
function unitPrice(product: Product, isPlus: boolean): number {
  if (isPlus && product.plusPrice !== undefined) return product.plusPrice
  if (product.flash) return product.flash.price
  return product.price
}

/** 星形收藏（标题行 / 吸顶条共用）：hover 高亮填充，已收藏金色 */
export function StarFav({ active, onClick, className = 'size-5' }: { active: boolean; onClick: () => void; className?: string }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={active ? t('mallPc.detail.faved') : t('mallPc.detail.fav')}
      className={`transition-colors ${active ? 'text-[var(--mpc-gold)]' : 'text-muted-foreground/60 hover:text-[var(--mpc-gold)]'}`}
    >
      <svg viewBox="0 0 24 24" className={className} fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="m12 3.2 2.8 5.9 6.4.8-4.7 4.4 1.2 6.3-5.7-3.1-5.7 3.1 1.2-6.3-4.7-4.4 6.4-.8Z" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

/* ---------------- 店头横幅（面包屑下方一整行） ---------------- */

function ShopBanner({ product }: { product: Product }) {
  const { t } = useTranslation()
  const store = useStore()
  const shop = SHOP_MAP[product.shop]
  const [kw, setKw] = useState('')
  if (!shop) return null
  const followed = store.followedShops.includes(shop.id)

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-[var(--mpc-line)] px-4 py-3">
      {/* 左：logo + 自营标 + 店名 + 欢迎语 */}
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          className="flex size-12 shrink-0 items-center justify-center rounded-sm text-white"
          style={{ background: `linear-gradient(135deg, var(--mpc-art-${shop.art}a), var(--mpc-art-${shop.art}b))` }}
        >
          <shop.icon className="size-6" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="bg-[var(--mpc-red)] px-1 py-px text-[10px] font-bold leading-3 text-white">{t('mallPc.card.tagSelf')}</span>
            <button type="button" onClick={() => store.openShop(shop.id)} className="truncate text-sm font-bold text-foreground transition-colors hover:text-[var(--mpc-red)]">
              {t(shop.nameKey)}
            </button>
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{t(shop.slogKey)}</span>
        </span>
      </div>

      {/* 右：关注/客服 + 店内搜索 + 热搜词 */}
      <div className="ms-auto flex min-w-0 flex-col items-stretch gap-1.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => store.toggleFollowShop(shop.id)}
            className={`flex min-h-8 items-center gap-1 border px-2.5 text-xs transition-colors ${
              followed ? 'border-[var(--mpc-red)] text-[var(--mpc-red)]' : 'border-[var(--mpc-line)] text-muted-foreground hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]'
            }`}
          >
            <Heart className="size-3.5" fill={followed ? 'var(--mpc-red)' : 'none'} aria-hidden="true" />
            {followed ? t('mallPc.shop.followed') : t('mallPc.detail.followShop')}
          </button>
          <button
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className="flex min-h-8 items-center gap-1 border border-[var(--mpc-line)] px-2.5 text-xs text-muted-foreground transition-colors hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]"
          >
            <Headphones className="size-3.5" aria-hidden="true" />
            {t('mallPc.detail.contactService')}
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex h-8 min-w-0 flex-1 items-center border border-[var(--mpc-line)] ps-2">
            <input
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && kw.trim()) store.showToast('mallPc.toast.demoOnly')
              }}
              placeholder={t('mallPc.shop.search')}
              aria-label={t('mallPc.shop.search')}
              className="h-full w-full min-w-0 bg-transparent text-xs outline-none placeholder:text-muted-foreground/70"
            />
            <Search className="me-1.5 size-3.5 shrink-0 text-muted-foreground/70" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className="h-8 shrink-0 border border-[var(--mpc-red)]/60 bg-[var(--mpc-red-soft)] px-2.5 text-xs font-medium text-[var(--mpc-red)] transition-colors hover:bg-[#fde3e0]"
          >
            {t('mallPc.detail.searchShop')}
          </button>
          <button
            type="button"
            onClick={() => store.showToast('mallPc.toast.demoOnly')}
            className="h-8 shrink-0 bg-[var(--mpc-red)] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
          >
            {t('mallPc.detail.searchAll')}
          </button>
        </div>
        <p className="hidden items-center gap-2 text-[11px] text-muted-foreground md:flex">
          <span>{t('mallPc.detail.hotSearch')}</span>
          <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="transition-colors hover:text-[var(--mpc-red)]">{t('mallPc.hot.w1')}</button>
          <span className="text-muted-foreground/40" aria-hidden="true">|</span>
          <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="transition-colors hover:text-[var(--mpc-red)]">{t('mallPc.hot.w2')}</button>
          <span className="text-muted-foreground/40" aria-hidden="true">|</span>
          <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="transition-colors hover:text-[var(--mpc-red)]">{t('mallPc.hot.w4')}</button>
        </p>
      </div>
    </div>
  )
}

/* ---------------- 左栏：竖排缩略图（含视频位）+ 主图/播放器 + 放大镜 ---------------- */

function Gallery({ product }: { product: Product }) {
  const { t } = useTranslation()
  // idx 0 = 视频位，1..n = 图片（variant = idx - 1）
  const [sel, setSel] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [zoomOn, setZoomOn] = useState(false)
  const lensRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setSel(0)
    setPlaying(false)
  }, [product.id])

  const imageCount = product.photos?.length ?? 5
  const isVideo = sel === 0

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1)
    const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1)
    // 直接写样式（不走 setState），保证放大镜跟随无延迟、无闪烁
    if (lensRef.current) {
      lensRef.current.style.left = `${Math.min(Math.max(px * 100 - 25, 0), 75)}%`
      lensRef.current.style.top = `${Math.min(Math.max(py * 100 - 25, 0), 75)}%`
    }
    if (zoomRef.current) {
      zoomRef.current.style.transformOrigin = `${px * 100}% ${py * 100}%`
    }
  }

  const LENS = 50 // 遮罩块占主图边长比例（%）

  return (
    <div className="flex w-full shrink-0 gap-2.5 lg:w-[440px]">
      {/* 竖排缩略图（首格视频位；底部 ∨ 展开更多） */}
      <div className="flex w-[68px] shrink-0 flex-col">
        <div ref={stripRef} className="mpc-no-scrollbar flex max-h-[400px] min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {/* 视频位缩略图 */}
          <button
            type="button"
            aria-label={t('mallPc.detail.videoThumb')}
            onMouseEnter={() => setSel(0)}
            onClick={() => setSel(0)}
            className={`relative h-[62px] shrink-0 overflow-hidden border-2 ${sel === 0 ? 'border-[var(--mpc-red)]' : 'border-transparent opacity-75 hover:opacity-100'}`}
          >
            <span className="mpc-video-thumb block h-full w-full">
              <span className="absolute inset-0 m-auto flex size-5 items-center justify-center rounded-full bg-white/90">
                <Play className="size-2.5 translate-x-px text-[var(--mpc-red)]" fill="currentColor" aria-hidden="true" />
              </span>
            </span>
          </button>
          {[...Array(imageCount).keys()].map((i) => (
            <button
              key={i}
              type="button"
              aria-label={`${t('mallPc.detail.image')} ${i + 1}`}
              onMouseEnter={() => setSel(i + 1)}
              onClick={() => setSel(i + 1)}
              className={`shrink-0 overflow-hidden border-2 transition ${sel === i + 1 ? 'border-[var(--mpc-red)]' : 'border-transparent opacity-70 hover:opacity-100'}`}
            >
              <ArtImage product={product} variant={i} className="h-[62px] w-full" />
            </button>
          ))}
        </div>
        {/* ∨ 展开更多箭头 */}
        <button
          type="button"
          aria-label={t('mallPc.detail.thumbExpand')}
          onClick={() => stripRef.current?.scrollBy({ top: 140, behavior: 'smooth' })}
          className="mt-1 flex h-6 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-[var(--mpc-red)]"
        >
          <ChevronDown className={`size-4 transition-transform duration-200 ${stripRef.current && stripRef.current.scrollTop > 40 ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>

      {/* 主图 / 视频播放器 */}
      <div className="min-w-0 flex-1">
        {isVideo ? (
          /* 京东式视频播放器卡（mock）：深色背景 + 大播放键 + 假进度条 + 时间码 */
          <div className="relative aspect-square w-full overflow-hidden bg-[#17181c]">
            <span className="mpc-video-blob left-[12%] top-[10%] size-32" aria-hidden="true" />
            <span className="mpc-video-blob right-[8%] bottom-[16%] size-40" aria-hidden="true" />
            {/* 播放键 */}
            <button
              type="button"
              aria-label={playing ? t('mallPc.detail.pause') : t('mallPc.detail.play')}
              onClick={() => setPlaying((v) => !v)}
              className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/92 text-[var(--mpc-red)] shadow-lg transition-transform hover:scale-105"
            >
              {playing ? <Pause className="size-7" fill="currentColor" aria-hidden="true" /> : <Play className="size-7 translate-x-0.5" fill="currentColor" aria-hidden="true" />}
            </button>
            {/* 底部控制条 */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2.5 pt-6">
              <div className="h-1 w-full overflow-hidden rounded-full bg-white/25">
                <div className={playing ? 'mpc-video-progress h-full rounded-full bg-white' : 'h-full w-[52%] rounded-full bg-white/70'} />
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-[10px] text-white/85">
                <Volume2 className="size-3.5" aria-hidden="true" />
                <span className="tabular-nums">{t('mallPc.detail.videoTime')}</span>
                <span className="ms-auto flex items-center gap-2">
                  <span className="rounded-sm border border-white/40 px-1 leading-3">{t('mallPc.detail.videoTag')}</span>
                  <Maximize2 className="size-3.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div
            className="relative cursor-crosshair"
            onMouseEnter={(e) => {
              onMove(e)
              setZoomOn(true)
            }}
            onMouseMove={onMove}
            onMouseLeave={() => setZoomOn(false)}
          >
            <ArtImage key={sel} product={product} variant={sel - 1} className="mpc-img-fade aspect-square w-full border border-[var(--mpc-line)]" />
            {zoomOn && (
              <>
                <div
                  ref={lensRef}
                  className="pointer-events-none absolute border border-[var(--mpc-red)]/60 bg-white/35"
                  style={{ width: `${LENS}%`, height: `${LENS}%`, left: '25%', top: '25%' }}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute start-full top-0 z-30 ms-4 hidden size-[400px] overflow-hidden border border-[var(--mpc-line)] bg-white shadow-[0_2px_14px_rgba(0,0,0,0.16)] lg:block"
                  aria-hidden="true"
                >
                  <div ref={zoomRef} className="size-full will-change-[transform]" style={{ transform: 'scale(2)', transformOrigin: '50% 50%' }}>
                    <ArtImage product={product} variant={sel - 1} className="size-full" />
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------------- 中栏小组件 ---------------- */

/** 配送至：省/市/区三级联动选择面板（100ms 淡入） */
function RegionPicker({ onPick, onClose }: { onPick: (p: string, c: string, d: string) => void; onClose: () => void }) {
  const store = useStore()
  const current = store.region ?? { p: REGIONS[0].name, c: REGIONS[0].children![0].name, d: REGIONS[0].children![0].children![0].name }
  const [pick, setPick] = useState(current)
  const provinces = REGIONS
  const cities = REGIONS.find((x) => x.name === pick.p)?.children ?? []
  const districts = cities.find((x) => x.name === pick.c)?.children ?? []

  const cell = (active: boolean) =>
    `block truncate rounded-sm px-2 py-1 text-start text-xs transition-colors ${
      active ? 'bg-[var(--mpc-red-soft)] font-medium text-[var(--mpc-red)]' : 'text-muted-foreground hover:bg-[var(--mpc-red-soft)] hover:text-[var(--mpc-red)]'
    }`

  return (
    <div className="mpc-region-pop absolute bottom-full start-0 z-40 mb-1.5 w-[min(430px,80vw)] rounded-md border border-[var(--mpc-line)] bg-white p-3 shadow-xl">
      <div className="grid grid-cols-3 gap-3">
        <div>
          <p className="mb-1.5 text-xs font-semibold">省 / 直辖市</p>
          <div className="max-h-44 overflow-y-auto">
            {provinces.map((p) => (
              <button
                key={p.name}
                type="button"
                className={cell(p.name === pick.p)}
                onClick={() => {
                  const firstCity = p.children?.[0]
                  setPick({ p: p.name, c: firstCity?.name ?? '', d: firstCity?.children?.[0]?.name ?? '' })
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold">市</p>
          <div className="max-h-44 overflow-y-auto">
            {cities.map((c) => (
              <button
                key={c.name}
                type="button"
                className={cell(c.name === pick.c)}
                onClick={() => setPick((s) => ({ ...s, c: c.name, d: c.children?.[0]?.name ?? '' }))}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold">区 / 县</p>
          <div className="max-h-44 overflow-y-auto">
            {districts.map((d) => (
              <button
                key={d.name}
                type="button"
                className={cell(d.name === pick.d)}
                onClick={() => {
                  onPick(pick.p, pick.c, d.name)
                  onClose()
                }}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** 服务说明小图标 + 黑色 tooltip（hover 弹出） */
function ServiceTip({ icon: Icon, text }: { icon: typeof ShieldCheck; text: string }) {
  return (
    <span className="group relative inline-flex items-center" tabIndex={0}>
      <Icon className="size-3.5 text-[var(--mpc-red)]" aria-hidden="true" />
      <span className="mpc-tip pointer-events-none absolute bottom-full start-1/2 z-40 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-sm bg-[#21242a] px-2 py-1 text-[11px] leading-4 text-white group-hover:block rtl:translate-x-1/2">
        {text}
        <span className="absolute start-1/2 top-full size-1.5 -translate-x-1/2 rotate-45 bg-[#21242a] rtl:translate-x-1/2" aria-hidden="true" />
      </span>
    </span>
  )
}

/** 中栏：标题行（自营标+商品名+星收藏）/价格/优惠折叠/配送至/规格/已选汇总/数量/按钮 */
function BuyPanel({
  product,
  spec,
  qty,
  setSpec,
  setQty,
  onAdd,
}: {
  product: Product
  spec: string
  qty: number
  setSpec: (s: string) => void
  setQty: (n: number) => void
  onAdd: (btn: HTMLElement) => void
}) {
  const { t } = useTranslation()
  const store = useStore()
  const [promoOpen, setPromoOpen] = useState(false)
  const [regionOpen, setRegionOpen] = useState(false)
  const fav = store.favorites.includes(product.id)
  const showPlus = store.isPlus && product.plusPrice !== undefined
  const price = unitPrice(product, store.isPlus)
  const strikePrice = showPlus ? product.price : product.original
  const region = store.region

  const rowLabel = 'w-14 shrink-0 pt-1 text-xs text-muted-foreground'

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      {/* 标题行：自营标 + 商品名 + 右侧星形收藏 */}
      <div className="flex items-start gap-2">
        <span className="mt-0.5 shrink-0 bg-[var(--mpc-red)] px-1 py-px text-[10px] font-bold leading-4 text-white">{t('mallPc.card.tagSelf')}</span>
        <h3 className="line-clamp-2 min-w-0 flex-1 text-base font-semibold leading-6 md:text-base">{t(product.nameKey)}</h3>
        <StarFav active={fav} onClick={() => store.toggleFavorite(product.id)} className="mt-0.5 size-5 shrink-0" />
      </div>
      <p className="text-xs text-[var(--mpc-red)]">{showPlus ? t('mallPc.detail.plusPrice') : t('mallPc.detail.promoText')}</p>

      {/* 价格区：浅灰底通栏（价 格 / 促 销[折叠] / 领 券） */}
      <div className="space-y-1.5 bg-[var(--mpc-topbar)] p-3">
        <p className="flex items-baseline gap-2">
          <span className={rowLabel}>{t('mallPc.detail.priceLabel')}</span>
          <span className="text-2xl font-bold leading-none text-[var(--mpc-red)]">
            <span className="text-sm">¥</span>
            {price}
          </span>
          <span className="text-xs text-muted-foreground line-through">¥{strikePrice}</span>
        </p>

        {/* 促销行：默认只显示 1 条 +「展开全部优惠」，点击展开其余促销行 */}
        <div className="flex items-start gap-2">
          <span className={`${rowLabel} !pt-0.5`}>{t('mallPc.detail.promoLabel')}</span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1.5">
              {product.flash && <span className="bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">{t('mallPc.detail.flashPrice')}</span>}
              {showPlus && <span className="mpc-plus-red">PLUS</span>}
              <span className="border border-[var(--mpc-red)] px-1 text-[10px] leading-4 text-[var(--mpc-red)]">{t('mallPc.detail.limitTag')}</span>
              <span className="text-xs text-[var(--mpc-red)]">{t(PROMO_LINES[0])}</span>
            </p>
            {promoOpen && (
              <ul className="mt-1 space-y-1">
                {PROMO_LINES.slice(1).map((k, i) => (
                  <li key={k} className="flex flex-wrap items-center gap-1.5">
                    <span className="border border-[var(--mpc-red)]/60 px-1 text-[10px] leading-4 text-[var(--mpc-red)]">
                      {t(['mallPc.detail.promoTag2', 'mallPc.detail.promoTag3', 'mallPc.detail.promoTag4'][i])}
                    </span>
                    <span className="text-xs text-[var(--mpc-red)]">{t(k)}</span>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => setPromoOpen((v) => !v)}
              className="mt-0.5 flex items-center gap-0.5 text-xs text-muted-foreground transition-colors hover:text-[var(--mpc-red)]"
              aria-expanded={promoOpen}
            >
              {promoOpen ? t('mallPc.detail.promoCollapse') : t('mallPc.detail.promoExpand')}
              <ChevronDown className={`size-3 transition-transform duration-200 ${promoOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="flex items-start gap-2">
          <span className={`${rowLabel} !pt-0.5`}>{t('mallPc.detail.couponLabel')}</span>
          <span className="flex flex-wrap gap-1.5">
            {COUPONS.map((c) => {
              const claimed = store.claimedCoupons.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={claimed}
                  onClick={() => {
                    const ok = store.claimCoupon(c.id)
                    store.showToast(ok ? 'mallPc.coupon.claimSuccess' : 'mallPc.coupon.alreadyClaimed')
                  }}
                  className={`flex items-center gap-1.5 border border-[var(--mpc-red)]/50 px-1.5 py-0.5 text-[10px] leading-4 transition-colors ${
                    claimed ? 'cursor-not-allowed border-[var(--mpc-line)] text-muted-foreground' : 'bg-[var(--mpc-red-soft)] text-[var(--mpc-red)] hover:border-[var(--mpc-red)]'
                  }`}
                >
                  <span className="font-bold">¥{c.off}</span>
                  <span>{t('mallPc.coupon.min', { min: c.min })}</span>
                  <span className="font-semibold">{claimed ? t('mallPc.coupon.claimed') : t('mallPc.coupon.claim')}</span>
                </button>
              )
            })}
          </span>
        </p>
      </div>

      {/* 配送至：点击弹出省/市/区三级联动面板，选择后文本更新 */}
      <div className="relative flex items-center gap-2 text-sm">
        <span className={rowLabel}>{t('mallPc.detail.deliverLabel')}</span>
        <button
          type="button"
          onClick={() => setRegionOpen((v) => !v)}
          aria-expanded={regionOpen}
          className="flex items-center gap-1 transition-colors hover:text-[var(--mpc-red)]"
        >
          <span>{region ? `${t('mallPc.detail.deliverPrefix')}${region.p} · ${region.c} · ${region.d}` : t('mallPc.top.deliverTo')}</span>
          <ChevronDown className={`size-3 text-muted-foreground transition-transform ${regionOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        <span className="text-xs font-medium text-foreground">{t('mallPc.detail.inStock')}</span>
        {/* 服务说明 tooltip：七天无理由 / 极速退换 */}
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <ServiceTip icon={ShieldCheck} text={t('mallPc.detail.svcTip1')} />
          <ServiceTip icon={RotateCcw} text={t('mallPc.detail.svcTip2')} />
        </span>
        {regionOpen && (
          <RegionPicker
            onPick={(p, c, d) => store.setRegion({ p, c, d })}
            onClose={() => setRegionOpen(false)}
          />
        )}
      </div>

      {/* 规格选择 */}
      <div className="flex items-start gap-2">
        <span className={`${rowLabel} pt-2`}>{t(SPEC_LABEL_KEY)}</span>
        <div className="flex flex-wrap gap-2">
          {SPEC_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setSpec(opt)}
              className={`min-h-9 border px-3 text-sm transition ${
                spec === opt
                  ? 'border-2 border-[var(--mpc-red)] bg-[var(--mpc-red-soft)] p-[3px] text-[var(--mpc-red)]'
                  : 'border-[var(--mpc-line)] hover:border-[var(--mpc-red)]'
              }`}
            >
              {t(opt)}
            </button>
          ))}
        </div>
      </div>

      {/* 已选汇总：随规格/数量实时更新 */}
      <p className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className={rowLabel}>{t('mallPc.detail.selected')}</span>
        <span>
          {t(spec)} · {t('mallPc.detail.selectedQty', { qty })}
        </span>
      </p>

      {/* 数量步进（44px 触控） */}
      <div className="flex items-center gap-2">
        <span className={`${rowLabel} !pt-0`}>{t('mallPc.detail.qty')}</span>
        <div className="flex items-center border border-[var(--mpc-line)]">
          <button type="button" className="flex size-11 items-center justify-center text-lg transition hover:bg-[var(--mpc-topbar)]" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="-">
            −
          </button>
          <span className="w-12 text-center text-sm tabular-nums">{qty}</span>
          <button type="button" className="flex size-11 items-center justify-center text-lg transition hover:bg-[var(--mpc-topbar)]" onClick={() => setQty(Math.min(99, qty + 1))} aria-label="+">
            +
          </button>
        </div>
      </div>

      {/* 按钮行：加入购物车带飞入动画（弹层保持打开，顶部滑下成功提示条） */}
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={(e) => onAdd(e.currentTarget)}
          className="h-11 w-[180px] bg-[var(--mpc-red)] text-sm font-semibold text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
        >
          {t('mallPc.detail.addCart')}
        </button>
        <button
          type="button"
          onClick={() => {
            store.addToCart(product.id, spec, qty)
            store.showToast('mallPc.cart.orderSuccess')
            store.closeDetail()
            store.setCartOpen(true)
          }}
          className="h-11 w-[180px] border border-[var(--mpc-red)] bg-white text-sm font-semibold text-[var(--mpc-red)] transition-colors hover:bg-[var(--mpc-red-soft)]"
        >
          {t('mallPc.detail.buyNow')}
        </button>
      </div>
    </div>
  )
}

/* ---------------- 右栏 / 推荐 tab：「看了又看」2×2 网格（hover 快捷操作条） ---------------- */

function AlsoCard({ p, onAdd }: { p: Product; onAdd: (p: Product, btn: HTMLElement) => void }) {
  const { t } = useTranslation()
  const store = useStore()
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-sm border border-transparent p-1.5 text-start transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--mpc-red)] hover:shadow-[0_4px_10px_rgba(0,0,0,0.08)]">
      <button type="button" onClick={() => store.openDetail(p)} className="min-w-0 text-start" aria-label={t(p.nameKey)}>
        <ArtImage product={p} className="aspect-square w-full" />
        <span className="mt-1.5 line-clamp-2 block min-h-[2em] text-xs leading-4 text-muted-foreground">{t(p.nameKey)}</span>
      </button>
      <span className="mt-1 flex flex-wrap items-baseline gap-1">
        <span className="text-sm font-bold text-[var(--mpc-red)]">
          <span className="text-[10px]">¥</span>
          {p.price}
        </span>
        {p.plusPrice !== undefined && <span className="text-[10px] font-semibold text-[var(--mpc-red)]">{t('mallPc.detail.alsoPlus')}</span>}
      </span>
      {/* hover 快捷操作条：加购（飞入动画）+ 购买（打开结算） */}
      <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 flex translate-y-1 gap-1.5 opacity-0 transition-all duration-150 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
        <button
          type="button"
          onClick={(e) => onAdd(p, e.currentTarget)}
          className="h-7 flex-1 bg-[var(--mpc-red)] text-xs font-medium text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
        >
          {t('mallPc.detail.quickAdd')}
        </button>
        <button
          type="button"
          onClick={() => {
            store.addToCart(p.id, 'mallPc.spec.optA', 1)
            store.showToast('mallPc.cart.orderSuccess')
            store.closeDetail()
            store.setCartOpen(true)
          }}
          className="h-7 flex-1 border border-[var(--mpc-red)] bg-white text-xs font-medium text-[var(--mpc-red)] transition-colors hover:bg-[var(--mpc-red-soft)]"
        >
          {t('mallPc.detail.quickBuy')}
        </button>
      </div>
    </div>
  )
}

function AlsoSeePanel({ product, onAdd, cols = 2, inTab = false }: { product: Product; onAdd: (p: Product, btn: HTMLElement) => void; cols?: number; inTab?: boolean }) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(4)

  useEffect(() => {
    setVisible(4)
  }, [product.id])

  // 推荐：同店铺/同分类优先，补齐至 8 个
  const pool = PRODUCTS.filter((p) => p.id !== product.id && (p.shop === product.shop || p.cat === product.cat))
  const rest = PRODUCTS.filter((p) => p.id !== product.id && !pool.includes(p))
  const alsoAll = [...pool, ...rest].slice(0, 8)
  const shown = alsoAll.slice(0, visible)
  const done = visible >= alsoAll.length

  return (
    <div>
      <div className={`grid gap-1.5 ${inTab ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : `grid-cols-2`}`}>
        {shown.map((p) => (
          <AlsoCard key={p.id} p={p} onAdd={onAdd} />
        ))}
      </div>
      {!done && (
        <button
          type="button"
          onClick={() => setVisible((v) => Math.min(v + 4, alsoAll.length))}
          className="mt-2 w-full border border-[var(--mpc-line)] py-1.5 text-xs text-muted-foreground transition-colors hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]"
        >
          {t('mallPc.wf.loadMore')}
        </button>
      )}
      {inTab && <p className="mt-1 text-center text-[11px] text-muted-foreground">{t('mallPc.detail.alsoCount', { count: alsoAll.length })}</p>}
    </div>
  )
}

/** 售后保障内容（三段图标+文） */
function ServiceContent() {
  const { t } = useTranslation()
  const items = [
    { icon: ShieldCheck, titleKey: 'mallPc.dsvc.s1', bodyKey: 'mallPc.dsvc.s1b' },
    { icon: RotateCcw, titleKey: 'mallPc.dsvc.s2', bodyKey: 'mallPc.dsvc.s2b' },
    { icon: Zap, titleKey: 'mallPc.dsvc.s3', bodyKey: 'mallPc.dsvc.s3b' },
  ]
  return (
    <div className="grid gap-4 py-2 sm:grid-cols-3">
      {items.map(({ icon: Icon, titleKey, bodyKey }) => (
        <div key={titleKey} className="flex flex-col items-center gap-2 px-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-[var(--mpc-red-soft)] text-[var(--mpc-red)]">
            <Icon className="size-6" aria-hidden="true" />
          </span>
          <p className="text-sm font-semibold">{t(titleKey)}</p>
          <p className="text-xs leading-5 text-muted-foreground">{t(bodyKey)}</p>
        </div>
      ))}
    </div>
  )
}

export function DetailModal({ mode = 'modal' }: { mode?: 'modal' | 'page' }) {
  const { t } = useTranslation()
  const store = useStore()
  const isPage = mode === 'page'
  const product = store.detail
  const tab = store.detailTab
  const [spec, setSpec] = useState(SPEC_OPTIONS[0])
  const [qty, setQty] = useState(1)
  const [stuck, setStuck] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setSpec(SPEC_OPTIONS[0])
    setQty(1)
    setStuck(false)
    if (isPage && product) window.scrollTo(0, 0)
  }, [product?.id, isPage, product])

  useEffect(() => {
    if (!product) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.closeDetail()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [product, store])

  // 吸顶条（顶：标题+收藏星；底：加购条）：弹层内滚动越过预览区后出现
  useEffect(() => {
    if (!product || isPage) return
    const el = scrollRef.current
    if (!el) return
    const onScroll = () => {
      const tabs = el.querySelector<HTMLElement>('[data-dm-tabs]')
      if (!tabs) return
      setStuck(el.scrollTop > tabs.offsetTop - 8)
    }
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [product, isPage])

  // 整页模式：底部加购条恒显，顶部标题条滚动越过预览区后出现（监听 window 滚动）
  useEffect(() => {
    if (!product || !isPage) return
    const onScroll = () => {
      const tabs = document.querySelector<HTMLElement>('[data-dm-tabs]')
      if (!tabs) return
      setStuck(window.scrollY + 60 > tabs.getBoundingClientRect().top + window.scrollY)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [product, isPage])

  if (!product) return null
  const rCount = reviewCount(product.id)
  const cat = CATEGORIES.find((c) => c.id === product.cat)
  const sub = cat?.children.find((s) => s.id === product.sub)
  const price = unitPrice(product, store.isPlus)
  const fav = store.favorites.includes(product.id)

  /** 飞入购物车：起点=按钮，落点=右上角购物车图标；到达后角标 +1 并弹跳 + 顶部成功提示条 */
  const handleAdd = (btn: HTMLElement) => {
    store.showAddBanner({ productId: product.id, qty })
    flyToCart({ photo: productPhoto(product), fromEl: btn }, () => {
      store.addToCart(product.id, spec, qty)
      store.pulseCart()
    })
  }

  /** 「看了又看」快捷加购（固定默认规格 ×1） */
  const handleQuickAdd = (p: Product, btn: HTMLElement) => {
    store.showAddBanner({ productId: p.id, qty: 1 })
    flyToCart({ photo: productPhoto(p), fromEl: btn }, () => {
      store.addToCart(p.id, 'mallPc.spec.optA', 1)
      store.pulseCart()
    })
  }

  const tabs: { key: DetailTab; label: string }[] = [
    { key: 'reviews', label: t('mallPc.detail.tabReviews') },
    { key: 'info', label: t('mallPc.detail.tabInfo') },
    { key: 'specs', label: t('mallPc.detail.tabSpecs') },
    { key: 'service', label: t('mallPc.detail.tabService') },
    { key: 'also', label: t('mallPc.detail.tabAlso') },
    { key: 'qa', label: t('mallPc.detail.tabQa') },
  ]

  return (
    <div
      className={
        isPage
          ? 'bg-white pb-20'
          : 'mpc-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-2 md:p-4'
      }
      onClick={isPage ? undefined : store.closeDetail}
      role={isPage ? undefined : 'dialog'}
      aria-modal={isPage ? undefined : true}
      aria-label={t(product.nameKey)}
    >
      <div
        className={
          isPage
            ? 'mpc-container mx-auto w-full'
            : 'mpc-modal relative flex max-h-[94vh] w-full max-w-[1100px] flex-col overflow-hidden bg-white shadow-2xl'
        }
        onClick={isPage ? undefined : (e) => e.stopPropagation()}
      >
        {/* 面包屑 + 关闭 */}
        <div className="flex items-center gap-2 border-b border-[var(--mpc-line)] px-4 py-2.5 text-xs text-muted-foreground">
          <button type="button" onClick={store.closeDetail} className="transition-colors hover:text-[var(--mpc-red)]">
            {t('mallPc.detail.breadHome')}
          </button>
          <span aria-hidden="true">&gt;</span>
          <span>{cat ? t(cat.nameKey) : ''}</span>
          <span aria-hidden="true">&gt;</span>
          <span>{sub ? t(sub.nameKey) : ''}</span>
          <span aria-hidden="true">&gt;</span>
          <span className="truncate text-foreground">{t(product.nameKey)}</span>
          <button
            type="button"
            onClick={store.closeDetail}
            className="ms-auto flex size-8 shrink-0 items-center justify-center text-muted-foreground transition hover:bg-[var(--mpc-topbar)] hover:text-foreground"
            aria-label={t('mallPc.detail.close')}
          >
            {CLOSE_ICON}
          </button>
        </div>

        {/* 店头横幅（京东新版：logo+自营标+店名+欢迎语 | 关注/客服+店内搜索+热搜词） */}
        <ShopBanner product={product} />

        {/* 弹层/整页 主体滚动区（relative 使 tabs 的 offsetTop 可用于吸顶判断） */}
        <div ref={scrollRef} className={isPage ? 'relative' : 'relative min-h-0 flex-1 overflow-y-auto'}>
          {/* 三栏购买区 */}
          <div className="flex flex-col gap-4 p-4 lg:flex-row lg:gap-5">
            <Gallery product={product} />
            <BuyPanel product={product} spec={spec} qty={qty} setSpec={setSpec} setQty={setQty} onAdd={handleAdd} />
            {/* 右栏：「看了又看」2×2 推荐网格 */}
            <div className="w-full shrink-0 lg:w-[220px]">
              <p className="mb-2 text-sm font-semibold">{t('mallPc.detail.alsoSee')}</p>
              <AlsoSeePanel product={product} onAdd={handleQuickAdd} />
            </div>
          </div>

          {/* tabs（京东新版顺序：大家评默认激活） */}
          <div data-dm-tabs className="sticky top-0 z-10 border-b border-[var(--mpc-line)] bg-white">
            <div className="flex gap-1 overflow-x-auto px-4 mpc-no-scrollbar" role="tablist">
              {tabs.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => store.setDetailTab(key)}
                  className={`mpc-tab relative min-h-10 shrink-0 whitespace-nowrap px-4 text-sm font-medium transition-colors ${
                    tab === key ? 'text-[var(--mpc-red)]' : 'text-foreground/80 hover:text-[var(--mpc-red)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4">
            {tab === 'reviews' && <ReviewsPanel key={product.id} product={product} />}
            {tab === 'specs' && (
              <dl className="grid grid-cols-1 gap-px border border-[var(--mpc-line)] bg-[var(--mpc-line)] sm:grid-cols-2">
                {SPEC_TABLE.map((row) => (
                  <div key={row.labelKey} className="flex items-center gap-2 bg-white px-3 py-2 text-sm">
                    <dt className="w-20 shrink-0 text-muted-foreground">{t(row.labelKey)}</dt>
                    <dd className="min-w-0 truncate">{t(row.valueKey)}</dd>
                  </div>
                ))}
              </dl>
            )}
            {tab === 'service' && <ServiceContent />}
            {tab === 'qa' && <QaPanel key={product.id} product={product} />}
            {tab === 'also' && <AlsoSeePanel key={`tab-${product.id}`} product={product} onAdd={handleQuickAdd} inTab />}
            {tab === 'info' && (
              <>
                <p className="mb-3 border-s-2 border-[var(--mpc-red)] ps-2 text-sm font-semibold">{t('mallPc.detail.richDesc')}</p>
                {(['p1', 'p2', 'p3'] as const).map((k, i) => (
                  <div key={k} className="mb-3 border border-[var(--mpc-line)] last:mb-0">
                    <ArtImage product={product} variant={i} className="aspect-[3/1] w-full" />
                    <p className="px-3 py-2.5 text-sm leading-relaxed text-muted-foreground">{t(`mallPc.ddesc.${k}`)}</p>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>

        {/* 顶部吸顶条：商品名 + 收藏星（弹层模式；整页模式由站点头部承担） */}
        {!isPage && (
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-2 border-b border-[var(--mpc-line)] bg-white/95 px-4 py-2 backdrop-blur transition-transform duration-200 ${
            stuck ? 'translate-y-0 shadow-[0_2px_10px_rgba(0,0,0,0.08)]' : '-translate-y-full'
          }`}
        >
          <span className="shrink-0 bg-[var(--mpc-red)] px-1 py-px text-[10px] font-bold leading-3 text-white">{t('mallPc.card.tagSelf')}</span>
          <p className="min-w-0 flex-1 truncate text-xs">{t(product.nameKey)}</p>
          <div className={stuck ? 'pointer-events-auto' : ''}>
            <StarFav active={fav} onClick={() => store.toggleFavorite(product.id)} className="size-4.5" />
          </div>
        </div>
        )}

        {/* 底部吸顶加购条：弹层内滚动出现；整页模式固定在窗口底部恒显（新版大视频主图下的主要加购入口） */}
        <div
          className={
            isPage
              ? 'fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-[var(--mpc-line)] bg-white px-4 py-2.5 shadow-[0_-2px_12px_rgba(0,0,0,0.12)]'
              : `pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-[var(--mpc-line)] bg-white/95 px-4 py-2.5 backdrop-blur transition-transform duration-200 ${
                  stuck ? 'translate-y-0 shadow-[0_-2px_12px_rgba(0,0,0,0.12)]' : 'translate-y-full'
                }`
          }
        >
          <div className={`flex min-w-0 flex-1 items-center gap-3 ${isPage || stuck ? 'pointer-events-auto' : ''}`}>
            <ArtImage product={product} className="hidden size-10 shrink-0 sm:block" />
            <div className="min-w-0">
              <p className="truncate text-xs leading-4">{t(product.nameKey)}</p>
              <p className="text-sm font-bold leading-4 text-[var(--mpc-red)]">
                ¥{price}
                <span className="ms-1.5 text-[10px] font-normal text-muted-foreground">{t(spec)}</span>
              </p>
            </div>
          </div>
          <div className={`flex shrink-0 items-center gap-2 ${isPage || stuck ? 'pointer-events-auto' : ''}`}>
            <button
              type="button"
              onClick={() => {
                store.addToCart(product.id, spec, qty)
                store.showToast('mallPc.cart.orderSuccess')
                store.closeDetail()
                store.setCartOpen(true)
              }}
              className="h-9 border border-[var(--mpc-red)] bg-white px-4 text-sm font-semibold text-[var(--mpc-red)] transition-colors hover:bg-[var(--mpc-red-soft)]"
            >
              {t('mallPc.detail.buyNow')}
            </button>
            <button
              type="button"
              onClick={(e) => handleAdd(e.currentTarget)}
              className="h-9 bg-[var(--mpc-red)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[var(--mpc-red-dark)]"
            >
              {t('mallPc.detail.addCart')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

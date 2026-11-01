/**
 * 商品详情弹层：京东商品详情页（item.jd.com）式三栏布局，弹层宽约 1100px。
 * - 顶部面包屑：首页 > 分类 > 二级分类 > 商品名；
 * - 左栏约 420px：大图预览（1px 描边）+ 5 张 80px 缩略图（选中红描边，100ms 淡入切换），
 *   hover 大图出现半透明遮罩块 + 右侧 2 倍放大镜区；
 * - 中栏弹性：商品名 16px + 红色促销副标题、浅灰价格区（价 格 / 促 销 / 领 券）、
 *   配送至 / 有货、规格 chip（选中红描边 2px + 浅红底）、44px 数量步进、
 *   加入购物车（180×44 红底）+ 立即购买（白底红字红边）+ ♥ 收藏；
 * - 右栏约 220px：店铺卡（logo 块 + 店名 + 进入店铺 + 联系客服）+「看了又看」推荐小卡；
 * - 下方五 tabs：商品介绍 / 规格与包装 / 售后保障 / 用户评价(N) / 问大家
 *   （白底、激活红字 + 底部 2px 红条；评价与问大家沿用 ReviewsPanel/QaPanel）。
 * ESC 关闭；规格切换改价、数量、加购、收藏、领券联动全部保留。
 */
import { useEffect, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Heart, Headphones, RotateCcw, ShieldCheck, Zap } from 'lucide-react'
import { useStore, type DetailTab } from '../store'
import { CATEGORIES, COUPONS, PRODUCT_MAP, PRODUCTS, reviewCount, SHOP_MAP, SPEC_LABEL_KEY, SPEC_OPTIONS, SPEC_TABLE, type Product } from '../data'
import { ArtImage } from './ArtImage'
import { ReviewsPanel } from './ReviewsPanel'
import { QaPanel } from './QaPanel'

const CLOSE_ICON = (
  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
  </svg>
)

/** 左栏：大图 + 缩略图 + 放大镜 */
function Gallery({ product }: { product: Product }) {
  const { t } = useTranslation()
  const [imgIdx, setImgIdx] = useState(0)
  const [lens, setLens] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    setImgIdx(0)
  }, [product.id])

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1)
    const py = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1)
    setLens({ x: px, y: py })
  }

  const LENS = 50 // 遮罩块占大图边长比例（%）

  return (
    <div className="w-full shrink-0 lg:w-[420px]">
      {/* 大图 + 放大镜 */}
      <div
        className="relative cursor-crosshair"
        onMouseEnter={(e) => onMove(e)}
        onMouseMove={onMove}
        onMouseLeave={() => setLens(null)}
      >
        <ArtImage key={imgIdx} product={product} variant={imgIdx} className="mpc-img-fade aspect-square w-full border border-[var(--mpc-line)]" />
        {lens && (
          <>
            {/* 半透明遮罩块 */}
            <div
              className="pointer-events-none absolute border border-[var(--mpc-red)]/60 bg-white/35"
              style={{
                width: `${LENS}%`,
                height: `${LENS}%`,
                left: `${Math.min(Math.max(lens.x * 100 - LENS / 2, 0), 100 - LENS)}%`,
                top: `${Math.min(Math.max(lens.y * 100 - LENS / 2, 0), 100 - LENS)}%`,
              }}
              aria-hidden="true"
            />
            {/* 右侧 2 倍放大区（覆盖中栏） */}
            <div className="absolute start-full top-0 z-30 ms-4 hidden size-[380px] overflow-hidden border border-[var(--mpc-line)] bg-white shadow-xl lg:block" aria-hidden="true">
              <div
                className="size-full origin-top-left"
                style={{ transform: 'scale(2)', transformOrigin: `${lens.x * 100}% ${lens.y * 100}%` }}
              >
                <ArtImage product={product} variant={imgIdx} className="size-full" />
              </div>
            </div>
          </>
        )}
      </div>

      {/* 缩略图行：5 张 80px */}
      <div className="mt-2 flex gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <button
            key={i}
            type="button"
            aria-label={`${t('mallPc.detail.image')} ${i + 1}`}
            onClick={() => setImgIdx(i)}
            className={`overflow-hidden border-2 transition ${i === imgIdx ? 'border-[var(--mpc-red)]' : 'border-transparent opacity-70 hover:opacity-100'}`}
          >
            <ArtImage product={product} variant={i} className="size-[52px] md:size-20" />
          </button>
        ))}
      </div>
    </div>
  )
}

/** 中栏：名称/价格/配送/规格/数量/按钮 */
function BuyPanel({ product }: { product: Product }) {
  const { t } = useTranslation()
  const store = useStore()
  const [spec, setSpec] = useState(SPEC_OPTIONS[0])
  const [qty, setQtyLocal] = useState(1)
  const fav = store.favorites.includes(product.id)
  const showPlus = store.isPlus && product.plusPrice !== undefined
  const price = showPlus ? product.plusPrice! : product.flash ? product.flash.price : product.price
  const strikePrice = showPlus ? product.price : product.original

  useEffect(() => {
    setSpec(SPEC_OPTIONS[0])
    setQtyLocal(1)
  }, [product.id])

  const rowLabel = 'w-14 shrink-0 pt-1 text-xs text-muted-foreground'

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <h3 className="line-clamp-2 text-base font-semibold leading-6 md:text-base">{t(product.nameKey)}</h3>
      <p className="text-xs text-[var(--mpc-red)]">{showPlus ? t('mallPc.detail.plusPrice') : t('mallPc.detail.promoText')}</p>

      {/* 价格区：浅灰底通栏 */}
      <div className="space-y-1.5 bg-[var(--mpc-topbar)] p-3">
        <p className="flex items-baseline gap-2">
          <span className={rowLabel}>{t('mallPc.detail.priceLabel')}</span>
          <span className="text-2xl font-bold leading-none text-[var(--mpc-red)]">
            <span className="text-sm">¥</span>
            {price}
          </span>
          <span className="text-xs text-muted-foreground line-through">¥{strikePrice}</span>
        </p>
        <p className="flex items-start gap-2">
          <span className={`${rowLabel} !pt-0.5`}>{t('mallPc.detail.promoLabel')}</span>
          <span className="flex flex-wrap items-center gap-1.5">
            {product.flash && <span className="bg-[var(--mpc-red)] px-1.5 py-0.5 text-[10px] font-bold text-white">{t('mallPc.detail.flashPrice')}</span>}
            {showPlus && <span className="mpc-plus-red">PLUS</span>}
            <span className="border border-[var(--mpc-red)] px-1 text-[10px] leading-4 text-[var(--mpc-red)]">{t('mallPc.detail.limitTag')}</span>
            <span className="text-xs text-[var(--mpc-red)]">{t('mallPc.detail.promoText')}</span>
          </span>
        </p>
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

      {/* 配送至 */}
      <p className="flex items-center gap-2 text-sm">
        <span className={rowLabel}>{t('mallPc.detail.deliverLabel')}</span>
        <span>{t('mallPc.top.deliverTo')}</span>
        <span className="text-xs font-medium text-foreground">{t('mallPc.detail.inStock')}</span>
      </p>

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

      {/* 数量步进（44px 触控） */}
      <div className="flex items-center gap-2">
        <span className={`${rowLabel} !pt-0`}>{t('mallPc.detail.qty')}</span>
        <div className="flex items-center border border-[var(--mpc-line)]">
          <button type="button" className="flex size-11 items-center justify-center text-lg transition hover:bg-[var(--mpc-topbar)]" onClick={() => setQtyLocal((q) => Math.max(1, q - 1))} aria-label="-">
            −
          </button>
          <span className="w-12 text-center text-sm tabular-nums">{qty}</span>
          <button type="button" className="flex size-11 items-center justify-center text-lg transition hover:bg-[var(--mpc-topbar)]" onClick={() => setQtyLocal((q) => Math.min(99, q + 1))} aria-label="+">
            +
          </button>
        </div>
      </div>

      {/* 按钮行 */}
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            store.addToCart(product.id, spec, qty)
            store.showToast('mallPc.cart.addSuccess')
            store.closeDetail()
          }}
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
        <button
          type="button"
          onClick={() => store.toggleFavorite(product.id)}
          className={`flex items-center gap-1 text-xs transition-colors hover:text-[var(--mpc-red)] ${fav ? 'text-[var(--mpc-red)]' : 'text-muted-foreground'}`}
        >
          <Heart className="size-3.5" fill={fav ? 'var(--mpc-red)' : 'none'} aria-hidden="true" />
          {fav ? t('mallPc.detail.faved') : t('mallPc.detail.fav')}
        </button>
      </div>
    </div>
  )
}

/** 右栏：店铺卡 + 看了又看 */
function SidePanel({ product }: { product: Product }) {
  const { t } = useTranslation()
  const store = useStore()
  const shop = SHOP_MAP[product.shop]
  const also = PRODUCTS.filter((p) => p.id !== product.id && (p.shop === product.shop || p.cat === product.cat)).slice(0, 4)

  return (
    <div className="w-full shrink-0 lg:w-[220px]">
      {shop && (
        <div className="border border-[var(--mpc-line)] p-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-11 shrink-0 items-center justify-center rounded-sm text-white"
              style={{ background: `linear-gradient(135deg, var(--mpc-art-${shop.art}a), var(--mpc-art-${shop.art}b))` }}
            >
              <shop.icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{t(shop.nameKey)}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{t('mallPc.shop.visitHint')}</span>
            </span>
          </div>
          <div className="mt-2.5 flex items-center gap-3 text-xs">
            <button type="button" onClick={() => store.openShop(shop.id)} className="text-[var(--mpc-red)] hover:underline">
              {t('mallPc.shop.visit')} ›
            </button>
            <button type="button" onClick={() => store.showToast('mallPc.toast.demoOnly')} className="flex items-center gap-0.5 text-muted-foreground transition-colors hover:text-[var(--mpc-red)]">
              <Headphones className="size-3.5" aria-hidden="true" />
              {t('mallPc.detail.contactService')}
            </button>
          </div>
        </div>
      )}

      <div className="mt-3 hidden lg:block">
        <p className="mb-2 text-sm font-semibold">{t('mallPc.detail.alsoSee')}</p>
        <ul className="space-y-2.5">
          {also.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => store.openDetail(p)} className="flex w-full items-center gap-2 text-start">
                <ArtImage product={p} className="size-14 shrink-0" />
                <span className="min-w-0">
                  <span className="line-clamp-2 text-xs leading-4 text-muted-foreground">{t(p.nameKey)}</span>
                  <span className="mt-0.5 block text-sm font-bold text-[var(--mpc-red)]">
                    <span className="text-[10px]">¥</span>
                    {p.price}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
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

export function DetailModal() {
  const { t } = useTranslation()
  const store = useStore()
  const product = store.detail
  const tab = store.detailTab

  useEffect(() => {
    if (!product) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.closeDetail()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [product, store])

  if (!product) return null
  const rCount = reviewCount(product.id)
  const cat = CATEGORIES.find((c) => c.id === product.cat)
  const sub = cat?.children.find((s) => s.id === product.sub)

  const tabs: { key: DetailTab; label: string }[] = [
    { key: 'info', label: t('mallPc.detail.tabInfo') },
    { key: 'specs', label: t('mallPc.detail.tabSpecs') },
    { key: 'service', label: t('mallPc.detail.tabService') },
    { key: 'reviews', label: `${t('mallPc.detail.tabReviews')} (${rCount})` },
    { key: 'qa', label: t('mallPc.detail.tabQa') },
  ]

  return (
    <div className="mpc-overlay fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-2 md:p-4" onClick={store.closeDetail} role="dialog" aria-modal="true" aria-label={t(product.nameKey)}>
      <div
        className="mpc-modal flex max-h-[94vh] w-full max-w-[1100px] flex-col overflow-hidden bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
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

        {/* 弹层主体滚动区 */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          {/* 三栏购买区 */}
          <div className="flex flex-col gap-4 p-4 lg:flex-row lg:gap-5">
            <Gallery product={product} />
            <BuyPanel product={product} />
            <SidePanel product={product} />
          </div>

          {/* 五 tabs */}
          <div className="sticky top-0 z-10 border-b border-[var(--mpc-line)] bg-white">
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
            {tab === 'reviews' && <ReviewsPanel key={product.id} product={product} />}
            {tab === 'qa' && <QaPanel key={product.id} product={product} />}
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
      </div>
    </div>
  )
}

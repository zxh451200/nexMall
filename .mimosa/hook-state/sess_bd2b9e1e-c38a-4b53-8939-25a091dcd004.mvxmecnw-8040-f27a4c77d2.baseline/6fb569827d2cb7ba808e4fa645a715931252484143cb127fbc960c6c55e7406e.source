/**
 * ShopModal：店铺浮层。
 * 店铺头部（banner 渐变 + logo + 评分 + 粉丝 + 关注按钮可切换）、店内搜索框、店内商品排序（销量/价格）、
 * 店内商品网格；「我关注的店铺」视图列出所有已关注店铺（关注状态持久化在 store / localStorage）。
 */
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { useStore } from '../store'
import { PRODUCTS, SHOPS, SHOP_MAP, type Product, type Shop } from '../data'
import { Modal } from './Modal'
import { ProductCard, formatSales } from './ProductCard'
import { Pagination } from './Pagination'
import { sortProducts, type PriceDir, type SortKey } from './SortBar'

const PAGE_SIZE = 12

function formatFans(n: number): string {
  return n >= 10000 ? `${(n / 10000).toFixed(1)}w+` : n.toLocaleString()
}

function ShopHeader({ shop }: { shop: Shop }) {
  const { t } = useTranslation()
  const store = useStore()
  const followed = store.followedShops.includes(shop.id)
  return (
    <div>
      <div
        className="relative h-24 rounded-t-xl"
        style={{ background: `linear-gradient(120deg, var(--mpc-art-${shop.art}a), var(--mpc-art-${shop.art}b))` }}
      >
        <p className="absolute bottom-2 end-4 text-xs font-medium text-white/90 md:text-sm">{t(shop.slogKey)}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 px-4">
        <div
          className="-mt-7 flex size-14 shrink-0 items-center justify-center rounded-xl border-2 border-background text-white shadow-md"
          style={{ background: `linear-gradient(135deg, var(--mpc-art-${shop.art}a), var(--mpc-art-${shop.art}b))` }}
        >
          <shop.icon className="size-6" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-bold">{t(shop.nameKey)}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t('mallPc.shop.mainCat')} · {t(shop.catKey)} · {t('mallPc.shop.fans', { fans: formatFans(shop.fans) })}
          </p>
        </div>
        <button
          type="button"
          onClick={() => store.toggleFollowShop(shop.id)}
          className={`min-h-9 shrink-0 rounded-full px-4 text-sm font-medium transition ${
            followed
              ? 'border border-[var(--mpc-red)] text-[var(--mpc-red)] hover:bg-[var(--mpc-red-soft)]'
              : 'bg-[var(--mpc-red)] text-white hover:bg-[var(--mpc-red-dark)]'
          }`}
          aria-pressed={followed}
        >
          {followed ? t('mallPc.shop.followed') : t('mallPc.shop.follow')}
        </button>
        <p className="flex w-full items-center gap-1 text-xs text-muted-foreground md:w-auto">
          <svg viewBox="0 0 24 24" className="size-3.5 text-[var(--mpc-gold)]" fill="currentColor" aria-hidden="true">
            <path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9Z" />
          </svg>
          {shop.rating}
        </p>
      </div>
    </div>
  )
}

function ShopProducts({ shop }: { shop: Shop }) {
  const { t } = useTranslation()
  const [kw, setKw] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('default')
  const [priceDir, setPriceDir] = useState<PriceDir>('asc')
  const [page, setPage] = useState(1)

  // 打开新店铺时重置店内搜索/排序/分页
  useEffect(() => {
    setKw('')
    setSortKey('default')
    setPriceDir('asc')
    setPage(1)
  }, [shop.id])

  const filtered = useMemo(() => {
    const k = kw.trim().toLowerCase()
    const list = PRODUCTS.filter((p) => {
      if (p.shop !== shop.id) return false
      if (k) return `${t(p.nameKey)} ${p.id}`.toLowerCase().includes(k)
      return true
    })
    return sortProducts(list, sortKey, priceDir)
  }, [shop.id, kw, sortKey, priceDir, t])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageItems: Product[] = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const changePage = (p: number) => {
    setPage(Math.min(Math.max(1, p), totalPages))
    document.getElementById('mpc-shop-goods')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const sortOptions: { key: SortKey; label: string }[] = [
    { key: 'default', label: t('mallPc.sort.default') },
    { key: 'sales', label: t('mallPc.sort.sales') },
    { key: 'price', label: t('mallPc.sort.price') },
  ]

  return (
    <div className="mt-4">
      {/* 店内搜索 + 排序 */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-h-9 flex-1 items-center gap-1.5 rounded-full border border-border px-3 focus-within:border-[var(--mpc-red)]">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            value={kw}
            onChange={(e) => {
              setKw(e.target.value)
              setPage(1)
            }}
            placeholder={t('mallPc.shop.search')}
            className="min-h-9 w-full bg-transparent text-sm outline-none"
            aria-label={t('mallPc.shop.search')}
          />
        </div>
        <div className="flex items-center gap-1">
          {sortOptions.map((o) => (
            <button
              key={o.key}
              type="button"
              onClick={() => {
                if (o.key === 'price') {
                  setSortKey('price')
                  setPriceDir((d) => (sortKey === 'price' && d === 'asc' ? 'desc' : 'asc'))
                } else {
                  setSortKey(o.key)
                }
                setPage(1)
              }}
              className={`flex min-h-9 items-center gap-0.5 rounded-full px-3 text-sm transition ${
                sortKey === o.key ? 'bg-[var(--mpc-red-soft)] font-semibold text-[var(--mpc-red)]' : 'text-muted-foreground hover:text-foreground'
              }`}
              aria-pressed={sortKey === o.key}
            >
              {o.label}
              {o.key === 'price' && sortKey === 'price' && <span aria-hidden="true">{priceDir === 'asc' ? '↑' : '↓'}</span>}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-2 text-xs text-muted-foreground">{t('mallPc.shop.goods', { count: filtered.length })}</p>

      {/* 店内商品网格 */}
      {pageItems.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">{t('mallPc.shop.empty')}</p>
      ) : (
        <div id="mpc-shop-goods" className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {pageItems.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
      <Pagination page={page} total={totalPages} onChange={changePage} />
    </div>
  )
}

function FollowedShops({ onPick }: { onPick: (id: string) => void }) {
  const { t } = useTranslation()
  const store = useStore()
  const list = SHOPS.filter((s) => store.followedShops.includes(s.id))

  if (list.length === 0) {
    return <p className="py-12 text-center text-sm text-muted-foreground">{t('mallPc.shop.followEmpty')}</p>
  }
  return (
    <ul className="mt-4 grid gap-3 sm:grid-cols-2">
      {list.map((s) => (
        <li key={s.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
          <span
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-white"
            style={{ background: `linear-gradient(135deg, var(--mpc-art-${s.art}a), var(--mpc-art-${s.art}b))` }}
          >
            <s.icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{t(s.nameKey)}</p>
            <p className="text-xs text-muted-foreground">
              {t('mallPc.shop.fans', { fans: formatFans(s.fans) })} · {t(s.catKey)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPick(s.id)}
            className="min-h-9 shrink-0 rounded-full border border-[var(--mpc-red)] px-3 text-xs text-[var(--mpc-red)] transition hover:bg-[var(--mpc-red-soft)]"
          >
            {t('mallPc.shop.visit')}
          </button>
        </li>
      ))}
    </ul>
  )
}

export function ShopModal() {
  const { t } = useTranslation()
  const store = useStore()
  const [view, setView] = useState<'shop' | 'followed'>('shop')
  const shop = store.shopId ? SHOP_MAP[store.shopId] : null

  // 打开新店铺时回到店铺视图
  useEffect(() => {
    if (store.shopId) setView('shop')
  }, [store.shopId])

  if (!shop) return null

  return (
    <Modal open={!!shop} onClose={store.closeShop} width="max-w-3xl" title={view === 'followed' ? t('mallPc.shop.followedList') : t(shop.nameKey)}>
      {/* 视图切换：店铺主页 / 我关注的店铺 */}
      <div className="mb-3 flex gap-2">
        <button
          type="button"
          onClick={() => setView('shop')}
          data-active={view === 'shop'}
          className={`mpc-tab min-h-9 px-1 text-sm font-medium transition ${
            view === 'shop' ? 'text-[var(--mpc-red)]' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {t('mallPc.shop.viewShop')}
        </button>
        <button
          type="button"
          onClick={() => setView('followed')}
          data-active={view === 'followed'}
          className={`mpc-tab min-h-9 px-1 text-sm font-medium transition ${
            view === 'followed' ? 'text-[var(--mpc-red)]' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          {t('mallPc.shop.followedList')} ({store.followedShops.length})
        </button>
      </div>

      {view === 'followed' ? (
        <FollowedShops
          onPick={(id) => {
            store.openShop(id) // 切换到对应店铺（重置 view 到 shop）
          }}
        />
      ) : (
        <>
          <ShopHeader shop={shop} />
          <ShopProducts shop={shop} />
        </>
      )}
    </Modal>
  )
}

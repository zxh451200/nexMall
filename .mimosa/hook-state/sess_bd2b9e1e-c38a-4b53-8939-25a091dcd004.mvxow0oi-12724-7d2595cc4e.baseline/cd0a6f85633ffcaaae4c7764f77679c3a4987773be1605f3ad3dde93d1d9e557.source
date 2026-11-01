/**
 * mall-pc 页面内全局状态：登录态、购物车、收藏、优惠券、搜索/分类筛选、弹层开关。
 * 全部为纯前端 mock 状态，购物车/收藏/已领券持久化到 localStorage，不接任何后端接口。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { PRODUCT_MAP, type Product } from './data'

export interface CartItem {
  productId: string
  spec: string // i18n key
  qty: number
  checked: boolean
}

export interface CatFilter {
  cat: string
  sub?: string
}

/** 收货地区（省/市/区 mock，中文名走 data.ts 的 REGIONS，不走 i18n） */
export interface Region {
  p: string
  c: string
  d: string
}

/** 加购成功提示条（京东式，页面顶部滑下）携带的数据 */
export interface AddBannerInfo {
  productId: string
  qty: number
}

interface StoreMsg {
  id: string
  read: boolean
}

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 演示页：存储失败静默忽略 */
  }
}

export type DetailTab = 'reviews' | 'info' | 'specs' | 'service' | 'also' | 'qa'

interface StoreValue {
  loggedIn: boolean
  login: () => void
  logout: () => void
  search: string
  setSearch: (s: string) => void
  catFilter: CatFilter | null
  setCatFilter: (f: CatFilter | null) => void
  clearFilters: () => void
  cart: CartItem[]
  addToCart: (productId: string, spec: string, qty: number) => void
  setQty: (productId: string, spec: string, qty: number) => void
  removeItem: (productId: string, spec: string) => void
  toggleChecked: (productId: string, spec: string) => void
  setAllChecked: (v: boolean) => void
  cartCount: number
  cartSubtotal: number
  /** 结算区展示的 PLUS 会员已省金额（勾选中的会员价商品节省合计） */
  cartSavings: number
  favorites: string[]
  toggleFavorite: (id: string) => void
  claimedCoupons: string[]
  claimCoupon: (id: string) => boolean
  cartCoupon: string | null
  setCartCoupon: (id: string | null) => void
  detail: Product | null
  detailTab: DetailTab
  setDetailTab: (tab: DetailTab) => void
  openDetail: (p: Product, tab?: DetailTab) => void
  closeDetail: () => void
  cartOpen: boolean
  setCartOpen: (v: boolean) => void
  favOpen: boolean
  setFavOpen: (v: boolean) => void
  shopId: string | null
  openShop: (id: string) => void
  closeShop: () => void
  followedShops: string[]
  toggleFollowShop: (id: string) => void
  messages: StoreMsg[]
  unread: number
  markMsgRead: (id: string) => void
  markAllRead: () => void
  /** PLUS 会员体系 */
  isPlus: boolean
  activatePlus: () => void
  plusOpen: boolean
  openPlus: () => void
  closePlus: () => void
  /** 直播间 */
  liveRoomId: string | null
  openLive: (id: string) => void
  closeLive: () => void
  /** 关注的主播（持久化） */
  followedStreamers: string[]
  toggleFollowStreamer: (id: string) => void
  toastKey: string | null
  showToast: (key: string) => void
  /** 购物车角标弹跳计数：飞入购物车动画落点时 +1（触发 SiteHeader 角标重放弹跳动画） */
  cartPulse: number
  pulseCart: () => void
  /** 顶部加购成功提示条（京东式）：飞入动画开始时展示，3s 自动收起 */
  addBanner: AddBannerInfo | null
  showAddBanner: (info: AddBannerInfo) => void
  hideAddBanner: () => void
  /** 收货地区（配送至三级联动选择结果，null = 未改过、展示默认文案） */
  region: Region | null
  setRegion: (r: Region) => void
}

const StoreCtx = createContext<StoreValue | null>(null)

const LS_CART = 'mallPc.cart'
const LS_FAV = 'mallPc.favorites'
const LS_COUPONS = 'mallPc.coupons'
const LS_FOLLOW_SHOPS = 'mallPc.followedShops'
const LS_IS_PLUS = 'mallPc.isPlus'
const LS_FOLLOW_STREAMERS = 'mallPc.followedStreamers'

export function StoreProvider({ children }: { children: ReactNode }) {
  const [loggedIn, setLoggedIn] = useState(false)
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilterRaw] = useState<CatFilter | null>(null)
  const [cart, setCart] = useState<CartItem[]>(() => load<CartItem[]>(LS_CART, []))
  const [favorites, setFavorites] = useState<string[]>(() => load<string[]>(LS_FAV, []))
  const [claimedCoupons, setClaimedCoupons] = useState<string[]>(() => load<string[]>(LS_COUPONS, []))
  const [cartCoupon, setCartCoupon] = useState<string | null>(null)
  const [detail, setDetail] = useState<Product | null>(null)
  const [detailTab, setDetailTab] = useState<DetailTab>('reviews')
  const [cartOpen, setCartOpen] = useState(false)
  const [favOpen, setFavOpen] = useState(false)
  const [shopId, setShopId] = useState<string | null>(null)
  const [followedShops, setFollowedShops] = useState<string[]>(() => load<string[]>(LS_FOLLOW_SHOPS, []))
  const [isPlus, setIsPlus] = useState<boolean>(() => load<boolean>(LS_IS_PLUS, false))
  const [plusOpen, setPlusOpen] = useState(false)
  const [liveRoomId, setLiveRoomId] = useState<string | null>(null)
  const [followedStreamers, setFollowedStreamers] = useState<string[]>(() => load<string[]>(LS_FOLLOW_STREAMERS, []))
  const [messages, setMessages] = useState<StoreMsg[]>(() => [
    { id: 'm1', read: false },
    { id: 'm2', read: false },
    { id: 'm3', read: false },
  ])
  const [toastKey, setToastKey] = useState<string | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [cartPulse, setCartPulse] = useState(0)
  const [addBanner, setAddBanner] = useState<AddBannerInfo | null>(null)
  const addBannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [region, setRegionState] = useState<Region | null>(null)

  useEffect(() => save(LS_CART, cart), [cart])
  useEffect(() => save(LS_FAV, favorites), [favorites])
  useEffect(() => save(LS_COUPONS, claimedCoupons), [claimedCoupons])
  useEffect(() => save(LS_FOLLOW_SHOPS, followedShops), [followedShops])
  useEffect(() => save(LS_IS_PLUS, isPlus), [isPlus])
  useEffect(() => save(LS_FOLLOW_STREAMERS, followedStreamers), [followedStreamers])

  const showToast = useCallback((key: string) => {
    setToastKey(key)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToastKey(null), 2200)
  }, [])

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    if (addBannerTimer.current) clearTimeout(addBannerTimer.current)
  }, [])

  const pulseCart = useCallback(() => setCartPulse((n) => n + 1), [])

  const hideAddBanner = useCallback(() => {
    if (addBannerTimer.current) clearTimeout(addBannerTimer.current)
    setAddBanner(null)
  }, [])

  const showAddBanner = useCallback((info: AddBannerInfo) => {
    if (addBannerTimer.current) clearTimeout(addBannerTimer.current)
    setAddBanner(info)
    addBannerTimer.current = setTimeout(() => setAddBanner(null), 3200)
  }, [])

  const setRegion = useCallback((r: Region) => setRegionState(r), [])

  const addToCart = useCallback((productId: string, spec: string, qty: number) => {
    setCart((prev) => {
      const i = prev.findIndex((x) => x.productId === productId && x.spec === spec)
      if (i >= 0) {
        const next = [...prev]
        next[i] = { ...next[i], qty: Math.min(99, next[i].qty + qty), checked: true }
        return next
      }
      return [...prev, { productId, spec, qty, checked: true }]
    })
  }, [])

  const setQty = useCallback((productId: string, spec: string, qty: number) => {
    setCart((prev) =>
      prev.map((x) => (x.productId === productId && x.spec === spec ? { ...x, qty: Math.max(1, Math.min(99, qty)) } : x)),
    )
  }, [])

  const removeItem = useCallback((productId: string, spec: string) => {
    setCart((prev) => prev.filter((x) => !(x.productId === productId && x.spec === spec)))
  }, [])

  const toggleChecked = useCallback((productId: string, spec: string) => {
    setCart((prev) => prev.map((x) => (x.productId === productId && x.spec === spec ? { ...x, checked: !x.checked } : x)))
  }, [])

  const setAllChecked = useCallback((v: boolean) => {
    setCart((prev) => prev.map((x) => ({ ...x, checked: v })))
  }, [])

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }, [])

  const claimCoupon = useCallback((id: string) => {
    let ok = false
    setClaimedCoupons((prev) => {
      if (prev.includes(id)) return prev
      ok = true
      return [...prev, id]
    })
    return ok || claimedCoupons.includes(id)
  }, [claimedCoupons])

  const clearFilters = useCallback(() => {
    setSearch('')
    setCatFilterRaw(null)
  }, [])

  const setCatFilter = useCallback((f: CatFilter | null) => {
    setSearch('')
    setCatFilterRaw(f)
  }, [])

  const cartCount = useMemo(() => cart.reduce((n, x) => n + x.qty, 0), [cart])

  /** 勾选商品应付合计：开通 PLUS 后会员价商品按 plusPrice 计 */
  const cartSubtotal = useMemo(
    () =>
      cart
        .filter((x) => x.checked)
        .reduce((sum, x) => {
          const p = PRODUCT_MAP[x.productId]
          if (!p) return sum
          const unit = isPlus && p.plusPrice ? p.plusPrice : p.price
          return sum + unit * x.qty
        }, 0),
    [cart, isPlus],
  )

  /** PLUS 会员已省金额：勾选中的会员价商品（原价 - 会员价）× 数量 */
  const cartSavings = useMemo(() => {
    if (!isPlus) return 0
    return cart
      .filter((x) => x.checked)
      .reduce((sum, x) => {
        const p = PRODUCT_MAP[x.productId]
        return p?.plusPrice ? sum + (p.price - p.plusPrice) * x.qty : sum
      }, 0)
  }, [cart, isPlus])

  const markMsgRead = useCallback((id: string) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, read: true } : m)))
  }, [])

  const markAllRead = useCallback(() => setMessages((prev) => prev.map((m) => ({ ...m, read: true }))), [])

  const unread = messages.filter((m) => !m.read).length

  const openDetail = useCallback((p: Product, tab?: DetailTab) => {
    setDetail(p)
    setDetailTab(tab ?? 'reviews') // 京东新版：打开即见「大家评」
  }, [])

  const openShop = useCallback((id: string) => {
    setDetail(null)
    setShopId(id)
  }, [])

  const toggleFollowShop = useCallback(
    (id: string) => {
      const next = followedShops.includes(id) ? followedShops.filter((x) => x !== id) : [...followedShops, id]
      setFollowedShops(next)
      showToast(next.includes(id) ? 'mallPc.toast.followed' : 'mallPc.toast.unfollowed')
    },
    [followedShops, showToast],
  )

  const toggleFollowStreamer = useCallback(
    (id: string) => {
      const next = followedStreamers.includes(id) ? followedStreamers.filter((x) => x !== id) : [...followedStreamers, id]
      setFollowedStreamers(next)
      showToast(next.includes(id) ? 'mallPc.live.toastFollow' : 'mallPc.live.toastUnfollow')
    },
    [followedStreamers, showToast],
  )

  const activatePlus = useCallback(() => setIsPlus(true), [])
  const openPlus = useCallback(() => setPlusOpen(true), [])
  const closePlus = useCallback(() => setPlusOpen(false), [])
  const openLive = useCallback((id: string) => setLiveRoomId(id), [])
  const closeLive = useCallback(() => setLiveRoomId(null), [])

  const value: StoreValue = {
    loggedIn,
    login: () => setLoggedIn(true),
    logout: () => setLoggedIn(false),
    search,
    setSearch,
    catFilter,
    setCatFilter,
    clearFilters,
    cart,
    addToCart,
    setQty,
    removeItem,
    toggleChecked,
    setAllChecked,
    cartCount,
    cartSubtotal,
    cartSavings,
    favorites,
    toggleFavorite,
    claimedCoupons,
    claimCoupon,
    cartCoupon,
    setCartCoupon,
    detail,
    detailTab,
    setDetailTab,
    openDetail,
    closeDetail: () => setDetail(null),
    cartOpen,
    setCartOpen,
    favOpen,
    setFavOpen,
    shopId,
    openShop,
    closeShop: () => setShopId(null),
    followedShops,
    toggleFollowShop,
    messages,
    unread,
    markMsgRead,
    markAllRead,
    isPlus,
    activatePlus,
    plusOpen,
    openPlus,
    closePlus,
    liveRoomId,
    openLive,
    closeLive,
    followedStreamers,
    toggleFollowStreamer,
    toastKey,
    showToast,
    cartPulse,
    pulseCart,
    addBanner,
    showAddBanner,
    hideAddBanner,
    region,
    setRegion,
  }

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used within StoreProvider')
  return ctx
}

// mall-mp 全局状态：zustand + localStorage 持久化（购物车/收藏/登录态/券/地址/订单/评价/物流进度）
import { useTranslation } from 'react-i18next'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  INITIAL_ADDRESSES,
  LOGI_STAGES,
  initialOrders,
  mockQas,
  mockReviews,
  productById,
  type Address,
  type LangText,
  type Order,
  type OrderItem,
  type Product,
  type Review,
  type Sku,
} from './data'

export type TabKey = 'home' | 'category' | 'cart' | 'mine'
export type ViewKey = 'search' | 'orders' | 'orderDetail' | 'favorites' | 'coupons' | 'addresses'

/** 客服 IM 消息（仅内存，不入库） */
export interface ImMsg {
  id: string
  from: 'me' | 'bot'
  text: string
  time: number
}

export interface CartLine {
  key: string
  productId: string
  skuId: string
  qty: number
  selected: boolean
}

export interface SettleItem {
  productId: string
  skuId: string
  qty: number
}

/** 我在「问大家」提交的问题（仅会话内，不入库） */
export interface MyQa {
  id: string
  productId: string
  question: string
  /** true = 等待回答；3 秒后由 resolveQa 填入模拟回答 */
  pending: boolean
  answer: LangText | null
}

/** 收银台待支付信息（结算浮层提交后暂存，支付成功才真正下单） */
export interface PendingPay {
  items: OrderItem[]
  couponAmount: number
  fromCart: boolean
  /** 应付总额 */
  total: number
}

interface MallState {
  // —— 持久化 ——
  loggedIn: boolean
  nickname: string
  cart: CartLine[]
  favorites: string[]
  claimedCoupons: string[]
  addresses: Address[]
  selectedAddressId: string
  orders: Order[]
  /** 我提交的商品评价（持久化，插入详情评价列表顶部） */
  myReviews: Review[]
  /** 点过赞的评价 id（持久化） */
  likedReviewIds: string[]
  /** 订单物流节点推进记录（持久化，key=订单号，value=LOGI_STAGES 下标） */
  logiSteps: Record<string, number>
  /** PLUS 会员开通状态（持久化） */
  isPlus: boolean
  /** 已关注的直播间（持久化） */
  followedLives: string[]
  // —— 会话内 ——
  tab: TabKey
  view: ViewKey | null
  orderDetailId: string | null
  detailId: string | null
  settleItems: SettleItem[] | null // null = 从购物车结算
  categoryFocus: string | null
  pulse: number // 加购脉冲，驱动角标动画与 +1 飘字
  /** 客服 IM 浮层开关与消息（内存） */
  imOpen: boolean
  imMsgs: ImMsg[]
  imTyping: boolean
  /** PLUS 会员浮层 */
  plusOpen: boolean
  /** 当前打开的直播间 id */
  liveOpen: string | null
  /** 我提交的问大家问题（内存） */
  myQas: MyQa[]
  /** 收银台浮层与待支付数据 */
  cashierOpen: boolean
  pendingPay: PendingPay | null

  setTab: (t: TabKey) => void
  openView: (v: ViewKey) => void
  back: () => void
  openOrderDetail: (id: string) => void
  openDetail: (productId: string) => void
  closeDetail: () => void
  openSettle: (items: SettleItem[] | null) => void
  closeSettle: () => void
  focusCategory: (cat: string) => void
  clearCategoryFocus: () => void
  bumpPulse: () => void

  login: () => void
  logout: () => void
  addToCart: (productId: string, skuId: string, qty: number) => void
  updateQty: (key: string, delta: number) => void
  removeLine: (key: string) => void
  toggleLine: (key: string) => void
  toggleAllLines: () => void
  toggleFavorite: (productId: string) => string // 返回 'add' | 'remove'
  claimCoupon: (id: string) => boolean
  addAddress: (name: string, phone: string, addr: string, zh: boolean) => void
  setDefaultAddress: (id: string) => void
  selectAddress: (id: string) => void
  placeOrder: (items: OrderItem[], couponAmount: number, fromCart: boolean) => Order
  confirmReceive: (orderId: string) => void
  clearCart: () => void
  /** 提交订单评价：评价入列表顶部 + 订单标记已评价 */
  submitReview: (orderId: string, productId: string, star: number, content: string) => void
  /** 点赞/取消点赞一条评价，返回 'like' | 'unlike' */
  toggleReviewLike: (reviewId: string) => 'like' | 'unlike'
  /** 模拟刷新物流：待收货订单轨迹推进一个节点，返回是否推进成功 */
  advanceLogi: (orderId: string) => boolean
  openIm: () => void
  closeIm: () => void
  /** 发送 IM 消息；reply 由调用方（含 i18n）生成，800ms 打字动画后由机器人发出 */
  sendIm: (text: string, reply: string) => void
  /** PLUS 会员：开通（组件先自行 loading，再调用置 true） */
  activatePlus: () => void
  openPlus: () => void
  closePlus: () => void
  /** 直播间 */
  openLive: (id: string) => void
  closeLive: () => void
  /** 关注/取关直播间，返回 'follow' | 'unfollow' */
  toggleFollowLive: (id: string) => 'follow' | 'unfollow'
  /** 问大家：提交我的问题（置顶等待回答） */
  addQa: (productId: string, question: string) => void
  /** 问大家：3 秒后由组件调用，为我的问题填入模拟回答 */
  resolveQa: (id: string) => void
  /** 收银台：结算提交后暂存待支付信息并打开收银台 */
  openCashier: (p: PendingPay) => void
  /** 收银台：取消支付回结算浮层（订单不生成） */
  closeCashier: () => void
}

const addressText = (a: Address | undefined, zh: boolean) =>
  a ? `${a.name} ${a.phone} ${zh ? a.addr.zh : a.addr.en}` : ''

export const useMall = create<MallState>()(
  persist(
    (set, get) => ({
      loggedIn: false,
      nickname: '',
      cart: [],
      favorites: [],
      claimedCoupons: [],
      addresses: INITIAL_ADDRESSES,
      selectedAddressId: INITIAL_ADDRESSES[0].id,
      orders: initialOrders(),
      myReviews: [],
      likedReviewIds: [],
      logiSteps: {},
      isPlus: false,
      followedLives: [],

      tab: 'home',
      view: null,
      orderDetailId: null,
      detailId: null,
      settleItems: null,
      categoryFocus: null,
      pulse: 0,
      imOpen: false,
      imMsgs: [],
      imTyping: false,
      plusOpen: false,
      liveOpen: null,
      myQas: [],
      cashierOpen: false,
      pendingPay: null,

      setTab: (t) => set({ tab: t, view: null }),
      openView: (v) => set({ view: v }),
      back: () => set({ view: null, orderDetailId: null }),
      openOrderDetail: (id) => set({ view: 'orderDetail', orderDetailId: id }),
      openDetail: (productId) => set({ detailId: productId }),
      closeDetail: () => set({ detailId: null }),
      openSettle: (items) => set({ settleItems: items, detailId: null }),
      closeSettle: () => set({ settleItems: null }),
      focusCategory: (cat) => set({ tab: 'category', view: null, categoryFocus: cat }),
      clearCategoryFocus: () => set({ categoryFocus: null }),
      bumpPulse: () => set((s) => ({ pulse: s.pulse + 1 })),

      login: () => set({ loggedIn: true, nickname: '星选星卡用户' }),
      logout: () => set({ loggedIn: false, nickname: '' }),

      addToCart: (productId, skuId, qty) =>
        set((s) => {
          const key = `${productId}:${skuId}`
          const exists = s.cart.find((l) => l.key === key)
          const cart = exists
            ? s.cart.map((l) => (l.key === key ? { ...l, qty: l.qty + qty, selected: true } : l))
            : [...s.cart, { key, productId, skuId, qty, selected: true }]
          return { cart, pulse: s.pulse + 1 }
        }),

      updateQty: (key, delta) =>
        set((s) => ({
          cart: s.cart.map((l) =>
            l.key === key ? { ...l, qty: Math.max(1, l.qty + delta) } : l,
          ),
        })),

      removeLine: (key) => set((s) => ({ cart: s.cart.filter((l) => l.key !== key) })),

      toggleLine: (key) =>
        set((s) => ({
          cart: s.cart.map((l) => (l.key === key ? { ...l, selected: !l.selected } : l)),
        })),

      toggleAllLines: () =>
        set((s) => {
          const all = s.cart.length > 0 && s.cart.every((l) => l.selected)
          return { cart: s.cart.map((l) => ({ ...l, selected: !all })) }
        }),

      toggleFavorite: (productId) => {
        const has = get().favorites.includes(productId)
        set((s) => ({
          favorites: has ? s.favorites.filter((f) => f !== productId) : [productId, ...s.favorites],
        }))
        return has ? 'remove' : 'add'
      },

      claimCoupon: (id) => {
        if (get().claimedCoupons.includes(id)) return false
        set((s) => ({ claimedCoupons: [...s.claimedCoupons, id] }))
        return true
      },

      addAddress: (name, phone, addr, zh) =>
        set((s) => {
          const a: Address = { id: `a${Date.now()}`, name, phone, addr: { zh: addr, en: addr }, isDefault: s.addresses.length === 0 }
          return { addresses: [...s.addresses, a] }
        }),

      setDefaultAddress: (id) =>
        set((s) => ({
          addresses: s.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
          selectedAddressId: id,
        })),

      selectAddress: (id) => set({ selectedAddressId: id }),

      placeOrder: (items, couponAmount, fromCart) => {
        const state = get()
        const addr = state.addresses.find((a) => a.id === state.selectedAddressId)
        const total = Math.max(
          0,
          items.reduce((sum, it) => sum + it.price * it.qty, 0) - couponAmount,
        )
        const order: Order = {
          id: `SO${Date.now()}`,
          items,
          total,
          status: 'pendingReceive',
          createdAt: Date.now(),
          addressText: addressText(addr, true),
          couponAmount,
          logiCompany: '星速物流',
          logiNo: `XS${Date.now().toString().slice(-10)}`,
          logiStep: 0,
        }
        set((s) => ({
          orders: [order, ...s.orders],
          cart: fromCart
            ? s.cart.filter(
                (l) => !items.some((it) => it.productId === l.productId && it.skuId === l.skuId),
              )
            : s.cart,
        }))
        return order
      },

      confirmReceive: (orderId) =>
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === orderId ? { ...o, status: 'done', logiStep: LOGI_STAGES.length - 1 } : o,
          ),
        })),

      clearCart: () => set({ cart: [] }),

      submitReview: (orderId, productId, star, content) =>
        set((s) => {
          const review: Review = {
            id: `my-r${Date.now()}`,
            productId,
            user: (s.nickname || '星卡用户').slice(0, 1) + '**',
            hue: 350,
            star,
            content: { zh: content, en: content },
            timeAgo: { zh: '刚刚', en: 'just now' },
            spec: { zh: '我的评价', en: 'My review' },
            likes: 0,
            images: [],
            mine: true,
          }
          return {
            myReviews: [review, ...s.myReviews],
            orders: s.orders.map((o) => (o.id === orderId ? { ...o, reviewed: true } : o)),
          }
        }),

      toggleReviewLike: (reviewId) => {
        const liked = get().likedReviewIds.includes(reviewId)
        set((s) => ({
          likedReviewIds: liked
            ? s.likedReviewIds.filter((i) => i !== reviewId)
            : [...s.likedReviewIds, reviewId],
        }))
        return liked ? 'unlike' : 'like'
      },

      advanceLogi: (orderId) => {
        const s = get()
        const order = s.orders.find((o) => o.id === orderId)
        if (!order || order.status !== 'pendingReceive') return false
        const cur = s.logiSteps[orderId] ?? order.logiStep ?? 0
        const next = Math.min(cur + 1, LOGI_STAGES.length - 2) // 待收货最多推进到「派送中」
        if (next === cur) return false
        set((st) => ({ logiSteps: { ...st.logiSteps, [orderId]: next } }))
        return true
      },

      openIm: () => set({ imOpen: true }),

      closeIm: () => set({ imOpen: false }),

      sendIm: (text, reply) => {
        set((s) => ({
          imMsgs: [
            ...s.imMsgs,
            { id: `im-u${Date.now()}`, from: 'me' as const, text, time: Date.now() },
          ],
          imTyping: true,
        }))
        window.setTimeout(() => {
          set((s) => ({
            imTyping: false,
            imMsgs: [
              ...s.imMsgs,
              { id: `im-b${Date.now()}`, from: 'bot' as const, text: reply, time: Date.now() },
            ],
          }))
        }, 800)
      },

      activatePlus: () => set({ isPlus: true, plusOpen: false }),

      openPlus: () => set({ plusOpen: true }),

      closePlus: () => set({ plusOpen: false }),

      openLive: (id) => set({ liveOpen: id, detailId: null }),

      closeLive: () => set({ liveOpen: null }),

      toggleFollowLive: (id) => {
        const has = get().followedLives.includes(id)
        set((s) => ({
          followedLives: has
            ? s.followedLives.filter((f) => f !== id)
            : [...s.followedLives, id],
        }))
        return has ? 'unfollow' : 'follow'
      },

      addQa: (productId, question) =>
        set((s) => ({
          myQas: [
            {
              id: `my-qa${Date.now()}`,
              productId,
              question,
              pending: true,
              answer: null,
            },
            ...s.myQas,
          ],
        })),

      resolveQa: (id) =>
        set((s) => ({
          myQas: s.myQas.map((q) => {
            if (q.id !== id || !q.pending) return q
            const mock = mockQas(q.productId)
            const ans = mock[0]?.answers[0]
            return { ...q, pending: false, answer: ans ? ans.content : null }
          }),
        })),

      openCashier: (p) => set({ cashierOpen: true, pendingPay: p }),

      closeCashier: () => set({ cashierOpen: false, pendingPay: null }),
    }),
    {
      name: 'mall-mp-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        loggedIn: s.loggedIn,
        nickname: s.nickname,
        cart: s.cart,
        favorites: s.favorites,
        claimedCoupons: s.claimedCoupons,
        addresses: s.addresses,
        selectedAddressId: s.selectedAddressId,
        orders: s.orders,
        myReviews: s.myReviews,
        likedReviewIds: s.likedReviewIds,
        logiSteps: s.logiSteps,
        isPlus: s.isPlus,
        followedLives: s.followedLives,
      }),
    },
  ),
)

/** 语言判断 hook：LangText 取值用 */
export function useZh() {
  const { i18n } = useTranslation()
  return i18n.language.toLowerCase().startsWith('zh')
}

export function useCartCount() {
  return useMall((s) => s.cart.reduce((n, l) => n + l.qty, 0))
}

export interface CartDetail {
  line: CartLine
  product: Product
  sku: Sku
  unitPrice: number
}

export function cartLinesDetail(lines: CartLine[]): CartDetail[] {
  const out: CartDetail[] = []
  for (const l of lines) {
    const p = productById(l.productId)
    const skuDef = p?.skus.find((s) => s.id === l.skuId)
    if (!p || !skuDef) continue
    out.push({ line: l, product: p, sku: skuDef, unitPrice: p.price + skuDef.delta })
  }
  return out
}

/** 商品的评价列表：我的评价置顶，其余为 mock 评价 */
export function reviewsFor(productId: string, myReviews: Review[]): Review[] {
  const mine = myReviews.filter((r) => r.productId === productId)
  return [...mine, ...mockReviews(productId)]
}

/** 订单当前物流节点下标（刷新推进记录优先于订单字段） */
export function logiStepOf(order: Order, logiSteps: Record<string, number>): number {
  return logiSteps[order.id] ?? order.logiStep ?? (order.status === 'done' ? 4 : 0)
}

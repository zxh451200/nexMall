/**
 * mall-pc 演示页 mock 数据。
 * 所有文案（商品名、分类、活动语）均通过 i18n key（mallPc.prod.* / mallPc.cat.* / mallPc.sub.* 等）提供中英文，
 * 图片全部使用内联 SVG 占位（见 ArtImage），不外链任何图片资源。
 */
import type { LucideIcon } from 'lucide-react'
import {
  Apple,
  Baby,
  BedDouble,
  Blocks,
  BookOpen,
  CookingPot,
  Droplet,
  Headphones,
  Lamp,
  Laptop,
  Refrigerator,
  Shirt,
  Smartphone,
  Sofa,
  Speaker,
  Sparkles,
  Tv,
  WashingMachine,
} from 'lucide-react'

export interface SubCat {
  id: string
  nameKey: string
}

export interface Cat {
  id: string
  nameKey: string
  icon: LucideIcon
  children: SubCat[]
}

export interface SpecGroup {
  labelKey: string
  options: string[] // i18n keys
}

export interface Product {
  id: string
  nameKey: string
  price: number
  original: number
  sales: number
  rating: number
  cat: string
  sub: string
  icon: LucideIcon
  art: number // ArtImage 调色板编号 1..6
  shop: string // 所属店铺 id
  flash?: { price: number; sold: number; total: number }
  plusPrice?: number // PLUS 会员价（部分商品专享，见 PLUS_PRICES）
  photos?: string[] // 免费图库真实照片（web/src/assets/mall/，由 photos.ts 挂载；缺失时回退渐变占位）
}

export interface Shop {
  id: string
  nameKey: string
  slogKey: string // 店铺标语（banner 副文案）
  catKey: string // 主营分类
  rating: number
  fans: number
  art: number // logo / banner 渐变调色板编号 1..6
  icon: LucideIcon
}

export interface Review {
  id: string
  productId: string
  user: string // 打码昵称（mock 用户数据，不走 i18n）
  star: number // 1..5
  time: string // YYYY-MM-DD
  spec: string // 购买规格（SPEC_OPTIONS 中的 i18n key）
  contentKey: string // 评价正文 i18n key
  likes: number
  images: number[] // 晒单图 ArtImage variant 编号，空数组 = 无图
  replyKey?: string // 商家追评 i18n key
}

export interface Banner {
  id: string
  titleKey: string
  subKey: string
  ctaKey: string
  tone: number // chart token 编号 1..5
  photo?: string // banner 背景真实照片（缺失时回退 tone 渐变）
}

export interface Coupon {
  id: string
  titleKey: string
  scopeKey: string
  min: number
  off: number
}

export interface NoticeItem {
  id: string
  titleKey: string
  bodyKey: string
}

export interface HotWord {
  key: string
  labelKey: string
}

export const SPEC_LABEL_KEY = 'mallPc.detail.specLabel'
export const SPEC_OPTIONS = [
  'mallPc.spec.optA',
  'mallPc.spec.optB',
  'mallPc.spec.optC',
  'mallPc.spec.optD',
]

export const CATEGORIES: Cat[] = [
  {
    id: 'c1',
    nameKey: 'mallPc.cat.c1',
    icon: Smartphone,
    children: [
      { id: 'c1s1', nameKey: 'mallPc.sub.c1s1' },
      { id: 'c1s2', nameKey: 'mallPc.sub.c1s2' },
      { id: 'c1s3', nameKey: 'mallPc.sub.c1s3' },
      { id: 'c1s4', nameKey: 'mallPc.sub.c1s4' },
      { id: 'c1s5', nameKey: 'mallPc.sub.c1s5' },
      { id: 'c1s6', nameKey: 'mallPc.sub.c1s6' },
      { id: 'c1s7', nameKey: 'mallPc.sub.c1s7' },
      { id: 'c1s8', nameKey: 'mallPc.sub.c1s8' },
      { id: 'c1s9', nameKey: 'mallPc.sub.c1s9' },
      { id: 'c1s10', nameKey: 'mallPc.sub.c1s10' },
      { id: 'c1s11', nameKey: 'mallPc.sub.c1s11' },
      { id: 'c1s12', nameKey: 'mallPc.sub.c1s12' },
    ],
  },
  {
    id: 'c2',
    nameKey: 'mallPc.cat.c2',
    icon: Tv,
    children: [
      { id: 'c2s1', nameKey: 'mallPc.sub.c2s1' },
      { id: 'c2s2', nameKey: 'mallPc.sub.c2s2' },
      { id: 'c2s3', nameKey: 'mallPc.sub.c2s3' },
      { id: 'c2s4', nameKey: 'mallPc.sub.c2s4' },
      { id: 'c2s5', nameKey: 'mallPc.sub.c2s5' },
      { id: 'c2s6', nameKey: 'mallPc.sub.c2s6' },
      { id: 'c2s7', nameKey: 'mallPc.sub.c2s7' },
      { id: 'c2s8', nameKey: 'mallPc.sub.c2s8' },
      { id: 'c2s9', nameKey: 'mallPc.sub.c2s9' },
    ],
  },
  {
    id: 'c3',
    nameKey: 'mallPc.cat.c3',
    icon: Shirt,
    children: [
      { id: 'c3s1', nameKey: 'mallPc.sub.c3s1' },
      { id: 'c3s2', nameKey: 'mallPc.sub.c3s2' },
      { id: 'c3s3', nameKey: 'mallPc.sub.c3s3' },
      { id: 'c3s4', nameKey: 'mallPc.sub.c3s4' },
      { id: 'c3s5', nameKey: 'mallPc.sub.c3s5' },
      { id: 'c3s6', nameKey: 'mallPc.sub.c3s6' },
      { id: 'c3s7', nameKey: 'mallPc.sub.c3s7' },
      { id: 'c3s8', nameKey: 'mallPc.sub.c3s8' },
      { id: 'c3s9', nameKey: 'mallPc.sub.c3s9' },
    ],
  },
  {
    id: 'c4',
    nameKey: 'mallPc.cat.c4',
    icon: Sparkles,
    children: [
      { id: 'c4s1', nameKey: 'mallPc.sub.c4s1' },
      { id: 'c4s2', nameKey: 'mallPc.sub.c4s2' },
      { id: 'c4s3', nameKey: 'mallPc.sub.c4s3' },
      { id: 'c4s4', nameKey: 'mallPc.sub.c4s4' },
      { id: 'c4s5', nameKey: 'mallPc.sub.c4s5' },
      { id: 'c4s6', nameKey: 'mallPc.sub.c4s6' },
      { id: 'c4s7', nameKey: 'mallPc.sub.c4s7' },
      { id: 'c4s8', nameKey: 'mallPc.sub.c4s8' },
      { id: 'c4s9', nameKey: 'mallPc.sub.c4s9' },
    ],
  },
  {
    id: 'c5',
    nameKey: 'mallPc.cat.c5',
    icon: Apple,
    children: [
      { id: 'c5s1', nameKey: 'mallPc.sub.c5s1' },
      { id: 'c5s2', nameKey: 'mallPc.sub.c5s2' },
      { id: 'c5s3', nameKey: 'mallPc.sub.c5s3' },
      { id: 'c5s4', nameKey: 'mallPc.sub.c5s4' },
      { id: 'c5s5', nameKey: 'mallPc.sub.c5s5' },
      { id: 'c5s6', nameKey: 'mallPc.sub.c5s6' },
      { id: 'c5s7', nameKey: 'mallPc.sub.c5s7' },
      { id: 'c5s8', nameKey: 'mallPc.sub.c5s8' },
      { id: 'c5s9', nameKey: 'mallPc.sub.c5s9' },
    ],
  },
  {
    id: 'c6',
    nameKey: 'mallPc.cat.c6',
    icon: Sofa,
    children: [
      { id: 'c6s1', nameKey: 'mallPc.sub.c6s1' },
      { id: 'c6s2', nameKey: 'mallPc.sub.c6s2' },
      { id: 'c6s3', nameKey: 'mallPc.sub.c6s3' },
      { id: 'c6s4', nameKey: 'mallPc.sub.c6s4' },
      { id: 'c6s5', nameKey: 'mallPc.sub.c6s5' },
      { id: 'c6s6', nameKey: 'mallPc.sub.c6s6' },
      { id: 'c6s7', nameKey: 'mallPc.sub.c6s7' },
      { id: 'c6s8', nameKey: 'mallPc.sub.c6s8' },
      { id: 'c6s9', nameKey: 'mallPc.sub.c6s9' },
    ],
  },
  {
    id: 'c7',
    nameKey: 'mallPc.cat.c7',
    icon: Baby,
    children: [
      { id: 'c7s1', nameKey: 'mallPc.sub.c7s1' },
      { id: 'c7s2', nameKey: 'mallPc.sub.c7s2' },
      { id: 'c7s3', nameKey: 'mallPc.sub.c7s3' },
      { id: 'c7s4', nameKey: 'mallPc.sub.c7s4' },
      { id: 'c7s5', nameKey: 'mallPc.sub.c7s5' },
      { id: 'c7s6', nameKey: 'mallPc.sub.c7s6' },
      { id: 'c7s7', nameKey: 'mallPc.sub.c7s7' },
      { id: 'c7s8', nameKey: 'mallPc.sub.c7s8' },
      { id: 'c7s9', nameKey: 'mallPc.sub.c7s9' },
    ],
  },
  {
    id: 'c8',
    nameKey: 'mallPc.cat.c8',
    icon: BookOpen,
    children: [
      { id: 'c8s1', nameKey: 'mallPc.sub.c8s1' },
      { id: 'c8s2', nameKey: 'mallPc.sub.c8s2' },
      { id: 'c8s3', nameKey: 'mallPc.sub.c8s3' },
      { id: 'c8s4', nameKey: 'mallPc.sub.c8s4' },
      { id: 'c8s5', nameKey: 'mallPc.sub.c8s5' },
      { id: 'c8s6', nameKey: 'mallPc.sub.c8s6' },
      { id: 'c8s7', nameKey: 'mallPc.sub.c8s7' },
      { id: 'c8s8', nameKey: 'mallPc.sub.c8s8' },
      { id: 'c8s9', nameKey: 'mallPc.sub.c8s9' },
    ],
  },
]

export const PRODUCTS: Product[] = [
  { id: 'p01', nameKey: 'mallPc.prod.p01', price: 3999, original: 4599, sales: 12000, rating: 4.9, cat: 'c1', sub: 'c1s1', icon: Smartphone, art: 1, shop: 's1', flash: { price: 2999, sold: 820, total: 1000 } },
  { id: 'p02', nameKey: 'mallPc.prod.p02', price: 5299, original: 5999, sales: 3400, rating: 4.8, cat: 'c1', sub: 'c1s2', icon: Laptop, art: 2, shop: 's1' },
  { id: 'p03', nameKey: 'mallPc.prod.p03', price: 799, original: 999, sales: 21000, rating: 4.9, cat: 'c1', sub: 'c1s3', icon: Headphones, art: 3, shop: 's1', flash: { price: 599, sold: 640, total: 1000 } },
  { id: 'p04', nameKey: 'mallPc.prod.p04', price: 3599, original: 4299, sales: 8600, rating: 4.7, cat: 'c2', sub: 'c2s1', icon: Tv, art: 2, shop: 's2' },
  { id: 'p05', nameKey: 'mallPc.prod.p05', price: 2899, original: 3399, sales: 4200, rating: 4.8, cat: 'c2', sub: 'c2s2', icon: WashingMachine, art: 3, shop: 's2', flash: { price: 2399, sold: 470, total: 1000 } },
  { id: 'p06', nameKey: 'mallPc.prod.p06', price: 3299, original: 3899, sales: 3100, rating: 4.8, cat: 'c2', sub: 'c2s3', icon: Refrigerator, art: 2, shop: 's2' },
  { id: 'p07', nameKey: 'mallPc.prod.p07', price: 299, original: 399, sales: 9800, rating: 4.6, cat: 'c3', sub: 'c3s1', icon: Shirt, art: 4, shop: 's3' },
  { id: 'p08', nameKey: 'mallPc.prod.p08', price: 259, original: 329, sales: 7600, rating: 4.7, cat: 'c3', sub: 'c3s2', icon: Shirt, art: 5, shop: 's3' },
  { id: 'p09', nameKey: 'mallPc.prod.p09', price: 159, original: 219, sales: 15400, rating: 4.8, cat: 'c3', sub: 'c3s3', icon: Shirt, art: 6, shop: 's3', flash: { price: 119, sold: 910, total: 1000 } },
  { id: 'p10', nameKey: 'mallPc.prod.p10', price: 219, original: 269, sales: 32000, rating: 4.9, cat: 'c4', sub: 'c4s1', icon: Droplet, art: 5, shop: 's4', flash: { price: 159, sold: 730, total: 1000 } },
  { id: 'p11', nameKey: 'mallPc.prod.p11', price: 149, original: 189, sales: 41000, rating: 4.8, cat: 'c4', sub: 'c4s2', icon: Sparkles, art: 1, shop: 's4' },
  { id: 'p12', nameKey: 'mallPc.prod.p12', price: 89, original: 119, sales: 56000, rating: 4.9, cat: 'c4', sub: 'c4s3', icon: Droplet, art: 6, shop: 's4' },
  { id: 'p13', nameKey: 'mallPc.prod.p13', price: 99, original: 139, sales: 68000, rating: 4.9, cat: 'c5', sub: 'c5s1', icon: Apple, art: 6, shop: 's5', flash: { price: 79, sold: 580, total: 1000 } },
  { id: 'p14', nameKey: 'mallPc.prod.p14', price: 59, original: 89, sales: 12000, rating: 4.7, cat: 'c5', sub: 'c5s2', icon: Apple, art: 1, shop: 's5' },
  { id: 'p15', nameKey: 'mallPc.prod.p15', price: 129, original: 169, sales: 8900, rating: 4.8, cat: 'c5', sub: 'c5s3', icon: CookingPot, art: 4, shop: 's5' },
  { id: 'p16', nameKey: 'mallPc.prod.p16', price: 4599, original: 5299, sales: 1200, rating: 4.8, cat: 'c6', sub: 'c6s1', icon: Sofa, art: 2, shop: 's6' },
  { id: 'p17', nameKey: 'mallPc.prod.p17', price: 899, original: 1099, sales: 3400, rating: 4.7, cat: 'c6', sub: 'c6s2', icon: Lamp, art: 3, shop: 's6' },
  { id: 'p18', nameKey: 'mallPc.prod.p18', price: 399, original: 499, sales: 6700, rating: 4.9, cat: 'c6', sub: 'c6s3', icon: BedDouble, art: 5, shop: 's6' },
  { id: 'p19', nameKey: 'mallPc.prod.p19', price: 289, original: 339, sales: 9200, rating: 4.9, cat: 'c7', sub: 'c7s1', icon: Baby, art: 4, shop: 's7' },
  { id: 'p20', nameKey: 'mallPc.prod.p20', price: 249, original: 299, sales: 5600, rating: 4.8, cat: 'c7', sub: 'c7s2', icon: Blocks, art: 3, shop: 's7' },
  { id: 'p21', nameKey: 'mallPc.prod.p21', price: 79, original: 99, sales: 21000, rating: 4.7, cat: 'c7', sub: 'c7s3', icon: Baby, art: 6, shop: 's7' },
  { id: 'p22', nameKey: 'mallPc.prod.p22', price: 168, original: 228, sales: 7800, rating: 4.8, cat: 'c8', sub: 'c8s1', icon: BookOpen, art: 1, shop: 's8' },
  { id: 'p23', nameKey: 'mallPc.prod.p23', price: 69, original: 89, sales: 13000, rating: 4.7, cat: 'c8', sub: 'c8s2', icon: BookOpen, art: 4, shop: 's8' },
  { id: 'p24', nameKey: 'mallPc.prod.p24', price: 199, original: 259, sales: 4500, rating: 4.6, cat: 'c8', sub: 'c8s3', icon: Speaker, art: 2, shop: 's8' },
]

export const PRODUCT_MAP: Record<string, Product> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]))

/* ==================== 免费图库真实照片挂载（web/scripts/fetch-mall-images.mjs 下载） ==================== */

import { BANNER_PHOTOS, FLOOR_PHOTO, LIVE_COVER_PHOTOS, PRODUCT_PHOTOS, PROMO_PHOTO } from './photos'

for (const p of PRODUCTS) {
  const ph = PRODUCT_PHOTOS[p.id]
  if (ph && ph.length > 0) p.photos = ph
}

/**
 * 收货地区三级联动 mock（省/市/区）。
 * 地区名为 mock 数据（与打码昵称同类，不走 i18n），首选项与顶栏默认「星城 · 星选区」对应。
 */
export interface RegionNode {
  name: string
  children?: RegionNode[]
}

export const REGIONS: RegionNode[] = [
  {
    name: '星州省',
    children: [
      { name: '星城市', children: [{ name: '星选区' }, { name: '云湖区' }, { name: '朝阳里' }] },
      { name: '临江市', children: [{ name: '江东区' }, { name: '滨湖新区' }] },
    ],
  },
  {
    name: '云海省',
    children: [
      { name: '海州市', children: [{ name: '海港区' }, { name: '银滩区' }] },
      { name: '珠明市', children: [{ name: '明城区' }, { name: '渔人湾' }] },
    ],
  },
  {
    name: '岚山省',
    children: [
      { name: '岚州市', children: [{ name: '岚东区' }, { name: '杏花里' }] },
      { name: '石门市', children: [{ name: '石门区' }, { name: '柳岸新区' }] },
    ],
  },
  {
    name: '苍梧省',
    children: [{ name: '苍梧市', children: [{ name: '苍梧区' }, { name: '桂花巷' }] }],
  },
]

/** 详情页「促销」行内容（优惠折叠交互：默认 1 条，展开全部 4 条） */
export const PROMO_LINES = ['mallPc.detail.promo1', 'mallPc.detail.promo2', 'mallPc.detail.promo3', 'mallPc.detail.promo4']

/** 评价 tag 云（ReviewsPanel 顶部筛选，i18n key + 命中该 tag 的评价按确定性哈希分配） */
export const REVIEW_TAGS = [
  'mallPc.revtag.t1',
  'mallPc.revtag.t2',
  'mallPc.revtag.t3',
  'mallPc.revtag.t4',
  'mallPc.revtag.t5',
  'mallPc.revtag.t6',
  'mallPc.revtag.t7',
  'mallPc.revtag.t8',
]

/** PLUS 会员价：仅部分商品享受，开通会员后商品卡/详情/购物车按此价格展示 */
const PLUS_PRICES: Record<string, number> = {
  p02: 4899,
  p04: 3299,
  p06: 2899,
  p07: 259,
  p11: 129,
  p15: 109,
  p16: 4199,
  p17: 799,
  p18: 349,
  p22: 139,
}
for (const p of PRODUCTS) {
  const v = PLUS_PRICES[p.id]
  if (v !== undefined) p.plusPrice = v
}

export const FLASH_IDS = ['p01', 'p03', 'p05', 'p09', 'p10', 'p13']

export const FLOOR_PRODUCTS: Record<string, string[]> = {
  f1: ['p01', 'p02', 'p03', 'p04', 'p05', 'p06', 'p24'],
  f2: ['p16', 'p17', 'p18', 'p07', 'p08', 'p09', 'p21'],
  f3: ['p13', 'p14', 'p15', 'p10', 'p11', 'p12', 'p19'],
}

export const BANNERS: Banner[] = [
  { id: 'b1', titleKey: 'mallPc.banner.b1.title', subKey: 'mallPc.banner.b1.sub', ctaKey: 'mallPc.banner.cta', tone: 1 },
  { id: 'b2', titleKey: 'mallPc.banner.b2.title', subKey: 'mallPc.banner.b2.sub', ctaKey: 'mallPc.banner.cta', tone: 3 },
  { id: 'b3', titleKey: 'mallPc.banner.b3.title', subKey: 'mallPc.banner.b3.sub', ctaKey: 'mallPc.banner.cta', tone: 5 },
  { id: 'b4', titleKey: 'mallPc.banner.b4.title', subKey: 'mallPc.banner.b4.sub', ctaKey: 'mallPc.banner.cta', tone: 2 },
]

export const HOT_WORDS: HotWord[] = [
  { key: 'w1', labelKey: 'mallPc.hot.w1' },
  { key: 'w2', labelKey: 'mallPc.hot.w2' },
  { key: 'w3', labelKey: 'mallPc.hot.w3' },
  { key: 'w4', labelKey: 'mallPc.hot.w4' },
  { key: 'w5', labelKey: 'mallPc.hot.w5' },
  { key: 'w6', labelKey: 'mallPc.hot.w6' },
]

export const COUPONS: Coupon[] = [
  { id: 'cp1', titleKey: 'mallPc.coupon.cp1', scopeKey: 'mallPc.coupon.scopeAll', min: 199, off: 30 },
  { id: 'cp2', titleKey: 'mallPc.coupon.cp2', scopeKey: 'mallPc.coupon.scopeDigital', min: 999, off: 120 },
  { id: 'cp3', titleKey: 'mallPc.coupon.cp3', scopeKey: 'mallPc.coupon.scopeFood', min: 59, off: 10 },
]

export const COUPON_MAP: Record<string, Coupon> = Object.fromEntries(COUPONS.map((c) => [c.id, c]))

export const NOTICES: NoticeItem[] = [
  { id: 'n1', titleKey: 'mallPc.notice.n1.title', bodyKey: 'mallPc.notice.n1.body' },
  { id: 'n2', titleKey: 'mallPc.notice.n2.title', bodyKey: 'mallPc.notice.n2.body' },
  { id: 'n3', titleKey: 'mallPc.notice.n3.title', bodyKey: 'mallPc.notice.n3.body' },
]

/** 用户面板「活动」页签（与公告并列的滚动轮播条目） */
export const ACTIVITIES: NoticeItem[] = [
  { id: 'a1', titleKey: 'mallPc.act.a1.title', bodyKey: 'mallPc.act.a1.body' },
  { id: 'a2', titleKey: 'mallPc.act.a2.title', bodyKey: 'mallPc.act.a2.body' },
  { id: 'a3', titleKey: 'mallPc.act.a3.title', bodyKey: 'mallPc.act.a3.body' },
]

export const MESSAGES: NoticeItem[] = [
  { id: 'm1', titleKey: 'mallPc.msg.m1.title', bodyKey: 'mallPc.msg.m1.body' },
  { id: 'm2', titleKey: 'mallPc.msg.m2.title', bodyKey: 'mallPc.msg.m2.body' },
  { id: 'm3', titleKey: 'mallPc.msg.m3.title', bodyKey: 'mallPc.msg.m3.body' },
]

/* ==================== 店铺 ==================== */

export const SHOPS: Shop[] = [
  { id: 's1', nameKey: 'mallPc.shop.name.s1', slogKey: 'mallPc.shop.slog.s1', catKey: 'mallPc.shop.cat.s1', rating: 4.9, fans: 1280000, art: 1, icon: Smartphone },
  { id: 's2', nameKey: 'mallPc.shop.name.s2', slogKey: 'mallPc.shop.slog.s2', catKey: 'mallPc.shop.cat.s2', rating: 4.8, fans: 860000, art: 2, icon: Tv },
  { id: 's3', nameKey: 'mallPc.shop.name.s3', slogKey: 'mallPc.shop.slog.s3', catKey: 'mallPc.shop.cat.s3', rating: 4.7, fans: 540000, art: 4, icon: Shirt },
  { id: 's4', nameKey: 'mallPc.shop.name.s4', slogKey: 'mallPc.shop.slog.s4', catKey: 'mallPc.shop.cat.s4', rating: 4.8, fans: 720000, art: 5, icon: Sparkles },
  { id: 's5', nameKey: 'mallPc.shop.name.s5', slogKey: 'mallPc.shop.slog.s5', catKey: 'mallPc.shop.cat.s5', rating: 4.9, fans: 980000, art: 6, icon: Apple },
  { id: 's6', nameKey: 'mallPc.shop.name.s6', slogKey: 'mallPc.shop.slog.s6', catKey: 'mallPc.shop.cat.s6', rating: 4.7, fans: 390000, art: 3, icon: Sofa },
  { id: 's7', nameKey: 'mallPc.shop.name.s7', slogKey: 'mallPc.shop.slog.s7', catKey: 'mallPc.shop.cat.s7', rating: 4.9, fans: 610000, art: 4, icon: Baby },
  { id: 's8', nameKey: 'mallPc.shop.name.s8', slogKey: 'mallPc.shop.slog.s8', catKey: 'mallPc.shop.cat.s8', rating: 4.8, fans: 270000, art: 2, icon: BookOpen },
]

export const SHOP_MAP: Record<string, Shop> = Object.fromEntries(SHOPS.map((s) => [s.id, s]))

/* ==================== 规格参数表（详情页签通用展示） ==================== */

export const SPEC_TABLE: { labelKey: string; valueKey: string }[] = [
  { labelKey: 'mallPc.dspec.lModel', valueKey: 'mallPc.dspec.vModel' },
  { labelKey: 'mallPc.dspec.lMaterial', valueKey: 'mallPc.dspec.vMaterial' },
  { labelKey: 'mallPc.dspec.lOrigin', valueKey: 'mallPc.dspec.vOrigin' },
  { labelKey: 'mallPc.dspec.lSize', valueKey: 'mallPc.dspec.vSize' },
  { labelKey: 'mallPc.dspec.lService', valueKey: 'mallPc.dspec.vService' },
  { labelKey: 'mallPc.dspec.lWarranty', valueKey: 'mallPc.dspec.vWarranty' },
]

/* ==================== 评价数据（确定性 mock 生成，避免每次刷新变化） ==================== */

const REVIEW_USERS = [
  '张**', '李**', '王**', '陈**', '刘**', '杨**', '赵**', '黄**',
  '周**', '吴**', '徐**', '孙**', '马**', '朱**', '胡**', '郭**',
]

const REVIEW_POSITIVE = Array.from({ length: 16 }, (_, i) => `mallPc.rev.c${String(i + 1).padStart(2, '0')}`)
const REVIEW_MIXED = Array.from({ length: 8 }, (_, i) => `mallPc.rev.c${String(i + 17).padStart(2, '0')}`)
const REVIEW_REPLIES = ['mallPc.rev.r1', 'mallPc.rev.r2', 'mallPc.rev.r3', 'mallPc.rev.r4']

/** FNV-1a 字符串哈希 → 伪随机种子，保证同一商品每次生成的评价完全一致 */
function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function makeLcg(seed: number): () => number {
  let s = seed || 1
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function generateReviews(): Review[] {
  const out: Review[] = []
  for (const p of PRODUCTS) {
    const rnd = makeLcg(hashSeed(p.id))
    const count = 5 + Math.floor(rnd() * 11) // 5~15 条
    for (let i = 0; i < count; i++) {
      const roll = rnd()
      const star = roll < 0.78 ? 5 : roll < 0.92 ? 4 : 3
      const pool = star >= 4 ? REVIEW_POSITIVE : REVIEW_MIXED
      const hasImg = rnd() < 0.32
      const imgs = hasImg ? [rnd() * 3 | 0, rnd() * 3 | 0].filter((v, idx, arr) => arr.indexOf(v) === idx) : []
      const month = 1 + (rnd() * 10 | 0)
      const day = 1 + (rnd() * 28 | 0)
      const withReply = rnd() < 0.28
      out.push({
        id: `${p.id}-rv${i + 1}`,
        productId: p.id,
        user: REVIEW_USERS[(hashSeed(`${p.id}${i}`) + i) % REVIEW_USERS.length],
        star,
        time: `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        spec: SPEC_OPTIONS[(rnd() * SPEC_OPTIONS.length) | 0],
        contentKey: pool[(rnd() * pool.length) | 0],
        likes: (rnd() * 220) | 0,
        images: imgs,
        replyKey: withReply ? REVIEW_REPLIES[(rnd() * REVIEW_REPLIES.length) | 0] : undefined,
      })
    }
  }
  return out
}

export const REVIEWS: Review[] = generateReviews()

export const REVIEWS_BY_PRODUCT: Record<string, Review[]> = REVIEWS.reduce<Record<string, Review[]>>((acc, r) => {
  ;(acc[r.productId] ??= []).push(r)
  return acc
}, {})

export function reviewCount(productId: string): number {
  return REVIEWS_BY_PRODUCT[productId]?.length ?? 0
}

/* ==================== 问大家（mock 问答，确定性生成） ==================== */

export interface QaAnswer {
  id: string
  user: string // 回答者打码昵称（mock，不走 i18n）
  contentKey: string
  featured?: boolean // 精选回答
  likes: number
}

export interface QaItem {
  id: string
  productId: string
  asker: string // 提问者打码昵称
  questionKey: string
  answers: QaAnswer[]
}

const QA_USERS = [
  '刘**', '郭**', '林**', '何**', '高**', '罗**', '郑**', '梁**',
  '谢**', '宋**', '唐**', '许**', '韩**', '冯**', '邓**', '曹**',
]
const QA_QUESTIONS = Array.from({ length: 8 }, (_, i) => `mallPc.qa.q${String(i + 1).padStart(2, '0')}`)
const QA_ANSWERS = Array.from({ length: 12 }, (_, i) => `mallPc.qa.a${String(i + 1).padStart(2, '0')}`)

function generateQa(): QaItem[] {
  const out: QaItem[] = []
  for (const p of PRODUCTS) {
    const rnd = makeLcg(hashSeed(`${p.id}-qa`))
    const qCount = 2 + (rnd() * 5 | 0) // 每商品 2~6 条
    const qStart = (rnd() * QA_QUESTIONS.length) | 0
    for (let i = 0; i < qCount; i++) {
      const aCount = 1 + (rnd() * 4 | 0) // 每问题 1~4 条回答
      const answers: QaAnswer[] = []
      for (let j = 0; j < aCount; j++) {
        answers.push({
          id: `${p.id}-qa${i + 1}-${j + 1}`,
          user: QA_USERS[(hashSeed(`${p.id}${i}${j}`) + j) % QA_USERS.length],
          contentKey: QA_ANSWERS[(rnd() * QA_ANSWERS.length) | 0],
          featured: j === 0 && rnd() < 0.6, // 首条回答大概率精选
          likes: (rnd() * 90) | 0,
        })
      }
      out.push({
        id: `${p.id}-qa${i + 1}`,
        productId: p.id,
        asker: QA_USERS[(hashSeed(`${p.id}ask${i}`) + i) % QA_USERS.length],
        questionKey: QA_QUESTIONS[(qStart + i) % QA_QUESTIONS.length],
        answers,
      })
    }
  }
  return out
}

export const QAS: QaItem[] = generateQa()

export const QA_BY_PRODUCT: Record<string, QaItem[]> = QAS.reduce<Record<string, QaItem[]>>((acc, q) => {
  ;(acc[q.productId] ??= []).push(q)
  return acc
}, {})

/* ==================== 直播间（mock，纯前端） ==================== */

export interface LiveRoom {
  id: string
  titleKey: string
  streamer: string // 主播打码昵称（mock，不走 i18n）
  icon: LucideIcon // 直播封面主图标
  coverArt: number // 封面渐变调色板 1..6（--mpc-art-*）
  tone: number // 楼层卡强调色 chart-1..5
  viewers: number // 初始在线人数
  likes: number // 初始点赞数
  productIds: string[] // 讲解商品轮换
  coverPhoto?: string // 直播封面真实照片（缺失时回退 coverArt 渐变）
}

export const LIVE_ROOMS: LiveRoom[] = [
  { id: 'lv1', titleKey: 'mallPc.live.r1', streamer: '桃桃酱', icon: Smartphone, coverArt: 1, tone: 1, viewers: 12400, likes: 86000, productIds: ['p01', 'p03', 'p02'] },
  { id: 'lv2', titleKey: 'mallPc.live.r2', streamer: '糖糖爱分享', icon: CookingPot, coverArt: 6, tone: 3, viewers: 8600, likes: 42000, productIds: ['p13', 'p14', 'p15'] },
  { id: 'lv3', titleKey: 'mallPc.live.r3', streamer: '柚子小姐', icon: Sparkles, coverArt: 5, tone: 5, viewers: 5300, likes: 28000, productIds: ['p10', 'p11', 'p12'] },
  { id: 'lv4', titleKey: 'mallPc.live.r4', streamer: '北方有佳物', icon: Shirt, coverArt: 4, tone: 4, viewers: 21000, likes: 135000, productIds: ['p07', 'p08', 'p09'] },
  { id: 'lv5', titleKey: 'mallPc.live.r5', streamer: '笙歌晚', icon: Sofa, coverArt: 2, tone: 2, viewers: 3900, likes: 15000, productIds: ['p16', 'p17', 'p18'] },
]

export const LIVE_MAP: Record<string, LiveRoom> = Object.fromEntries(LIVE_ROOMS.map((r) => [r.id, r]))

/* banner / 直播封面照片挂载（需在 BANNERS / LIVE_ROOMS 声明之后） */
for (const b of BANNERS) {
  const ph = BANNER_PHOTOS[b.id]
  if (ph) b.photo = ph
}
for (const room of LIVE_ROOMS) {
  const ph = LIVE_COVER_PHOTOS[room.id]
  if (ph) room.coverPhoto = ph
}

export { PROMO_PHOTO, FLOOR_PHOTO } from './photos'

/** 直播间 mock 弹幕文案池 */
export const LIVE_DM_KEYS = Array.from({ length: 10 }, (_, i) => `mallPc.live.dm${String(i + 1).padStart(2, '0')}`)

/** 弹幕/飘心昵称池（打码 mock） */
export const LIVE_CHAT_USERS = ['风**', '屿**', '禾**', '木**', '森**', '星**', '晚**', '南**', '白**', '拾**']

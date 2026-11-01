// mall-mp mock 数据：全部自拟品牌「星选优选」，不使用任何真实电商素材
import { Crown, Gift, Sparkles, Ticket, Truck, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface LangText {
  zh: string
  en: string
}

export interface Sku {
  id: string
  label: LangText
  delta: number
}

export interface Product {
  id: string
  name: LangText
  desc: LangText
  price: number
  origin: number
  /** PLUS 会员价（基础规格；部分商品才有） */
  plusPrice?: number
  sales: number
  cat: string
  gradient: string
  imgH: number
  tags: LangText[]
  skus: Sku[]
  images: string[]
}

export interface Category {
  id: string
  name: LangText
}

export interface Banner {
  id: string
  title: LangText
  sub: LangText
  gradient: string
}

export interface CouponDef {
  id: string
  title: LangText
  amount: number
  min: number
}

export interface Address {
  id: string
  name: string
  phone: string
  addr: LangText
  isDefault: boolean
}

export type OrderStatus = 'pendingReceive' | 'done'

export interface OrderItem {
  productId: string
  skuId: string
  qty: number
  price: number
}

export interface Order {
  id: string
  items: OrderItem[]
  total: number
  status: OrderStatus
  createdAt: number
  addressText: string
  couponAmount: number
  /** 物流承运商与单号（模拟） */
  logiCompany?: string
  logiNo?: string
  /** 物流推进到的节点下标（0..4，对应 LOGI_STAGES），done 订单默认已签收 */
  logiStep?: number
  /** 是否已完成订单评价 */
  reviewed?: boolean
}

export const fmt = (n: number) => n.toFixed(2)

export const pick = (v: LangText, zh: boolean) => (zh ? v.zh : v.en)

export const CATEGORIES: Category[] = [
  { id: 'fresh', name: { zh: '新鲜水果', en: 'Fresh Food' } },
  { id: 'digital', name: { zh: '数码家电', en: 'Digital' } },
  { id: 'home', name: { zh: '家居家纺', en: 'Home Living' } },
  { id: 'apparel', name: { zh: '服饰内衣', en: 'Apparel' } },
  { id: 'beauty', name: { zh: '美妆个护', en: 'Beauty' } },
]

export const BANNERS: Banner[] = [
  {
    id: 'b1',
    title: { zh: '产地直采 每日鲜达', en: 'Farm fresh, delivered daily' },
    sub: { zh: '水果狂欢节 低至 5 折', en: 'Fruit festival up to 50% off' },
    gradient: 'from-rose-500 via-red-400 to-orange-300',
  },
  {
    id: 'b2',
    title: { zh: '星选数码焕新周', en: 'Digital refresh week' },
    sub: { zh: '以旧换新 至高补贴 300', en: 'Trade-in subsidy up to 300' },
    gradient: 'from-indigo-500 via-sky-400 to-cyan-300',
  },
  {
    id: 'b3',
    title: { zh: '家居焕新季', en: 'Home makeover season' },
    sub: { zh: '床品件套 第二件半价', en: 'Bedding sets, 2nd at half price' },
    gradient: 'from-emerald-500 via-teal-400 to-lime-300',
  },
  {
    id: 'b4',
    title: { zh: '美妆大牌日', en: 'Beauty brand day' },
    sub: { zh: '买正装赠小样套装', en: 'Buy full size, get minis free' },
    gradient: 'from-fuchsia-500 via-pink-400 to-rose-300',
  },
]

export interface KingkongItem {
  id: string
  icon: LucideIcon
  bg: string
  cat?: string
  view?: 'coupons'
  toast?: boolean
}

export const KINGKONG: KingkongItem[] = [
  { id: 'seckill', icon: Zap, bg: 'from-red-500 to-orange-400', toast: true },
  { id: 'coupon', icon: Ticket, bg: 'from-amber-500 to-yellow-400', view: 'coupons' },
  { id: 'new', icon: Sparkles, bg: 'from-fuchsia-500 to-pink-400', toast: true },
  { id: 'member', icon: Crown, bg: 'from-yellow-600 to-amber-400', toast: true },
  { id: 'fresh', icon: Gift, bg: 'from-emerald-500 to-lime-400', cat: 'fresh' },
  { id: 'digital', icon: Zap, bg: 'from-sky-500 to-cyan-400', cat: 'digital' },
  { id: 'home', icon: Sparkles, bg: 'from-teal-500 to-emerald-400', cat: 'home' },
  { id: 'logistics', icon: Truck, bg: 'from-violet-500 to-purple-400', toast: true },
]

export const HOT_WORDS: LangText[] = [
  { zh: '智利车厘子', en: 'Chilean cherries' },
  { zh: '降噪耳机', en: 'ANC headphones' },
  { zh: '轻薄羽绒服', en: 'Light down jacket' },
  { zh: '焕亮精华', en: 'Brightening serum' },
  { zh: '全棉四件套', en: 'Cotton bedding set' },
  { zh: '氮化镓快充', en: 'GaN fast charger' },
]

const sku = (id: string, zh: string, en: string, delta = 0): Sku => ({
  id,
  label: { zh, en },
  delta,
})

export const PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: { zh: '星选·烟台红富士苹果 5kg 装脆甜多汁', en: 'Star Pick Yantai Red Fuji Apples 5kg, crisp & juicy' },
    desc: { zh: '产地直采，树上自然成熟，脆甜爆汁', en: 'Picked at origin, tree-ripened, crisp and juicy' },
    price: 39.9,
    origin: 59.9,
    plusPrice: 35.9,
    sales: 12800,
    cat: 'fresh',
    gradient: 'from-rose-200 via-red-100 to-amber-100',
    imgH: 168,
    tags: [
      { zh: '产地直采', en: 'Direct from farm' },
      { zh: '坏果包赔', en: 'Damage refund' },
    ],
    skus: [sku('s1', '5kg 家庭装', '5kg family'), sku('s2', '10kg 整箱装', '10kg box', 35)],
    images: ['from-rose-300 via-red-200 to-amber-100', 'from-red-200 via-rose-100 to-white', 'from-amber-200 via-rose-100 to-red-100'],
  },
  {
    id: 'p2',
    name: { zh: '星选·智利车厘子 JJ 级 2kg 礼盒', en: 'Star Pick Chilean Cherries JJ Grade 2kg gift box' },
    desc: { zh: '空运直达，果径 28-30mm，硬核甜脆', en: 'Air freight, 28-30mm, firm and sweet' },
    price: 129,
    origin: 199,
    plusPrice: 115,
    sales: 8600,
    cat: 'fresh',
    gradient: 'from-red-300 via-rose-200 to-purple-100',
    imgH: 150,
    tags: [
      { zh: '空运直达', en: 'Air freight' },
      { zh: '冷链配送', en: 'Cold chain' },
    ],
    skus: [sku('s1', 'JJ 级 2kg', 'JJ grade 2kg'), sku('s2', 'JJJ 级 2kg', 'JJJ grade 2kg', 60)],
    images: ['from-red-300 via-rose-200 to-purple-100', 'from-rose-300 via-red-100 to-white', 'from-purple-200 via-rose-100 to-red-100'],
  },
  {
    id: 'p3',
    name: { zh: '星选·深海三文鱼刺身中段 400g', en: 'Star Pick Deep-sea Salmon Sashimi Cut 400g' },
    desc: { zh: '-60℃ 锁鲜，肉质橙润细腻', en: 'Flash-frozen at -60°C, tender and rich' },
    price: 69,
    origin: 89,
    sales: 4300,
    cat: 'fresh',
    gradient: 'from-orange-200 via-amber-100 to-rose-100',
    imgH: 140,
    tags: [{ zh: '冷链锁鲜', en: 'Cold chain fresh' }],
    skus: [sku('s1', '中段 400g', 'Middle cut 400g'), sku('s2', '整条 1.2kg', 'Whole 1.2kg', 120)],
    images: ['from-orange-300 via-amber-200 to-rose-100', 'from-amber-200 via-orange-100 to-white', 'from-rose-200 via-amber-100 to-orange-100'],
  },
  {
    id: 'p4',
    name: { zh: '星选·有机菠菜 300g 嫩叶装', en: 'Star Pick Organic Spinach 300g tender leaf' },
    desc: { zh: '有机认证，当天现采现发', en: 'Certified organic, picked and shipped same day' },
    price: 6.9,
    origin: 9.9,
    sales: 21000,
    cat: 'fresh',
    gradient: 'from-emerald-200 via-green-100 to-lime-100',
    imgH: 128,
    tags: [{ zh: '有机认证', en: 'Organic certified' }],
    skus: [sku('s1', '300g', '300g')],
    images: ['from-emerald-300 via-green-200 to-lime-100', 'from-green-200 via-emerald-100 to-white', 'from-lime-200 via-green-100 to-emerald-100'],
  },
  {
    id: 'p5',
    name: { zh: '星选·无线降噪耳机 Pro 长续航版', en: 'StarPods Pro Wireless ANC Headphones, long battery' },
    desc: { zh: '45dB 深度降噪，40 小时超长续航', en: '45dB deep ANC, 40-hour battery life' },
    price: 299,
    origin: 499,
    plusPrice: 269,
    sales: 6700,
    cat: 'digital',
    gradient: 'from-slate-300 via-sky-100 to-indigo-100',
    imgH: 160,
    tags: [
      { zh: '45dB 降噪', en: '45dB ANC' },
      { zh: '12 期免息', en: '12-month free interest' },
    ],
    skus: [sku('s1', '曜石黑', 'Obsidian black'), sku('s2', '星光白', 'Starlight white'), sku('s3', '雾松绿', 'Misty pine green')],
    images: ['from-slate-400 via-slate-200 to-sky-100', 'from-sky-200 via-indigo-100 to-white', 'from-indigo-200 via-sky-100 to-slate-100'],
  },
  {
    id: 'p6',
    name: { zh: '星选·智能运动手表 S8 血氧监测', en: 'Star Watch S8 Smart Sports Watch with SpO2' },
    desc: { zh: '14 天续航，100+ 运动模式', en: '14-day battery, 100+ sport modes' },
    price: 599,
    origin: 799,
    sales: 3200,
    cat: 'digital',
    gradient: 'from-indigo-300 via-violet-100 to-sky-100',
    imgH: 152,
    tags: [
      { zh: '14 天续航', en: '14-day battery' },
      { zh: '防水 50m', en: '50m waterproof' },
    ],
    skus: [sku('s1', 'S8 运动版', 'S8 sport'), sku('s2', 'S8 Pro 旗舰版', 'S8 Pro flagship', 200)],
    images: ['from-indigo-300 via-violet-200 to-sky-100', 'from-violet-200 via-indigo-100 to-white', 'from-sky-200 via-violet-100 to-indigo-100'],
  },
  {
    id: 'p7',
    name: { zh: '星选·便携蓝牙音箱 mini 户外款', en: 'Star Boom mini Portable Bluetooth Speaker' },
    desc: { zh: '360° 环绕声，IPX7 防水', en: '360° surround sound, IPX7 waterproof' },
    price: 129,
    origin: 169,
    sales: 5100,
    cat: 'digital',
    gradient: 'from-cyan-300 via-teal-100 to-sky-100',
    imgH: 136,
    tags: [{ zh: 'IPX7 防水', en: 'IPX7 waterproof' }],
    skus: [sku('s1', '暗夜绿', 'Midnight green'), sku('s2', '珊瑚橙', 'Coral orange')],
    images: ['from-cyan-300 via-teal-200 to-sky-100', 'from-teal-200 via-cyan-100 to-white', 'from-sky-200 via-teal-100 to-cyan-100'],
  },
  {
    id: 'p8',
    name: { zh: '星选·65W 氮化镓快充套装 三口', en: 'Star Charge 65W GaN Fast Charger 3-port kit' },
    desc: { zh: '手机电脑通用，体积缩小 50%', en: 'For phones and laptops, 50% smaller' },
    price: 89,
    origin: 129,
    plusPrice: 79,
    sales: 9900,
    cat: 'digital',
    gradient: 'from-zinc-300 via-slate-100 to-amber-100',
    imgH: 132,
    tags: [{ zh: '三口输出', en: '3-port output' }],
    skus: [sku('s1', '套装含线', 'Kit with cable'), sku('s2', '双套装', 'Double kit', 59)],
    images: ['from-zinc-300 via-slate-200 to-amber-100', 'from-slate-200 via-zinc-100 to-white', 'from-amber-100 via-zinc-100 to-slate-200'],
  },
  {
    id: 'p9',
    name: { zh: '星选·全棉水洗棉四件套 100 支', en: 'Star Pick Cotton Bedding Set, 100-count' },
    desc: { zh: 'A 类母婴级，裸睡级亲肤', en: 'Class-A baby grade, skin-friendly' },
    price: 199,
    origin: 329,
    plusPrice: 179,
    sales: 7800,
    cat: 'home',
    gradient: 'from-stone-200 via-amber-50 to-rose-100',
    imgH: 156,
    tags: [
      { zh: 'A 类标准', en: 'Class-A standard' },
      { zh: '100 支长绒棉', en: '100-count cotton' },
    ],
    skus: [sku('s1', '1.5m 床', '1.5m bed'), sku('s2', '1.8m 床', '1.8m bed', 30)],
    images: ['from-stone-300 via-amber-100 to-rose-100', 'from-rose-100 via-stone-100 to-white', 'from-amber-100 via-rose-100 to-stone-200'],
  },
  {
    id: 'p10',
    name: { zh: '星选·记忆棉护腰坐垫 办公久坐', en: 'Star Comfort Memory Foam Lumbar Seat Cushion' },
    desc: { zh: '人体工学支撑，透气不闷汗', en: 'Ergonomic support, breathable' },
    price: 79,
    origin: 109,
    sales: 15600,
    cat: 'home',
    gradient: 'from-sky-200 via-blue-50 to-indigo-100',
    imgH: 130,
    tags: [{ zh: '人体工学', en: 'Ergonomic' }],
    skus: [sku('s1', '坐垫款', 'Cushion'), sku('s2', '坐垫+腰靠', 'Cushion + lumbar', 40)],
    images: ['from-sky-300 via-blue-100 to-indigo-100', 'from-blue-200 via-sky-100 to-white', 'from-indigo-100 via-blue-100 to-sky-200'],
  },
  {
    id: 'p11',
    name: { zh: '星选·北欧简约落地台灯 三档调光', en: 'Star Light Nordic Floor Lamp, 3-level dimming' },
    desc: { zh: '全光谱护眼，客厅卧室两相宜', en: 'Full-spectrum eye care, for living room and bedroom' },
    price: 159,
    origin: 219,
    sales: 2600,
    cat: 'home',
    gradient: 'from-amber-200 via-yellow-50 to-orange-100',
    imgH: 172,
    tags: [{ zh: '全光谱护眼', en: 'Full-spectrum' }],
    skus: [sku('s1', '原木色', 'Natural wood'), sku('s2', '哑光黑', 'Matte black')],
    images: ['from-amber-300 via-yellow-100 to-orange-100', 'from-orange-200 via-amber-100 to-white', 'from-yellow-200 via-amber-100 to-orange-200'],
  },
  {
    id: 'p12',
    name: { zh: '星选·纯棉圆领白 T 基础款 210g', en: 'Star Basic Cotton Crew-neck White Tee 210g' },
    desc: { zh: '重磅不透，版型挺括', en: 'Heavyweight, structured fit' },
    price: 49,
    origin: 69,
    sales: 31000,
    cat: 'apparel',
    gradient: 'from-neutral-200 via-slate-50 to-zinc-100',
    imgH: 140,
    tags: [
      { zh: '210g 重磅', en: '210g heavy' },
      { zh: '两件 88 折', en: '2 for 12% off' },
    ],
    skus: [sku('s1', 'M', 'M'), sku('s2', 'L', 'L'), sku('s3', 'XL', 'XL')],
    images: ['from-neutral-300 via-slate-100 to-zinc-100', 'from-zinc-200 via-neutral-100 to-white', 'from-slate-200 via-zinc-100 to-neutral-200'],
  },
  {
    id: 'p13',
    name: { zh: '星选·轻薄羽绒服 90 白鸭绒连帽', en: 'Star Warm Lightweight 90% White Duck Down Hooded Jacket' },
    desc: { zh: '充绒 100g，收纳成巴掌大', en: '100g fill, packs down tiny' },
    price: 399,
    origin: 699,
    plusPrice: 359,
    sales: 4400,
    cat: 'apparel',
    gradient: 'from-sky-200 via-cyan-50 to-slate-100',
    imgH: 176,
    tags: [
      { zh: '90 白鸭绒', en: '90% duck down' },
      { zh: '轻至 380g', en: 'Only 380g' },
    ],
    skus: [sku('s1', '雾蓝 M', 'Misty blue M'), sku('s2', '雾蓝 L', 'Misty blue L'), sku('s3', '米白 L', 'Cream L')],
    images: ['from-sky-300 via-cyan-100 to-slate-100', 'from-cyan-200 via-sky-100 to-white', 'from-slate-200 via-sky-100 to-cyan-200'],
  },
  {
    id: 'p14',
    name: { zh: '星选·氨基酸洁面慕斯 150ml 温和', en: 'Star Clean Amino Facial Mousse 150ml, gentle' },
    desc: { zh: '绵密云朵泡，洗后不紧绷', en: 'Cloud-like foam, no tight feeling' },
    price: 39.9,
    origin: 59.9,
    plusPrice: 33.9,
    sales: 12200,
    cat: 'beauty',
    gradient: 'from-pink-200 via-rose-50 to-fuchsia-100',
    imgH: 134,
    tags: [{ zh: '氨基酸配方', en: 'Amino formula' }],
    skus: [sku('s1', '单瓶 150ml', 'Single 150ml'), sku('s2', '两瓶装', 'Two-pack', 30)],
    images: ['from-pink-300 via-rose-100 to-fuchsia-100', 'from-rose-200 via-pink-100 to-white', 'from-fuchsia-200 via-pink-100 to-rose-200'],
  },
  {
    id: 'p15',
    name: { zh: '星选·烟酰胺焕亮精华 30ml', en: 'Star Glow Niacinamide Brightening Serum 30ml' },
    desc: { zh: '5% 烟酰胺，温和提亮肤色', en: '5% niacinamide, gentle brightening' },
    price: 119,
    origin: 169,
    plusPrice: 99,
    sales: 6800,
    cat: 'beauty',
    gradient: 'from-amber-200 via-yellow-50 to-rose-100',
    imgH: 148,
    tags: [
      { zh: '5% 烟酰胺', en: '5% niacinamide' },
      { zh: '敏感肌可用', en: 'Sensitive-skin friendly' },
    ],
    skus: [sku('s1', '30ml', '30ml'), sku('s2', '精华 30ml+水乳套', 'Serum + toner set', 80)],
    images: ['from-amber-300 via-yellow-100 to-rose-100', 'from-rose-200 via-amber-100 to-white', 'from-yellow-200 via-amber-100 to-rose-200'],
  },
  {
    id: 'p16',
    name: { zh: '星选·维生素 E 保湿身体乳 250ml', en: 'Star Soft Vitamin E Body Lotion 250ml' },
    desc: { zh: '清爽不黏腻，秋冬保湿首选', en: 'Lightweight, perfect for autumn-winter' },
    price: 45,
    origin: 69,
    sales: 18900,
    cat: 'beauty',
    gradient: 'from-orange-200 via-amber-50 to-yellow-100',
    imgH: 138,
    tags: [{ zh: '大瓶实惠', en: 'Value size' }],
    skus: [sku('s1', '250ml', '250ml'), sku('s2', '250ml×2', '250ml x2', 35)],
    images: ['from-orange-300 via-amber-100 to-yellow-100', 'from-amber-200 via-orange-100 to-white', 'from-yellow-200 via-amber-100 to-orange-200'],
  },
]

export const SECKILL_IDS = ['p2', 'p5', 'p13', 'p8', 'p15']

export const SECKILL_PROGRESS: Record<string, number> = {
  p2: 72,
  p5: 45,
  p13: 88,
  p8: 31,
  p15: 60,
}

export const COUPONS: CouponDef[] = [
  { id: 'c1', title: { zh: '满 100 减 10', en: '10 off over 100' }, amount: 10, min: 100 },
  { id: 'c2', title: { zh: '满 200 减 30', en: '30 off over 200' }, amount: 30, min: 200 },
  { id: 'c3', title: { zh: '无门槛立减 5', en: '5 off, no threshold' }, amount: 5, min: 0 },
]

export const INITIAL_ADDRESSES: Address[] = [
  {
    id: 'a1',
    name: '张小明',
    phone: '138****6688',
    addr: { zh: '北京市朝阳区星选路 1 号院 3 号楼 502 室', en: 'Room 502, Bldg 3, Starpick Rd 1, Chaoyang, Beijing' },
    isDefault: true,
  },
  {
    id: 'a2',
    name: '李小红',
    phone: '139****2233',
    addr: { zh: '上海市浦东新区世纪大道 100 号环球中心 88 层', en: '88F, Global Center, Century Ave 100, Pudong, Shanghai' },
    isDefault: false,
  },
]

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id)

export function initialOrders(): Order[] {
  const now = Date.now()
  return [
    {
      id: 'SO2026102901',
      items: [
        { productId: 'p2', skuId: 's1', qty: 1, price: 129 },
        { productId: 'p4', skuId: 's1', qty: 3, price: 6.9 },
      ],
      total: 149.7,
      status: 'pendingReceive',
      createdAt: now - 86400000,
      addressText: '北京市朝阳区星选路 1 号院 3 号楼 502 室',
      couponAmount: 10,
      logiCompany: '星速物流',
      logiNo: 'XS882610290001',
      logiStep: 2,
    },
    {
      id: 'SO2026102005',
      items: [{ productId: 'p5', skuId: 's2', qty: 1, price: 299 }],
      total: 299,
      status: 'done',
      createdAt: now - 9 * 86400000,
      addressText: '上海市浦东新区世纪大道 100 号环球中心 88 层',
      couponAmount: 0,
      logiCompany: '星速物流',
      logiNo: 'XS882610200005',
      logiStep: 4,
    },
  ]
}

/* ================= 物流轨迹（模拟） ================= */

export interface LogiStage {
  key: string
  title: LangText
  desc: LangText
}

/** 下单 → 拣货 → 运输 → 派送 → 签收 五个节点 */
export const LOGI_STAGES: LogiStage[] = [
  {
    key: 'ordered',
    title: { zh: '下单成功', en: 'Order placed' },
    desc: { zh: '订单已提交，星选仓库开始处理', en: 'Order submitted, warehouse processing started' },
  },
  {
    key: 'picking',
    title: { zh: '仓库拣货', en: 'Picking in warehouse' },
    desc: { zh: '商品已出库，打包完成交给星速物流', en: 'Packed and handed to Starspeed Express' },
  },
  {
    key: 'shipping',
    title: { zh: '运输中', en: 'In transit' },
    desc: { zh: '包裹已到达城市转运中心，正在分拨', en: 'Arrived at city transit hub, sorting' },
  },
  {
    key: 'delivering',
    title: { zh: '派送中', en: 'Out for delivery' },
    desc: { zh: '快递小哥正在派送，请保持电话畅通', en: 'Courier is on the way, keep your phone reachable' },
  },
  {
    key: 'delivered',
    title: { zh: '已签收', en: 'Delivered' },
    desc: { zh: '包裹已签收，感谢在星选购物', en: 'Package delivered, thanks for shopping at StarPick' },
  },
]

export interface LogiTrackNode {
  stage: LogiStage
  time: number
}

/** 由订单生成物流时间线：节点 i 的模拟时间为下单时间 + i * 10 小时，最新的排最前 */
export function logiTimeline(order: Order, step: number): LogiTrackNode[] {
  const n = Math.max(0, Math.min(step, LOGI_STAGES.length - 1))
  const nodes: LogiTrackNode[] = []
  for (let i = 0; i <= n; i++) {
    nodes.push({ stage: LOGI_STAGES[i], time: order.createdAt + i * 10 * 3600 * 1000 })
  }
  return nodes.reverse()
}

/* ================= 商品评价（模拟，确定性生成） ================= */

export interface Review {
  id: string
  productId: string
  /** 打码昵称 */
  user: string
  /** 头像渐变色相（0-360），渲染为 SVG/渐变占位头像 */
  hue: number
  star: number
  content: LangText
  timeAgo: LangText
  spec: LangText
  likes: number
  /** 晒单图占位（渐变类名数组），空数组 = 无图 */
  images: string[]
  /** 我自己写的评价 */
  mine?: boolean
}

const REVIEW_NAMES = [
  '星**', '小星**', '木**子', '阿**', '老**周', '南**风',
  '桃**酱', '风**筝', '柠檬**', '奶茶**', '晚**风',
  '一颗**梅', '柚**子', '茶**茶', '跳**跳', '米**粒',
]

const REVIEW_TIME_AGOS: LangText[] = [
  { zh: '1 天前', en: '1d ago' },
  { zh: '3 天前', en: '3d ago' },
  { zh: '5 天前', en: '5d ago' },
  { zh: '1 周前', en: '1w ago' },
  { zh: '2 周前', en: '2w ago' },
  { zh: '1 个月前', en: '1mo ago' },
]

const REVIEW_TEXTS: { star: number; content: LangText }[] = [
  { star: 5, content: { zh: '质量超出预期，包装严实，物流很快，非常满意！', en: 'Quality beyond expectations, well packed, fast delivery. Very satisfied!' } },
  { star: 5, content: { zh: '回购第三次了，家人都说好，值得推荐。', en: 'Third repurchase, my family loves it. Highly recommended.' } },
  { star: 5, content: { zh: '客服态度好，发货速度快，五星好评！', en: 'Great service and quick shipping. Five stars!' } },
  { star: 5, content: { zh: '新鲜度满分，冰袋还很足，细节到位。', en: 'Perfect freshness, plenty of ice packs, thoughtful details.' } },
  { star: 5, content: { zh: '颜值很高，送礼也有面子，朋友很喜欢。', en: 'Looks great, perfect as a gift. My friend loved it.' } },
  { star: 5, content: { zh: '分量足，口感好，全家都爱吃。', en: 'Generous portion and great taste, the whole family enjoys it.' } },
  { star: 5, content: { zh: '质感一流，各方面都很给力，好评！', en: 'First-class feel, great in every way. Thumbs up!' } },
  { star: 4, content: { zh: '整体不错，性价比高，就是配送慢了半天。', en: 'Pretty good overall, great value, though delivery was half a day late.' } },
  { star: 4, content: { zh: '和描述一致，做工细致，用着很顺手。', en: 'Matches the description, fine workmanship, easy to use.' } },
  { star: 4, content: { zh: '第二次购买了，品质稳定，信赖星选。', en: 'Second purchase, consistent quality. I trust StarPick.' } },
  { star: 4, content: { zh: '功能齐全，上手简单，日常使用足够了。', en: 'Full-featured and simple, enough for daily needs.' } },
  { star: 3, content: { zh: '中规中矩，符合价格预期，可以接受。', en: 'Average, matches the price. Acceptable.' } },
]

const REVIEW_IMAGE_POOL = [
  'from-rose-200 to-amber-100',
  'from-sky-200 to-indigo-100',
  'from-emerald-200 to-lime-100',
  'from-amber-200 to-rose-100',
  'from-violet-200 to-pink-100',
  'from-teal-200 to-cyan-100',
]

/** 确定性伪随机（FNV-1a 种子 + LCG），保证每次刷新生成的评价一致 */
function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function makeRng(seed: number): () => number {
  let s = seed || 1
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

/** 每个商品 5~15 条模拟评价（由商品 id 确定性生成） */
export function mockReviews(productId: string): Review[] {
  const rand = makeRng(hashSeed(`rv:${productId}`))
  const count = 5 + Math.floor(rand() * 11)
  const p = productById(productId)
  const out: Review[] = []
  for (let i = 0; i < count; i++) {
    const txt = REVIEW_TEXTS[Math.floor(rand() * REVIEW_TEXTS.length)]
    const hasImg = rand() < 0.35
    const imgCount = hasImg ? 1 + Math.floor(rand() * 2) : 0
    const start = Math.floor(rand() * REVIEW_IMAGE_POOL.length)
    const images: string[] = []
    for (let k = 0; k < imgCount; k++) {
      images.push(REVIEW_IMAGE_POOL[(start + k) % REVIEW_IMAGE_POOL.length])
    }
    const skuDef = p?.skus[Math.floor(rand() * (p?.skus.length ?? 1))]
    out.push({
      id: `${productId}-mr${i}`,
      productId,
      user: REVIEW_NAMES[Math.floor(rand() * REVIEW_NAMES.length)],
      hue: Math.floor(rand() * 360),
      star: txt.star,
      content: txt.content,
      timeAgo: REVIEW_TIME_AGOS[Math.floor(rand() * REVIEW_TIME_AGOS.length)],
      spec: skuDef ? skuDef.label : { zh: '默认规格', en: 'Default' },
      likes: Math.floor(rand() * 186),
      images,
    })
  }
  return out
}

/** 商品卡角标用的评分统计（仅模拟评价，不含我的评价） */
export function reviewStats(productId: string): { rating: number; count: number } {
  const list = mockReviews(productId)
  const avg = list.reduce((s, r) => s + r.star, 0) / list.length
  return { rating: Math.round(avg * 10) / 10, count: list.length }
}

/* ================= PLUS 会员价 ================= */

/** 商品+SKU 的会员价（无会员价定义时返回 null） */
export function plusPriceOf(p: Product, sku?: Sku): number | null {
  if (p.plusPrice == null) return null
  return p.plusPrice + (sku?.delta ?? 0)
}

/** 结算/详情用的实际单价：PLUS 生效且商品有会员价时取会员价 */
export function unitPriceOf(p: Product, sku: Sku, isPlus: boolean): number {
  const pp = plusPriceOf(p, sku)
  return isPlus && pp != null ? pp : p.price + sku.delta
}

/* ================= 直播间（模拟） ================= */

export interface LiveRoom {
  id: string
  /** 打码主播名 */
  anchor: string
  /** 主播头像/弹幕配色色相（0-360） */
  hue: number
  title: LangText
  /** 封面渐变类名 */
  cover: string
  /** 初始在线人数 */
  baseViewers: number
  /** 讲解商品池 */
  productIds: string[]
}

export const LIVE_ROOMS: LiveRoom[] = [
  {
    id: 'lv1',
    anchor: '星主播·小鹿',
    hue: 348,
    title: { zh: '水果狂欢节 · 产地直发专场', en: 'Fruit Festival · Farm Direct Special' },
    cover: 'from-rose-500 via-red-400 to-orange-300',
    baseViewers: 8642,
    productIds: ['p1', 'p2', 'p4'],
  },
  {
    id: 'lv2',
    anchor: '星主播·阿岚',
    hue: 265,
    title: { zh: '数码焕新夜 · 旗舰耳机开箱', en: 'Digital Night · Flagship Headphones Unboxed' },
    cover: 'from-indigo-500 via-violet-400 to-sky-300',
    baseViewers: 5210,
    productIds: ['p5', 'p6', 'p8'],
  },
  {
    id: 'lv3',
    anchor: '星主播·棉棉',
    hue: 160,
    title: { zh: '家居好物节 · 床品改造计划', en: 'Home Fest · Bedding Makeover Plan' },
    cover: 'from-emerald-500 via-teal-400 to-lime-300',
    baseViewers: 3488,
    productIds: ['p9', 'p10', 'p11'],
  },
  {
    id: 'lv4',
    anchor: '星主播·桃桃',
    hue: 330,
    title: { zh: '美妆大牌日 · 焕亮实测', en: 'Beauty Brand Day · Glow Test Live' },
    cover: 'from-fuchsia-500 via-pink-400 to-rose-300',
    baseViewers: 6725,
    productIds: ['p14', 'p15', 'p16'],
  },
]

/** 直播间自动弹幕池（模拟观众发言） */
export const LIVE_DANMAKU: LangText[] = [
  { zh: '主播这个价格真的绝了！', en: 'This price is unreal, host!' },
  { zh: '刚下单，坐等发货～', en: 'Just ordered, waiting for shipping~' },
  { zh: '有运费险吗？', en: 'Is shipping insurance included?' },
  { zh: '上一单的质量超好，回购！', en: 'Last order was great, buying again!' },
  { zh: '宝子们冲，库存不多了', en: 'Go go, stock is running low!' },
  { zh: '这个颜色有货吗？', en: 'Is this color in stock?' },
  { zh: '讲解一下赠品呗～', en: 'Please show the free gifts~' },
  { zh: '直播间专属券在哪领？', en: 'Where do I get the live-only coupon?' },
  { zh: '已经看半小时了，太上头', en: 'Been watching for 30 min, so addictive' },
  { zh: '求讲解那款降噪耳机！', en: 'Please cover the ANC headphones!' },
  { zh: '冷链真的很快，昨天下的今天就到', en: 'Cold chain is fast, ordered yesterday arrived today' },
  { zh: '新来的宝子点关注不迷路', en: 'New here, follow so you don\'t get lost' },
]

/* ================= 问大家（模拟） ================= */

export interface QaAnswer {
  /** 打码答主 */
  user: string
  hue: number
  content: LangText
  likes: number
}

export interface QaItem {
  id: string
  productId: string
  /** 打码提问者 */
  user: string
  hue: number
  question: LangText
  answers: QaAnswer[]
}

const QA_QUESTIONS: LangText[] = [
  { zh: '这个和店里买的有区别吗？', en: 'Is this different from store-bought ones?' },
  { zh: '保质期多久？发货快吗？', en: 'How long is the shelf life? Fast shipping?' },
  { zh: '敏感肌可以用吗？', en: 'Is it safe for sensitive skin?' },
  { zh: '送人包装怎么样，上档次吗？', en: 'How is the gift packaging? Looks premium?' },
  { zh: '老人小孩都能用吗？', en: 'Is it suitable for both seniors and kids?' },
  { zh: '冬天用会不会太薄/太干？', en: 'Is it too thin/dry for winter?' },
  { zh: '和上一代比升级了什么？', en: 'What\'s upgraded compared to the last gen?' },
  { zh: '尺寸标准吗，需要买大一码吗？', en: 'True to size, or should I size up?' },
  { zh: '有没有赠品？', en: 'Are there any free gifts?' },
  { zh: '坏果/破损怎么赔付？', en: 'How does the damage refund work?' },
]

const QA_ANSWERS: LangText[] = [
  { zh: '买过两次了，和专柜没差别，放心入。', en: 'Bought twice, identical to the boutique version. Go for it.' },
  { zh: '我当天晚上下单，第二天中午就到了，包装很严实。', en: 'Ordered at night and it arrived by noon the next day, well packed.' },
  { zh: '我是敏感肌，用着不刺激，可以先买小规格试试。', en: 'I have sensitive skin and it\'s gentle; try the small size first.' },
  { zh: '上周刚送人，对方很喜欢，盒子挺精致的。', en: 'Gifted it last week, they loved it — the box is quite refined.' },
  { zh: '全家都在用，老人反馈说很舒服。', en: 'Whole family uses it, my elders say it\'s comfortable.' },
  { zh: '升级主要在续航和降噪，老款用户表示提升明显。', en: 'Upgrades are battery and ANC; as a previous owner the jump is clear.' },
  { zh: '尺码正常，我按平时码买的刚刚好。', en: 'True to size — I took my usual and it fits perfectly.' },
  { zh: '有赠品！我那次送了试用装，具体以店铺页为准。', en: 'Yes, mine came with trial sizes — check the product page for details.' },
  { zh: '坏果拍照找客服，秒赔，服务不错。', en: 'Photo the damaged fruit and contact support — instant refund, great service.' },
  { zh: '冬天用刚好，不闷也不干。', en: 'Just right for winter, neither stuffy nor drying.' },
]

/** 每个商品 2~6 条模拟问答（由商品 id 确定性生成） */
export function mockQas(productId: string): QaItem[] {
  const rand = makeRng(hashSeed(`qa:${productId}`))
  const count = 2 + Math.floor(rand() * 5)
  const out: QaItem[] = []
  const qStart = Math.floor(rand() * QA_QUESTIONS.length)
  for (let i = 0; i < count; i++) {
    const ansCount = 1 + Math.floor(rand() * 3)
    const answers: QaAnswer[] = []
    const aStart = Math.floor(rand() * QA_ANSWERS.length)
    for (let k = 0; k < ansCount; k++) {
      answers.push({
        user: REVIEW_NAMES[Math.floor(rand() * REVIEW_NAMES.length)],
        hue: Math.floor(rand() * 360),
        content: QA_ANSWERS[(aStart + k) % QA_ANSWERS.length],
        likes: Math.floor(rand() * 88),
      })
    }
    out.push({
      id: `${productId}-qa${i}`,
      productId,
      user: REVIEW_NAMES[Math.floor(rand() * REVIEW_NAMES.length)],
      hue: Math.floor(rand() * 360),
      question: QA_QUESTIONS[(qStart + i) % QA_QUESTIONS.length],
      answers,
    })
  }
  return out
}

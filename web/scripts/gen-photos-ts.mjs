// 临时脚本：扫描 web/src/assets/mall/ 生成 photos.ts（photos.ts 由脚本维护，不要手改）
import { readdirSync, writeFileSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dir = resolve(here, '../src/assets/mall')
const files = new Set(readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && statSync(join(dir, f)).size > 4000))

const rel = (name) => `'../../assets/mall/${name}'`

const productIds = [...Array(24).keys()].map((i) => `p${String(i + 1).padStart(2, '0')}`)
const banners = ['banner-1', 'banner-2', 'banner-3', 'banner-4']
const lives = ['live-1', 'live-2', 'live-3', 'live-4', 'live-5']

let imports = []
const productEntries = []
for (const id of productIds) {
  const names = [`${id}-1.jpg`, `${id}-2.jpg`, `${id}-3.jpg`].filter((n) => files.has(n))
  if (names.length === 0) continue
  const vars = names.map((n) => {
    const v = `img_${n.replace(/[-.]/g, '_')}`
    imports.push(`import ${v} from ${rel(n)}`)
    return v
  })
  productEntries.push(`  ${id}: [${vars.join(', ')}],`)
}
const bannerEntries = []
for (const id of banners) {
  if (!files.has(`${id}.jpg`)) continue
  const v = `img_${id.replace(/-/g, '_')}`
  imports.push(`import ${v} from ${rel(id + '.jpg')}`)
  bannerEntries.push(`  ${id.replace(/^banner-/, 'b')}: ${v},`)
}
const liveEntries = []
for (const id of lives) {
  if (!files.has(`${id}.jpg`)) continue
  const v = `img_${id.replace(/-/g, '_')}`
  imports.push(`import ${v} from ${rel(id + '.jpg')}`)
  liveEntries.push(`  lv${id.split('-')[1]}: ${v},`)
}
let promoLine = ''
if (files.has('promo-1.jpg')) {
  imports.push(`import img_promo from ${rel('promo-1.jpg')}`)
  promoLine = 'export const PROMO_PHOTO: string | undefined = img_promo'
}
let floorLine = ''
if (files.has('floor-1.jpg')) {
  imports.push(`import img_floor from ${rel('floor-1.jpg')}`)
  floorLine = 'export const FLOOR_PHOTO: string | undefined = img_floor'
}

const out = `/**
 * mall-pc 免费图库真实照片资产挂载（由 web/scripts/fetch-mall-images.mjs 下载后生成，勿手改）。
 * 每张图片来源与授权页见同目录 credits.json。
 */
${imports.join('\n')}

/** 商品照片：id → 1~3 张（详情弹层多图切换/缩略变体复用，objectPosition 区分裁剪） */
export const PRODUCT_PHOTOS: Record<string, string[]> = {
${productEntries.join('\n')}
}

/** 首页 banner 背景（宽幅横图） */
export const BANNER_PHOTOS: Record<string, string> = {
${bannerEntries.join('\n')}
}

/** 直播间封面 */
export const LIVE_COVER_PHOTOS: Record<string, string> = {
${liveEntries.join('\n')}
}

${promoLine || 'export const PROMO_PHOTO: string | undefined = undefined'}

${floorLine || 'export const FLOOR_PHOTO: string | undefined = undefined'}
`
writeFileSync(resolve(here, '../src/pages/mall-pc/photos.ts'), out, 'utf8')
console.log('photos.ts written:', files.size, 'images;', productEntries.length, 'products;', bannerEntries.length, 'banners;', liveEntries.length, 'lives')

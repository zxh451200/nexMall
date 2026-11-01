// 临时清理脚本：删除剪贴画/透明PNG/受限授权/过小的图片（运行后可删除）
import { readFileSync, writeFileSync, unlinkSync, statSync, existsSync, readdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dir = resolve(here, '../src/assets/mall')
const creditsPath = join(dir, 'credits.json')
const manifest = JSON.parse(readFileSync(creditsPath, 'utf8'))

const badSource = [
  /cdn\.pixabay\.com\/.*\.png/i, // pixabay png = 插画/剪贴画
  /image_png_800/i, // rawpixel 抠图透明 PNG
  /image_png_800|dark_image_png/i, // rawpixel 透明 PNG（去重覆盖两种写法）
  /__180\.png/i,
  /\/restricted/i, // metmuseum restricted（授权存疑）
]
const badNames = new Set(['p09-1.jpg', 'p09-3.jpg']) // metmuseum preview 古董画（与商品无关）

const removed = []
for (const m of manifest.files) {
  const p = join(dir, m.file)
  if (!existsSync(p)) continue
  const size = statSync(p).size
  if (size < 16000 || badNames.has(m.file) || badSource.some((re) => re.test(m.source))) {
    unlinkSync(p)
    removed.push(`${m.file} (${(size / 1024).toFixed(0)}KB) ${m.source.slice(0, 70)}`)
  }
}
manifest.files = manifest.files.filter((m) => existsSync(join(dir, m.file)))
writeFileSync(creditsPath, JSON.stringify(manifest, null, 2))
console.log('removed', removed.length)
for (const r of removed) console.log(' -', r)
const rest = readdirSync(dir).filter((f) => /\.jpe?g$/.test(f))
console.log('remaining jpg:', rest.length)

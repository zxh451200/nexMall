// 临时脚本：删除 credits.json 里没有来源记录的图片（重新下载以补全来源审计信息）
import { readFileSync, unlinkSync, existsSync, readdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const dir = resolve(here, '../src/assets/mall')
const manifest = JSON.parse(readFileSync(join(dir, 'credits.json'), 'utf8'))
const withCredits = new Set(manifest.files.map((f) => f.file))
const removed = []
for (const f of readdirSync(dir)) {
  if (!/\.jpe?g$/.test(f)) continue
  if (!withCredits.has(f)) {
    unlinkSync(join(dir, f))
    removed.push(f)
  }
}
console.log('removed without-credits:', removed.length, removed.join(', '))

/**
 * mall-pc 免费图库图片下载脚本（node 内置 fetch，无第三方依赖）。
 *
 * 用法：cd web && node scripts/fetch-mall-images.mjs [--force]
 *  - --force 重新下载已存在的文件。
 *  - 产物：web/src/assets/mall/*.jpg + credits.json（每张图的来源页 URL，便于授权审计）。
 *
 * 数据源（按顺序尝试）：
 *  1. Openverse API（GET /v1/images/?q=...&license_type=commercial，匿名有限流，请求间 sleep 1.5s）；
 *  2. Bing 图片搜索 CC 授权过滤（qft=+filterui:license-L1，即 Creative Commons），
 *     仅保留可达图床（cdn.pixabay.com / images.unsplash.com / images.pexels.com /
 *     live.staticflickr.com / publicdomainpictures.net 等），按图床规则取 800px 级别图。
 * 每张图 ≤300KB、校验 JPEG/PNG magic；某关键词全部失败时换近义词重试一次；
 * 最终仍失败的文件保留在报告里（页面上回退到原有渐变占位图）。
 */
import { mkdirSync, writeFileSync, existsSync, statSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = resolve(HERE, '../src/assets/mall')
const MAX_BYTES = 300 * 1024
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const FORCE = process.argv.includes('--force')

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'

/* ---------------- 目标清单：文件名 → 关键词候选（近义词依次重试） ---------------- */

// 24 个商品 × 3 张（主图 + 详情/缩略变体）
const PRODUCT_KEYWORDS = {
  p01: ['smartphone', 'mobile phone', 'iphone'],
  p02: ['laptop computer', 'laptop'],
  p03: ['headphones', 'earphones'],
  p04: ['television screen', 'tv living room'],
  p05: ['washing machine'],
  p06: ['refrigerator kitchen', 'fridge'],
  p07: ['mens jacket', 'jacket clothing', 'leather jacket'],
  p08: ['knitted sweater', 'cardigan', 'wool sweater woman', 'sweater'],
  p09: ['pajamas', 'flannel shirt', 'nightwear', 'pyjama'],
  p10: ['skincare bottle', 'cosmetic bottle'],
  p11: ['lipstick makeup', 'lipstick'],
  p12: ['face cream jar', 'soap bar'],
  p13: ['mixed nuts', 'nuts food'],
  p14: ['strawberry', 'strawberries'],
  p15: ['olive oil bottle', 'olive oil', 'oil bottle'],
  p16: ['sofa living room', 'sofa'],
  p17: ['wooden desk', 'desk office'],
  p18: ['bed sheets', 'bedding bedroom'],
  p19: ['baby bottle', 'baby milk', 'baby feeding'],
  p20: ['toy building blocks', 'lego bricks', 'toy blocks'],
  p21: ['baby towel', 'towel stack'],
  p22: ['books stack', 'books'],
  p23: ['notebook stationery', 'journal notebook'],
  p24: ['bluetooth speaker', 'loudspeaker'],
}

// banner 宽幅横图 4 张 + 直播封面 5 张 + 大促卡 1 张 + 楼层活动位 1 张
const EXTRA_KEYWORDS = {
  'banner-1': ['gift boxes ribbon', 'gift box'],
  'banner-2': ['electronics gadgets desk', 'gadgets'],
  'banner-3': ['cozy living room', 'living room interior'],
  'banner-4': ['fresh fruits market', 'fruits'],
  'live-1': ['tech gadgets flatlay', 'smartphone desk'],
  'live-2': ['cooking kitchen food', 'kitchen cooking'],
  'live-3': ['perfume cosmetics', 'makeup products'],
  'live-4': ['fashion clothes rack', 'fashion clothing'],
  'live-5': ['home interior design', 'interior'],
  'promo-1': ['kitchen appliances', 'modern kitchen'],
  'floor-1': ['home decor cozy', 'home decoration'],
}

/** 每个目标的张数（banner/live 1 张，商品 3 张） */
const PER_TARGET = (file) => (file.startsWith('p') && /^p\d\d$/.test(file) ? 3 : 1)

/* ---------------- 底层请求 ---------------- */

async function fetchText(url, timeoutMs = 20000) {
  const res = await fetch(url, {
    headers: { 'user-agent': UA, accept: 'text/html,application/json;q=0.9,*/*;q=0.8' },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: 'follow',
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.text()
}

/** 明显不是实拍照片的候选直接跳过（剪贴画/矢量/未知授权） */
function isClipartLike(url) {
  return (
    /cdn\.pixabay\.com\/.*\.png(\?|$)/.test(url) || // pixabay png = 插画/矢量剪贴画
    /openclipart\.org/.test(url) ||
    /\.svg(\?|$)/.test(url) ||
    /\.gif(\?|$)/.test(url) ||
    /\/restricted/.test(url) || // metmuseum restricted（授权存疑）
    /images\.rawpixel\.com\/(image|dark_image)_png/.test(url) // rawpixel 抠图透明 PNG
  )
}

/** 下载一张图并校验（JPEG/PNG magic + ≤MAX_BYTES + ≥MIN_BYTES），超限返回 null 由调用方换下一档 */
async function fetchImage(url, timeoutMs = 12000) {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': UA, accept: 'image/*,*/*;q=0.8' },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'follow',
    })
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    const isJpg = buf[0] === 0xff && buf[1] === 0xd8
    const isPng = buf[0] === 0x89 && buf[1] === 0x50
    const isWebp = buf.slice(0, 4).toString('ascii') === 'RIFF'
    if (!isJpg && !isPng && !isWebp) return null
    if (buf.length < 16000) return null // 过小多为缩略图/剪贴画/报错图
    if (buf.length > MAX_BYTES) return { tooBig: true, bytes: buf.length }
    return { buf, bytes: buf.length }
  } catch {
    return null
  }
}

/* ---------------- 数据源 1：Openverse（可达时优先） ---------------- */

let openverseDown = false // 一次探测失败后本进程内不再尝试

async function searchOpenverse(q) {
  if (openverseDown) return []
  try {
    const txt = await fetchText(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&license_type=commercial&size=medium&page_size=10`,
      12000,
    )
    const json = JSON.parse(txt)
    return (json.results || [])
      .filter((r) => r && (r.url || r.thumbnail))
      .map((r) => ({ url: r.url || r.thumbnail, page: r.foreign_landing_url || '', via: 'openverse' }))
  } catch {
    openverseDown = true
    console.log('[openverse] 不可达（网络受限），后续改用 Bing CC 过滤兜底')
    return []
  }
}

/* ---------------- 数据源 2：Bing 图片搜索（CC 授权过滤） ---------------- */

/** 仅保留在这些可达图床上（downloadHostLadder 会按图床生成尺寸梯度） */
const HOST_LADDERS = [
  {
    test: /cdn\.pixabay\.com/,
    ladder: (u) => [u.replace(/__(?:180|340)\.jpg$/, '_960_720.jpg'), u.replace(/__(?:180|340)\.jpg$/, '_640.jpg'), u],
  },
  {
    test: /images\.unsplash\.com/,
    ladder: (u) => [`${u.split('?')[0]}?w=800&q=75&fm=jpg`, `${u.split('?')[0]}?w=640&q=70&fm=jpg`],
  },
  {
    test: /images\.pexels\.com/,
    ladder: (u) => [`${u.split('?')[0]}?auto=compress&cs=tinysrgb&w=800`, `${u.split('?')[0]}?auto=compress&cs=tinysrgb&w=640`],
  },
  {
    test: /live\.staticflickr\.com/,
    ladder: (u) => [u.replace(/_[a-z]\.jpg$/, '_c.jpg'), u.replace(/_[a-z]\.jpg$/, '_z.jpg'), u.replace(/_[a-z]\.jpg$/, '_b.jpg'), u],
  },
  {
    test: /publicdomainpictures\.net/,
    ladder: (u) => [u.replace('/t1/', '/velka/').replace('/t2/', '/velka/'), u.replace('/velka/', '/t2/'), u],
  },
  { test: /./, ladder: (u) => [u] }, // 其他图床原样尝试
]

const PREFERRED_HOSTS = [
  'cdn.pixabay.com',
  'images.unsplash.com',
  'images.pexels.com',
  'live.staticflickr.com',
  'img.rawpixel.com',
  'images.rawpixel.com',
  'pixnio.com',
  'publicdomainpictures.net',
]

async function searchBing(q) {
  const url = `https://cn.bing.com/images/search?q=${encodeURIComponent(q)}&qft=%2bfilterui%3alicense-L1&form=IRFLTR`
  const html = await fetchText(url, 20000)
  // 每个 iusc 节点带 m="{&quot;murl&quot;:...,&quot;purl&quot;:...}"（HTML 转义 JSON）
  const out = []
  const re = /m="({[^"]+})"/g
  let m
  while ((m = re.exec(html))) {
    try {
      const obj = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'))
      if (obj.murl) out.push({ url: obj.murl, page: obj.purl || '', via: 'bing-cc' })
    } catch {
      /* 忽略解析失败的节点 */
    }
  }
  // 可达图床优先，保持 Bing 相关度顺序
  const score = (u) => {
    const i = PREFERRED_HOSTS.findIndex((h) => u.includes(h))
    return i === -1 ? PREFERRED_HOSTS.length : i
  }
  return out.sort((a, b) => score(a.url) - score(b.url))
}

/* ---------------- 下载一个目标：关键词候选 → 候选图池 → 挑 need 张不重复的 ---------------- */

async function fetchTarget(file, queries, need, usedUrls) {
  let pool = []
  for (const q of queries) {
    let candidates = await searchOpenverse(q)
    await sleep(1500) // Openverse 匿名限流：请求间隔 1.5s
    if (candidates.length === 0) {
      candidates = await searchBing(q)
      await sleep(1200)
    }
    pool = pool.concat(candidates.filter((c) => !usedUrls.has(c.url)))
    if (pool.length >= need * 4) break // 候选足够多就不再换关键词
  }

  const got = []
  for (const c of pool) {
    if (got.length >= need) break
    if (usedUrls.has(c.url)) continue
    if (isClipartLike(c.url)) continue
    const ladder = HOST_LADDERS.find((h) => h.test.test(c.url))
    for (const u of ladder.ladder(c.url)) {
      if (usedUrls.has(u)) break
      const r = await fetchImage(u)
      if (!r) continue
      if (r.tooBig) continue // 超 300KB：试下一档/下一张
      got.push({ url: u, page: c.page, via: c.via, query: '', bytes: r.bytes, buf: r.buf })
      usedUrls.add(u)
      break
    }
  }
  return got
}

/* ---------------- 主流程 ---------------- */

async function main() {
  mkdirSync(OUT_DIR, { recursive: true })
  const creditsPath = join(OUT_DIR, 'credits.json')
  const manifest = existsSync(creditsPath)
    ? JSON.parse(readFileSync(creditsPath, 'utf8'))
    : { note: 'mall-pc 图片来源清单（免费/CC 授权图库，供审计）', files: [] }

  const targets = [
    ...Object.keys(PRODUCT_KEYWORDS).map((id) => ({ file: id, queries: PRODUCT_KEYWORDS[id] })),
    ...Object.keys(EXTRA_KEYWORDS).map((id) => ({ file: id, queries: EXTRA_KEYWORDS[id] })),
  ]

  let ok = 0
  let reused = 0
  const failed = []
  const usedUrls = new Set()

  for (const { file, queries } of targets) {
    const need = PER_TARGET(file)
    const names = need === 1 ? [`${file}.jpg`] : [...Array(need).keys()].map((i) => `${file}-${i + 1}.jpg`)

    // 已存在的文件不再重下（--force 除外），并把它们的来源 URL 标记为已用避免重复
    const todo = []
    for (const name of names) {
      const path = join(OUT_DIR, name)
      if (!FORCE && existsSync(path) && statSync(path).size > 4000) {
        reused++
        const meta = manifest.files.find((f) => f.file === name)
        if (meta) usedUrls.add(meta.source)
      } else {
        todo.push(name)
      }
    }
    if (todo.length === 0) continue

    const got = await fetchTarget(file, queries, todo.length, usedUrls)
    for (let i = 0; i < Math.min(got.length, todo.length); i++) {
      const name = todo[i]
      const r = got[i]
      writeFileSync(join(OUT_DIR, name), r.buf)
      const entry = manifest.files.find((f) => f.file === name)
      const meta = { file: name, via: r.via, query: queries[0], source: r.url, pageUrl: r.page, bytes: r.bytes }
      if (entry) Object.assign(entry, meta)
      else manifest.files.push(meta)
      console.log(`[ok] ${name}  ${(r.bytes / 1024).toFixed(0)}KB  ${r.via}  ${r.url.slice(0, 90)}`)
      ok++
    }
    if (got.length < todo.length) {
      failed.push(`${file}: ${got.length}/${todo.length} 张`)
    }
  }

  writeFileSync(creditsPath, JSON.stringify(manifest, null, 2))

  console.log('\n===== 结果 =====')
  console.log(`新下载 ${ok} 张，已存在复用 ${reused} 张`)
  const all = targets.flatMap(({ file }) => {
    const need = PER_TARGET(file)
    return need === 1 ? [`${file}.jpg`] : [...Array(need).keys()].map((i) => `${file}-${i + 1}.jpg`)
  })
  let total = 0
  let missing = []
  for (const name of all) {
    const p = join(OUT_DIR, name)
    if (existsSync(p)) total += statSync(p).size
    else missing.push(name)
  }
  console.log(`图片总数 ${all.length - missing.length}/${all.length}，总体积 ${(total / 1024 / 1024).toFixed(2)}MB`)
  if (missing.length) console.log(`缺失（页面回退渐变占位）：\n  ${missing.join('\n  ')}`)
  if (failed.length) console.log(`不足额目标：\n  ${failed.join('\n  ')}`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})

/**
 * 生成 PWA 占位图标（无第三方依赖）。
 * 用法：node scripts/generate-icons.mjs
 * 产物：public/icons/icon-192.png、public/icons/icon-512.png
 *
 * 图标为品牌色底 + 白色地球线稿，内容控制在可遮罩安全区（半径 40%）内，
 * 因此 manifest 里可以标 `purpose: "any maskable"`。
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = resolve(here, '..', 'public', 'icons')

// hsl(8 55% 32%) ≈ #7f3125，与 index.html 的 theme-color 保持一致。
const BG = [127, 49, 37]
const FG = [255, 255, 255]
const SAMPLES = 3

const CRC_TABLE = new Uint32Array(256)
for (let n = 0; n < 256; n += 1) {
  let c = n
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  CRC_TABLE[n] = c >>> 0
}

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const name = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])), 0)
  return Buffer.concat([length, name, data, crc])
}

/** 归一化坐标 (-1..1) 下判断是否落在地球线稿上。 */
function inGlobe(px, py, size) {
  const nx = (px / size) * 2 - 1
  const ny = (py / size) * 2 - 1
  const radius = Math.hypot(nx, ny)
  if (Math.abs(radius - 0.34) <= 0.04) return true
  if (Math.abs(ny) <= 0.024 && Math.abs(nx) <= 0.34) return true
  const meridian = Math.hypot(nx / 0.18, ny / 0.34)
  if (Math.abs(meridian - 1) <= 0.05 && Math.abs(nx) <= 0.34) return true
  return false
}

function encodePng(size) {
  const stride = size * 4 + 1
  const raw = Buffer.alloc(stride * size)

  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0 // filter: none
    for (let x = 0; x < size; x += 1) {
      let hits = 0
      for (let sy = 0; sy < SAMPLES; sy += 1) {
        for (let sx = 0; sx < SAMPLES; sx += 1) {
          const px = x + (sx + 0.5) / SAMPLES
          const py = y + (sy + 0.5) / SAMPLES
          if (inGlobe(px, py, size)) hits += 1
        }
      }
      const mix = hits / (SAMPLES * SAMPLES)
      const offset = y * stride + 1 + x * 4
      raw[offset] = Math.round(BG[0] * (1 - mix) + FG[0] * mix)
      raw[offset + 1] = Math.round(BG[1] * (1 - mix) + FG[1] * mix)
      raw[offset + 2] = Math.round(BG[2] * (1 - mix) + FG[2] * mix)
      raw[offset + 3] = 255
    }
  }

  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // color type: RGBA
  header[10] = 0 // compression
  header[11] = 0 // filter
  header[12] = 0 // interlace

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync(outDir, { recursive: true })
for (const size of [192, 512]) {
  const file = resolve(outDir, `icon-${size}.png`)
  writeFileSync(file, encodePng(size))
  console.log(`wrote ${file}`)
}

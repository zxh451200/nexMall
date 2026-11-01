/**
 * ArtImage：商品图组件。
 * - 有真实照片（data.ts 挂上的免费图库资产）：显示 <img>（lazy + object-cover），
 *   叠加轻微渐变压角保证浮层白字可读；variant 用于同图不同裁剪位（模拟多角度变体）；
 * - 无照片：回退到原内联 SVG 渐变占位（调色板由 .mall-pc-scope 的 --mpc-art-* 提供）。
 */
import type { Product } from '../data'

/** 同一张照片在不同 variant 下的 objectPosition（模拟"同图不同裁剪"的变体） */
const CROPS = ['50% 50%', '50% 20%', '50% 80%', '32% 50%', '68% 50%']

const DECOR = [
  { cx: 92, cy: 26, r: 26 },
  { cx: 22, cy: 96, r: 34 },
  { cx: 100, cy: 92, r: 20 },
]

export function ArtImage({
  product,
  variant = 0,
  className,
}: {
  product: Product
  variant?: number
  className?: string
}) {
  const photos = product.photos
  if (photos && photos.length > 0) {
    return (
      <div className={`mpc-art relative overflow-hidden ${className ?? ''}`}>
        <img
          src={photos[variant % photos.length]}
          alt=""
          loading="lazy"
          decoding="async"
          className="block h-full w-full object-cover"
          style={{ objectPosition: CROPS[variant % CROPS.length] }}
        />
        {/* 轻微渐变压角：底部轻压暗，保证叠加白字可读 */}
        <span className="mpc-photo-shade pointer-events-none absolute inset-0" aria-hidden="true" />
      </div>
    )
  }

  const gid = `mpcg-${product.id}-${variant}`
  const decor = DECOR[(variant + product.art) % DECOR.length]
  const shift = variant * 14
  const Icon = product.icon
  return (
    <div className={`mpc-art relative overflow-hidden ${className ?? ''}`}>
      <svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={`var(--mpc-art-${product.art}a)`} />
            <stop offset="100%" stopColor={`var(--mpc-art-${product.art}b)`} />
          </linearGradient>
        </defs>
        <rect width="120" height="120" fill={`url(#${gid})`} />
        <circle cx={decor.cx + shift} cy={decor.cy} r={decor.r} fill="rgba(255,255,255,0.22)" />
        <circle cx={120 - decor.cx} cy={120 - decor.cy - shift * 0.4} r={decor.r * 0.55} fill="rgba(255,255,255,0.14)" />
        <path d={`M0 ${96 + shift} Q 30 ${78 + shift} 60 ${94 + shift} T 120 ${88 + shift} V 120 H 0 Z`} fill="rgba(255,255,255,0.16)" />
      </svg>
      <Icon
        className="absolute inset-0 m-auto size-10 text-white/90 drop-shadow md:size-12"
        strokeWidth={1.3}
        aria-hidden="true"
      />
    </div>
  )
}

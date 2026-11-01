import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'

import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'

interface SmartImageProps {
  src?: string
  srcSet?: string
  sizes?: string
  alt: string
  className?: string
  imgClassName?: string
  loading?: 'eager' | 'lazy'
  /** 无图占位的确定性种子（通常传商品/SKU ID）：同一资源永远得到同一配色。 */
  seed?: string
}

/* 占位图配色：低饱和的品牌邻色系，任意种子都能落到一组和谐配色上。 */
const PALETTES: ReadonlyArray<readonly [string, string]> = [
  ['#e8e1d3', '#d5c8b5'], // 石色
  ['#dfe4e0', '#c4cfc8'], // 鼠尾草
  ['#e7e0e2', '#d2c3c9'], // 灰玫瑰
  ['#ece4d5', '#ddcaa8'], // 麦色
  ['#e0e3e6', '#c5cbd2'], // 石板
]

function hashSeed(seed: string): number {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  }
  return hash
}

/** 无封面时的商品占位画：按种子取渐变，缀一个大号首字，观感是“设计留白”而不是“图片挂了”。 */
export function PlaceholderArt({ seed, label }: { seed: string; label: string }) {
  const [from, to] = PALETTES[hashSeed(seed) % PALETTES.length]
  const initial = (label.trim()[0] || '#').toUpperCase()
  return (
    <div
      aria-hidden="true"
      className="relative flex h-full w-full items-center justify-center overflow-hidden [container-type:inline-size]"
      style={{ background: `linear-gradient(135deg, ${from} 0%, ${to} 100%)` }}
    >
      <span className="absolute inset-4 border border-foreground/10" aria-hidden="true" />
      <span
        className="font-display select-none leading-none text-foreground/20"
        style={{ fontSize: 'clamp(2rem, 18cqw, 5.5rem)' }}
      >
        {initial}
      </span>
      <span className="absolute bottom-4 start-4 text-[8px] font-semibold uppercase tracking-[0.24em] text-foreground/35">
        NEXMALL
      </span>
      <span
        className="absolute -bottom-1/3 left-1/2 h-2/3 w-[140%] -translate-x-1/2 rounded-[100%] bg-white/20 blur-2xl"
        aria-hidden="true"
      />
    </div>
  )
}

export function SmartImage({
  src,
  srcSet,
  sizes,
  alt,
  className,
  imgClassName,
  loading = 'lazy',
  seed,
}: SmartImageProps) {
  const { t } = useI18n()
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    if (seed) {
      return (
        <div className={cn('h-full w-full', className)} role="img" aria-label={alt || t('common.noImage')}>
          <PlaceholderArt seed={seed} label={alt || t('common.noImage')} />
        </div>
      )
    }
    return (
      <div
        className={cn(
          'flex h-full w-full items-center justify-center bg-muted text-muted-foreground',
          className,
        )}
        role="img"
        aria-label={alt || t('common.noImage')}
      >
        <ImageOff className="h-7 w-7 opacity-50" aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('h-full w-full object-cover', className, imgClassName)}
    />
  )
}

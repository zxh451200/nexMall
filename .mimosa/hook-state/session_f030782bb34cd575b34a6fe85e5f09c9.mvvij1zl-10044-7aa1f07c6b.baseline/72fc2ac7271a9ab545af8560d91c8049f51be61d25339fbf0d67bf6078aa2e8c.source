import type { Cover, CoverField } from '@/types/mall'

import { API_BASE } from '@/config'

function isCover(value: unknown): value is Cover {
  return Boolean(value) && typeof value === 'object' && typeof (value as Cover).url === 'string' && Boolean((value as Cover).url)
}

export function parseCovers(value: CoverField | undefined | null): Cover[] {
  if (!value) return []

  let raw: unknown = value
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return []
    if (text.startsWith('[') || text.startsWith('{')) {
      try {
        raw = JSON.parse(text)
      } catch {
        return []
      }
    } else {
      return [{ url: text }]
    }
  }

  if (Array.isArray(raw)) return raw.filter(isCover)
  if (isCover(raw)) return [raw]
  return []
}

export function coverUrl(value: CoverField | undefined | null): string | undefined {
  return parseCovers(value)[0]?.url
}

const PUBLIC_FILE_PATH = /^(.*?)\/files\/public\/([A-Za-z0-9]{8,64})\//

/** 相对路径补齐 API_BASE：weapp 的 Image 只认绝对 URL，H5 相对路径同样可用。 */
export function absoluteUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:')) return url
  return url.startsWith('/') ? `${API_BASE}${url}` : url
}

/** 公开文件链接改写成指定宽度的图片变体；其它链接原样返回。 */
export function variantUrl(url: string | undefined, width: number): string | undefined {
  if (!url) return undefined
  const match = url.match(PUBLIC_FILE_PATH)
  if (!match) return url
  return `${match[1]}/mall/media/variant?token=${encodeURIComponent(match[2])}&w=${width}`
}

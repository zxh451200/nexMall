import type { Cover, CoverField } from '@/types/mall'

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

export function coverUrls(value: CoverField | undefined | null): string[] {
  return parseCovers(value).flatMap((cover) => (cover.url ? [cover.url] : []))
}

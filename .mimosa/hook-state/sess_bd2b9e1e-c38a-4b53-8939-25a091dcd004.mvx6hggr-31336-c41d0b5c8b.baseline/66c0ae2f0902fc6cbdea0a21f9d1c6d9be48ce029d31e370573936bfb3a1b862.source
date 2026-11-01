const PUBLIC_FILE_PATH = /^(.*?)\/files\/public\/([A-Za-z0-9]{8,64})\//

export const PRODUCT_IMAGE_WIDTHS = [320, 640, 960, 1280]
export const THUMB_IMAGE_WIDTHS = [160, 320]

/** 把框架公开文件链接改写成图片变体链接；非公开文件链接原样返回。 */
export function variantUrl(url: string | undefined, width: number): string | undefined {
  if (!url) return undefined
  const match = url.match(PUBLIC_FILE_PATH)
  if (!match) return url
  return `${match[1]}/mall/media/variant?token=${encodeURIComponent(match[2])}&w=${width}`
}

/** 生成 srcSet；链接不是公开文件时返回 undefined，让浏览器继续用原图。 */
export function variantSrcSet(url: string | undefined, widths: number[]): string | undefined {
  if (!url || !PUBLIC_FILE_PATH.test(url)) return undefined
  return widths.map((width) => `${variantUrl(url, width)} ${width}w`).join(', ')
}

/**
 * 小程序可用的 HTML 白名单清洗：无 DOM 环境（微信 JSCore 没有 DOMParser）。
 *
 * 策略：
 * 1. 先整段删除带内容的危险标签（script/style/iframe/...）；
 * 2. 再逐个标签过滤：只保留白名单标签，属性只保留 a[href] / img[src,alt] / title；
 * 3. 文本分段转义，避免把正文里的 < 当成标签；
 * 4. 链接只允许 https / mailto / tel / 站内绝对路径，图片只允许 https / 站内绝对路径。
 *
 * 输出交给 <RichText nodes={...} />。宁可少渲染格式，也不让脚本或危险 URL 进渲染层。
 */

const ALLOWED = new Set([
  'p', 'br', 'strong', 'em', 'u', 's', 'h2', 'h3', 'h4',
  'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'div', 'span',
])

const DROP_WITH_CONTENT = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'svg', 'math',
  'template', 'noscript', 'form', 'head', 'title',
])

const VOID_TAGS = new Set(['br', 'img'])

function escapeText(value: string): string {
  return value
    .replace(/&(?!(?:[a-zA-Z][a-zA-Z0-9]+|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function safeUrl(raw: string, image: boolean): string | null {
  const value = raw.replace(/[\u0000-\u001f\u007f]/g, '').trim()
  if (!value || value.length > 2048) return null
  if (image) {
    if (/^https:\/\//i.test(value) && !/\s/.test(value)) return value
    if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value
    return null
  }
  if (/^https?:\/\//i.test(value) && !/\s/.test(value)) return value
  if (/^mailto:[^\s]+$/i.test(value)) return value
  if (/^tel:[+\d().\-\s]+$/i.test(value)) return value
  if (value.startsWith('#') || (value.startsWith('/') && !value.startsWith('//'))) return value
  return null
}

function pickAttributes(tag: string, raw: string): string {
  let out = ''
  const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g
  let match: RegExpExecArray | null
  while ((match = attrRe.exec(raw))) {
    const name = match[1].toLowerCase()
    const value = match[3] ?? match[4] ?? match[5] ?? ''
    if (name === 'href' && tag === 'a') {
      const href = safeUrl(value, false)
      if (href) out += ` href="${escapeText(href)}" rel="noreferrer noopener"`
      continue
    }
    if (name === 'src' && tag === 'img') {
      const src = safeUrl(value, true)
      if (src) out += ` src="${escapeText(src)}"`
      continue
    }
    if ((name === 'alt' && tag === 'img') || name === 'title') {
      out += ` ${name}="${escapeText(value.slice(0, 500))}"`
    }
  }
  return out
}

function findTagEnd(input: string, start: number): number {
  let quote = ''
  for (let i = start; i < input.length; i += 1) {
    const char = input[i]
    if (quote) {
      if (char === quote) quote = ''
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (char === '>') return i
  }
  return -1
}

export function sanitizeHtml(input: string | null | undefined): string {
  if (!input || typeof input !== 'string') return ''

  let source = input.replace(/<!--[\s\S]*?-->/g, '')
  source = source.replace(
    /<(script|style|iframe|object|embed|svg|math|template|noscript|form|head|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,
    '',
  )

  let out = ''
  let index = 0
  while (index < source.length) {
    const lt = source.indexOf('<', index)
    if (lt < 0) {
      out += escapeText(source.slice(index))
      break
    }
    out += escapeText(source.slice(index, lt))
    const gt = findTagEnd(source, lt + 1)
    if (gt < 0) {
      out += escapeText(source.slice(lt))
      break
    }
    const raw = source.slice(lt + 1, gt).trim()
    index = gt + 1
    if (!raw || raw.startsWith('!') || raw.startsWith('?')) continue
    if (raw.startsWith('/')) {
      const tag = raw.slice(1).trim().toLowerCase()
      if (ALLOWED.has(tag) && !VOID_TAGS.has(tag)) out += `</${tag}>`
      continue
    }

    const match = /^([a-zA-Z][a-zA-Z0-9]*)([\s\S]*)$/.exec(raw)
    if (!match) continue
    const tag = match[1].toLowerCase()
    if (DROP_WITH_CONTENT.has(tag)) continue
    if (!ALLOWED.has(tag)) continue

    const selfClosing = /\/\s*$/.test(match[2])
    out += `<${tag}${pickAttributes(tag, match[2])}>`
    if (VOID_TAGS.has(tag) || selfClosing) {
      if (!VOID_TAGS.has(tag)) out += `</${tag}>`
    }
  }
  return out
}

/** 纯文本降级：用于富文本不可用的位置（分享摘要等）。 */
export function htmlToText(input: string | null | undefined): string {
  return sanitizeHtml(input)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

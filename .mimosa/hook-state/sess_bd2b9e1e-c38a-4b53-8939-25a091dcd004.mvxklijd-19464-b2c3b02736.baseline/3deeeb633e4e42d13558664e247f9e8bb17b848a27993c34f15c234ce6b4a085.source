/**
 * 轻量 HTML 清洗器（不依赖 DOMPurify，也不新增任何依赖）。
 *
 * 做法：DOMParser 解析 → 递归重建 → 只保留白名单标签/属性 → 序列化。
 * 仅允许：p,br,strong,em,u,s,h2,h3,ul,ol,li,a,blockquote,img
 * 仅允许属性：a[href,title]、img[src,alt,title]、其余标签[title]
 * 强制：a[rel="noreferrer noopener"]，https 外链补 target="_blank"；
 *      img[src] 只接受 https:// 或站内单斜杠 / 开头（拒绝 //协议相对地址）。
 *
 * 边界：空值/非字符串返回空串；无 DOM 环境退回转义纯文本；解析异常返回空串。
 * 未引入测试框架，文件末尾提供 3 个断言函数，开发环境启动时自动跑一遍（失败仅 console.error）。
 */

const ALLOWED_TAGS: ReadonlySet<string> = new Set([
  'p',
  'br',
  'strong',
  'em',
  'u',
  's',
  'h2',
  'h3',
  'ul',
  'ol',
  'li',
  'a',
  'blockquote',
  'img',
])

const VOID_TAGS: ReadonlySet<string> = new Set(['br', 'img'])

/** 连同内容一起丢弃：脚本、样式、嵌入对象、表单控件、文档头等。 */
const DROP_WITH_CONTENT: ReadonlySet<string> = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'template',
  'noscript',
  'form',
  'input',
  'button',
  'select',
  'option',
  'textarea',
  'link',
  'meta',
  'base',
  'head',
  'title',
])

const COMMON_ATTRS: readonly string[] = ['title']
const ANCHOR_ATTRS: readonly string[] = ['href', 'title']
const IMAGE_ATTRS: readonly string[] = ['src', 'alt', 'title']

const MAX_URL_LENGTH = 2048
const MAX_TEXT_ATTR_LENGTH = 500

function hasDom(): boolean {
  return typeof DOMParser !== 'undefined' && typeof document !== 'undefined'
}

function escapeHtml(value: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }
  return value.replace(/[&<>"']/g, (char) => map[char] ?? char)
}

/** 去掉控制字符并 trim；用于 URL 前缀判断，避免 `java\nscript:` 之类的绕过。 */
function normalizeUrl(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, '').trim()
}

function safeHref(raw: string | null): string | null {
  if (!raw) return null
  const value = normalizeUrl(raw)
  if (!value || value.length > MAX_URL_LENGTH) return null

  if (value.startsWith('#')) return value
  if (value.startsWith('?') && !value.startsWith('//')) return value
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value

  if (/^https?:\/\//i.test(value) && !/\s/.test(value)) return value
  if (/^mailto:[^\s]+$/i.test(value)) return value
  if (/^tel:[+\d().\-\s]+$/i.test(value)) return value
  return null
}

function safeImageSrc(raw: string | null): string | null {
  if (!raw) return null
  const value = normalizeUrl(raw)
  if (!value || value.length > MAX_URL_LENGTH) return null

  if (/^https:\/\//i.test(value) && !/\s/.test(value)) return value
  // 只允许站内绝对路径，拒绝 //evil.example 与 /\evil.example 这类协议相对地址。
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value
  return null
}

function cleanAttributes(source: Element, target: Element): void {
  const tag = target.tagName.toLowerCase()
  const allowed =
    tag === 'a' ? ANCHOR_ATTRS : tag === 'img' ? IMAGE_ATTRS : COMMON_ATTRS

  for (const attr of Array.from(source.attributes)) {
    const name = attr.name.toLowerCase()
    if (!allowed.includes(name)) continue

    if (name === 'href') {
      const href = safeHref(attr.value)
      if (href) target.setAttribute('href', href)
      continue
    }
    if (name === 'src') {
      const src = safeImageSrc(attr.value)
      if (src) target.setAttribute('src', src)
      continue
    }
    if (name === 'alt' || name === 'title') {
      target.setAttribute(name, attr.value.slice(0, MAX_TEXT_ATTR_LENGTH))
    }
  }
}

function unwrap(source: Element): DocumentFragment {
  const fragment = document.createDocumentFragment()
  for (const child of Array.from(source.childNodes)) {
    const cleaned = cleanNode(child)
    if (cleaned) fragment.appendChild(cleaned)
  }
  return fragment
}

function cleanNode(node: Node): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return document.createTextNode(node.nodeValue ?? '')
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    // 注释、CDATA、处理指令一律丢弃。
    return null
  }

  const source = node as Element
  const tag = source.tagName.toLowerCase()

  if (!ALLOWED_TAGS.has(tag)) {
    if (DROP_WITH_CONTENT.has(tag)) return null
    // div/span 等未知容器只保留净化后的内容，避免正文整段丢失。
    return unwrap(source)
  }

  const target = document.createElement(tag)
  if (tag === 'img') {
    // loading 必须先于 src：setAttribute('src') 在游离元素上也会立即发图请求，
    // lazy 先声明才能把未连接元素的图片挂起（也避免自检 fixture 触发真实网络请求）。
    target.setAttribute('loading', 'lazy')
    target.setAttribute('decoding', 'async')
  }
  cleanAttributes(source, target)

  if (!VOID_TAGS.has(tag)) {
    for (const child of Array.from(source.childNodes)) {
      const cleaned = cleanNode(child)
      if (cleaned) target.appendChild(cleaned)
    }
  }

  if (tag === 'a') {
    const href = target.getAttribute('href')
    if (!href) return unwrap(source)
    target.setAttribute('rel', 'noreferrer noopener')
    if (/^https?:\/\//i.test(href)) target.setAttribute('target', '_blank')
  }

  if (tag === 'img') {
    if (!target.getAttribute('src')) return null
    if (!target.hasAttribute('alt')) target.setAttribute('alt', '')
  }

  return target
}

/** 清洗不可信 HTML；返回值可直接交给 dangerouslySetInnerHTML。 */
export function sanitizeHtml(input: string | null | undefined): string {
  if (!input || typeof input !== 'string') return ''
  if (!hasDom()) return escapeHtml(input)

  try {
    const parsed = new DOMParser().parseFromString(input, 'text/html')
    const body = parsed.body
    if (!body) return ''

    const container = document.createElement('div')
    for (const child of Array.from(body.childNodes)) {
      const cleaned = cleanNode(child)
      if (cleaned) container.appendChild(cleaned)
    }
    return container.innerHTML
  } catch {
    // 解析失败时宁可空白，也不回退到未清洗原文。
    return ''
  }
}

/* ---------- 无测试框架的 3 个单测式断言（开发环境自检） ---------- */

export function assertScriptTagsRemoved(): boolean {
  if (!hasDom()) return true
  const html = sanitizeHtml(
    '<p>Hello</p><script>alert(1)</script><img src="https://x.test/a.png" onerror="alert(1)">',
  )
  return (
    html.includes('Hello') &&
    !html.toLowerCase().includes('<script') &&
    !html.toLowerCase().includes('onerror')
  )
}

export function assertUnsafeUrlsRemoved(): boolean {
  if (!hasDom()) return true
  const html = sanitizeHtml(
    '<a href="javascript:alert(1)">bad</a>' +
      '<a href="data:text/html,x">data</a>' +
      '<img src="http://x.test/a.png">' +
      '<img src="//x.test/a.png">',
  )
  const lower = html.toLowerCase()
  return (
    !lower.includes('javascript:') &&
    !lower.includes('data:text/html') &&
    !lower.includes('http://') &&
    !lower.includes('src=')
  )
}

export function assertExternalLinksHardened(): boolean {
  if (!hasDom()) return true
  const html = sanitizeHtml(
    '<a href="https://example.test/path">x</a><img src="/img/a.png" alt="a">',
  )
  return (
    html.includes('rel="noreferrer noopener"') &&
    html.includes('target="_blank"') &&
    html.includes('src="/img/a.png"') &&
    html.includes('loading="lazy"')
  )
}

export function runSanitizerSelfCheck(): string[] {
  if (!hasDom()) return []
  const failures: string[] = []
  if (!assertScriptTagsRemoved()) failures.push('script/onerror not removed')
  if (!assertUnsafeUrlsRemoved()) failures.push('unsafe URL not removed')
  if (!assertExternalLinksHardened()) failures.push('external link not hardened')
  return failures
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  const failures = runSanitizerSelfCheck()
  if (failures.length > 0) {
    console.error('[sanitize] self-check failed:', failures)
  }
}

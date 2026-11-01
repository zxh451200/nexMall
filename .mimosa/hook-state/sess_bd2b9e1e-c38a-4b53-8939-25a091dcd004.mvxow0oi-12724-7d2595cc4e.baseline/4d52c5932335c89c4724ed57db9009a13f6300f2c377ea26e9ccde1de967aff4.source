import { useEffect } from 'react'

export interface ProductSeoInput {
  productId: string
  title: string
  description?: string
  imageUrls: string[]
  priceMinor: number
  currency: string
  currencyExpert: number
  available: boolean
  shopName?: string
  skuCode?: string
}

function absoluteUrl(value: string): string {
  try {
    return new URL(value, window.location.origin).toString()
  } catch {
    return value
  }
}

function major(priceMinor: number, expert: number): string {
  return (priceMinor / 10 ** expert).toFixed(Math.max(0, Math.min(4, expert)))
}

/**
 * 商品页 SEO：description / Open Graph / canonical / Product 结构化数据。
 * 返回清理函数，路由切换时恢复原有 head，避免商品信息串到别的页面。
 */
export function applyProductSeo(input: ProductSeoInput): () => void {
  if (typeof document === 'undefined') return () => undefined

  const created: Element[] = []
  const previous = new Map<Element, string | null>()

  const setMeta = (attribute: 'name' | 'property', key: string, content: string) => {
    let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
    if (!element) {
      element = document.createElement('meta')
      element.setAttribute(attribute, key)
      document.head.appendChild(element)
      created.push(element)
    } else if (!previous.has(element)) {
      previous.set(element, element.getAttribute('content'))
    }
    element.setAttribute('content', content)
  }

  const description = (input.description || input.title).trim().slice(0, 300)
  const url = `${window.location.origin}/p/${encodeURIComponent(input.productId)}`
  const images = input.imageUrls.map(absoluteUrl)
  const price = major(input.priceMinor, input.currencyExpert)

  setMeta('name', 'description', description)
  setMeta('property', 'og:type', 'product')
  setMeta('property', 'og:title', input.title)
  setMeta('property', 'og:description', description)
  setMeta('property', 'og:url', url)
  setMeta('name', 'twitter:card', images[0] ? 'summary_large_image' : 'summary')
  if (images[0]) {
    setMeta('property', 'og:image', images[0])
    setMeta('name', 'twitter:image', images[0])
  }

  let canonical = document.head.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
    created.push(canonical)
  } else if (!previous.has(canonical)) {
    previous.set(canonical, canonical.getAttribute('href'))
  }
  canonical.setAttribute('href', url)

  const script = document.createElement('script')
  script.type = 'application/ld+json'
  script.id = 'mall-product-jsonld'
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: input.title,
    description,
    image: images,
    sku: input.skuCode || input.productId,
    ...(input.shopName ? { brand: { '@type': 'Brand', name: input.shopName } } : {}),
    offers: {
      '@type': 'Offer',
      url,
      price,
      priceCurrency: input.currency.toUpperCase(),
      availability: input.available
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  })
  document.head.appendChild(script)

  return () => {
    script.remove()
    previous.forEach((content, element) => {
      if (content === null) element.remove()
      else element.setAttribute(element.tagName === 'LINK' ? 'href' : 'content', content)
    })
    created.forEach((element) => {
      if (!previous.has(element)) element.remove()
    })
  }
}

/** 站点级 WebSite 结构化数据；App 挂载一次即可。 */
export function useSiteStructuredData(): void {
  useEffect(() => {
    if (document.getElementById('mall-site-jsonld')) return
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = 'mall-site-jsonld'
    script.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'NexMall',
      url: window.location.origin,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${window.location.origin}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    })
    document.head.appendChild(script)
    return () => script.remove()
  }, [])
}

import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { fetchBanners } from '@/api/content'
import { SmartImage } from '@/components/smart-image'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/cn'
import { variantSrcSet } from '@/lib/image-variant'
import type { Banner, Market } from '@/types/mall'

/** 只接受 https 外链与站内单斜杠路径，避免 javascript:/协议相对地址。 */
function bannerHref(link: string | undefined): string | null {
  const value = (link ?? '').trim()
  if (!value) return null
  if (/^https?:\/\//i.test(value) && !/\s/.test(value)) return value
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return value
  return null
}

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href)
}

function BannerCard({ item }: { item: Banner }) {
  const { t } = useI18n()
  const href = bannerHref(item.link)
  const external = href ? isExternalHref(href) : false
  const hasImage = Boolean(item.image)

  const body = (
    <>
      {hasImage ? (
        <div className="absolute inset-0" aria-hidden="true">
          <SmartImage
            src={item.image}
            srcSet={variantSrcSet(item.image, [640, 960, 1280])}
            sizes="(min-width: 1280px) 1200px, 100vw"
            alt=""
            imgClassName="transition duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/35 to-transparent" />
        </div>
      ) : (
        <>
          <div
            className="absolute inset-0 bg-gradient-to-br from-primary/25 via-primary/10 to-muted"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -end-8 -top-10 h-32 w-32 rounded-full bg-primary/15 blur-2xl"
            aria-hidden="true"
          />
        </>
      )}

      <div
        className={cn(
          'relative flex h-full min-h-[148px] flex-col justify-end gap-1.5 p-4 md:min-h-[172px] md:p-5',
          hasImage ? 'text-background' : 'text-foreground',
        )}
      >
        {item.title ? (
          <p className="line-clamp-2 text-balance text-base font-semibold leading-snug md:text-lg">
            {item.title}
          </p>
        ) : null}
        {href ? (
          <span
            className={cn(
              'mt-1 inline-flex items-center gap-1 text-xs font-medium',
              hasImage ? 'text-background/80' : 'text-primary',
            )}
          >
            {t('banner.viewLabel')}
            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" aria-hidden="true" />
          </span>
        ) : null}
        {external ? <span className="sr-only">{t('banner.externalHint')}</span> : null}
      </div>
    </>
  )

  const classes = cn(
    'group relative block overflow-hidden rounded-2xl border border-border bg-card transition duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 md:rounded-3xl',
    'w-[85%] max-w-[360px] shrink-0 snap-start sm:w-[62%] md:w-auto md:max-w-none',
    href ? 'hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card' : null,
  )

  if (!href) {
    return <div className={classes}>{body}</div>
  }

  if (external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={classes}>
        {body}
      </a>
    )
  }

  return (
    <Link to={href} className={classes}>
      {body}
    </Link>
  )
}

/**
 * 首页 Banner：手机横向滚动，md 以上按条数切网格。
 * 接口未就绪（404/5xx）或列表为空时整块隐藏，不给首页添错误态。
 */
export function BannerStrip({ market }: { market: Market }) {
  const { t } = useI18n()
  const bannersQuery = useQuery({
    queryKey: ['banners', market],
    queryFn: () => fetchBanners(market),
    staleTime: 60_000,
    retry: 0,
  })

  const items = bannersQuery.data ?? []

  if (bannersQuery.isLoading) {
    return (
      <section className="mt-8 md:mt-10" aria-busy="true" aria-label={t('banner.regionAria')}>
        <div className="flex gap-3 overflow-hidden md:hidden">
          {[0, 1].map((index) => (
            <div
              key={index}
              className="h-[148px] w-[85%] max-w-[360px] shrink-0 animate-pulse rounded-2xl bg-muted"
            />
          ))}
        </div>
        <div className="hidden gap-4 md:grid md:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-[172px] animate-pulse rounded-3xl bg-muted" />
          ))}
        </div>
      </section>
    )
  }

  if (bannersQuery.isError || items.length === 0) return null

  const columns =
    items.length === 1
      ? 'md:grid-cols-1'
      : items.length === 2
        ? 'md:grid-cols-2'
        : 'md:grid-cols-3'

  return (
    <section className="mt-8 md:mt-10" aria-label={t('banner.regionAria')}>
      <h2 className="sr-only">{t('banner.regionAria')}</h2>
      <div
        className={cn(
          '-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:gap-4 md:overflow-visible md:px-0 md:pb-0',
          columns,
        )}
      >
        {items.map((item) => (
          <BannerCard key={item.id || item.title} item={item} />
        ))}
      </div>
    </section>
  )
}

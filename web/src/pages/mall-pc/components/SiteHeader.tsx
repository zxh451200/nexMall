/**
 * 头部区：自造品牌 logo（SVG 绘制）+ 大搜索框（热搜词轮播、闪烁光标、输入联想下拉）。
 * 搜索/联想点击都会触发 store.setSearch，商品楼层切换为过滤结果。
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { HOT_WORDS, PRODUCTS } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'

export function BrandLogo() {
  return (
    <div className="flex shrink-0 items-center gap-2.5" aria-label="StarPick">
      <svg viewBox="0 0 44 44" className="size-10 md:size-11" aria-hidden="true">
        <defs>
          <linearGradient id="mpc-logo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--mpc-red)" />
            <stop offset="100%" stopColor="var(--mpc-red-dark)" />
          </linearGradient>
        </defs>
        <rect width="44" height="44" rx="11" fill="url(#mpc-logo-g)" />
        <path
          d="M22 8l3.4 8.2 8.8.7-6.7 5.8 2 8.6L22 26.6l-7.5 4.7 2-8.6-6.7-5.8 8.8-.7z"
          fill="#fff"
        />
        <circle cx="34" cy="11" r="3" fill="var(--mpc-gold)" />
      </svg>
      <div className="leading-tight">
        <div className="text-xl font-bold tracking-wide text-[var(--mpc-red)] md:text-2xl">星选优选</div>
        <div className="hidden text-[10px] uppercase tracking-[0.3em] text-muted-foreground md:block">starpick mall</div>
      </div>
    </div>
  )
}

export function SiteHeader() {
  const { t } = useTranslation()
  const store = useStore()
  const [input, setInput] = useState('')
  const [focused, setFocused] = useState(false)
  const [hotIdx, setHotIdx] = useState(0)
  const boxRef = useRef<HTMLDivElement | null>(null)

  // 热搜词轮播：每 3 秒换一个
  useEffect(() => {
    const timer = setInterval(() => setHotIdx((i) => (i + 1) % HOT_WORDS.length), 3000)
    return () => clearInterval(timer)
  }, [])

  const suggestions = useMemo(() => {
    const kw = input.trim().toLowerCase()
    if (!kw) return []
    return PRODUCTS.filter((p) => t(p.nameKey).toLowerCase().includes(kw)).slice(0, 8)
  }, [input, t])

  const runSearch = (kw: string) => {
    store.setSearch(kw)
    setFocused(false)
  }

  const hotWord = HOT_WORDS[hotIdx]
  const showOverlay = !focused && !input && !!hotWord

  return (
    <div className="bg-background">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-3 py-4 md:flex-nowrap md:px-4 md:py-5">
        <BrandLogo />

        {/* 大搜索框 */}
        <div ref={boxRef} className="relative order-3 w-full md:order-none md:w-auto md:flex-1 md:max-w-xl">
          <div className="flex h-11 overflow-hidden rounded-sm border-2 border-[var(--mpc-red)] bg-background">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => window.setTimeout(() => setFocused(false), 150)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') runSearch(input)
              }}
              aria-label={t('mallPc.search.placeholder')}
              className="w-full bg-transparent px-3 text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => runSearch(input)}
              className="flex w-16 items-center justify-center gap-1 bg-[var(--mpc-red)] text-sm font-medium text-white transition hover:bg-[var(--mpc-red-dark)] md:w-24"
            >
              <Search className="size-4" aria-hidden="true" />
              <span className="hidden md:inline">{t('mallPc.search.btn')}</span>
            </button>
          </div>

          {/* 热搜词轮播 + 闪烁光标：仅输入框为空且未聚焦时显示 */}
          {showOverlay && (
            <button
              type="button"
              onClick={() => setFocused(true)}
              className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-sm text-muted-foreground"
            >
              <span className="me-1.5 rounded-sm bg-[var(--mpc-red-soft)] px-1 text-[10px] font-semibold leading-4 text-[var(--mpc-red)]">
                {t('mallPc.search.hot')}
              </span>
              <span key={hotWord.key} className="mpc-hotword">
                <span>{t(hotWord.labelKey)}</span>
              </span>
              <span className="mpc-caret" aria-hidden="true" />
            </button>
          )}

          {/* 搜索联想下拉 */}
          {focused && input.trim() && (
            <div className="absolute inset-x-0 top-full z-40 mt-1 overflow-hidden rounded-md border bg-background shadow-xl">
              {suggestions.length === 0 ? (
                <div className="px-3 py-3 text-sm text-muted-foreground">{t('mallPc.search.noSuggest')}</div>
              ) : (
                <ul>
                  {suggestions.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-start hover:bg-muted"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setInput(t(p.nameKey))
                          runSearch(t(p.nameKey))
                        }}
                      >
                        <ArtImage product={p} className="h-9 w-9 shrink-0 rounded" />
                        <span className="min-w-0 flex-1 truncate text-sm">{t(p.nameKey)}</span>
                        <span className="text-sm font-semibold text-[var(--mpc-red)]">¥{p.price}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* 热搜词快捷入口 */}
          <div className="mt-1.5 hidden flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground md:flex">
            {HOT_WORDS.map((w) => (
              <button key={w.key} type="button" className="hover:text-[var(--mpc-red)] hover:underline" onClick={() => { setInput(t(w.labelKey)); runSearch(t(w.labelKey)) }}>
                {t(w.labelKey)}
              </button>
            ))}
          </div>
        </div>

        {/* 右侧按钮组 */}
        <div className="ms-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => store.setCartOpen(true)}
            className="relative flex h-10 items-center gap-1.5 rounded-sm border border-border px-3 text-sm transition hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="9" cy="20" r="1.6" />
              <circle cx="17" cy="20" r="1.6" />
              <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 8H6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="hidden md:inline">{t('mallPc.top.cart')}</span>
            {store.cartCount > 0 && (
              <span className="absolute -top-1.5 -end-1.5 flex min-w-[18px] items-center justify-center rounded-full bg-[var(--mpc-red)] px-1 text-[10px] font-bold leading-4 text-white">
                {store.cartCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => store.setFavOpen(true)}
            className="hidden h-10 items-center gap-1.5 rounded-sm border border-border px-3 text-sm transition hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)] md:flex"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 20.5s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.6a5.2 5.2 0 0 1 9.3 4.9c-1.8 4.3-9.3 9-9.3 9Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {t('mallPc.top.favorites')}
          </button>
        </div>
      </div>
    </div>
  )
}

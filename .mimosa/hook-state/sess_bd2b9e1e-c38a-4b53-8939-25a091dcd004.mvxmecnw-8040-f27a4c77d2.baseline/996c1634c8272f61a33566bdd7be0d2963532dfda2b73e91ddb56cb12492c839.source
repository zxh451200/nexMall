import { useMemo, useState } from 'react'
import { ChevronLeft, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ProductCard } from './card'
import { HOT_WORDS, PRODUCTS, pick } from './data'
import { useMall, useZh } from './store'

export function SearchView() {
  const { t } = useTranslation()
  const zh = useZh()
  const back = useMall((s) => s.back)
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')

  const suggestions = useMemo(() => {
    const kw = input.trim().toLowerCase()
    if (!kw) return []
    return PRODUCTS.filter(
      (p) =>
        p.name.zh.toLowerCase().includes(kw) ||
        p.name.en.toLowerCase().includes(kw) ||
        p.desc.zh.includes(kw),
    ).slice(0, 6)
  }, [input])

  const results = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    if (!kw) return []
    return PRODUCTS.filter(
      (p) =>
        p.name.zh.toLowerCase().includes(kw) ||
        p.name.en.toLowerCase().includes(kw) ||
        p.desc.zh.includes(kw) ||
        p.desc.en.toLowerCase().includes(kw),
    )
  }, [keyword])

  const submit = (word?: string) => {
    const w = (word ?? input).trim()
    if (!w) return
    setInput(w)
    setKeyword(w)
  }

  return (
    <>
      {/* 搜索头 */}
      <div className="shrink-0 border-b bg-background">
        <div className="flex items-center gap-2 p-3">
          <button
            type="button"
            onClick={back}
            aria-label={t('mallMp.common.back')}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full transition-transform active:scale-90"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="relative flex h-10 flex-1 items-center gap-2 rounded-full bg-muted px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder={t('mallMp.search.placeholder')}
              className="h-full flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {input && (
              <button
                type="button"
                aria-label={t('mallMp.search.clearInput')}
                onClick={() => {
                  setInput('')
                  setKeyword('')
                }}
                className="grid h-5 w-5 place-items-center rounded-full bg-muted-foreground/30 text-background"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => submit()}
            className="grid h-10 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-sm font-medium text-white transition-transform active:scale-95"
          >
            {t('mallMp.search.btn')}
          </button>
        </div>
      </div>

      <div className="mpm-no-scrollbar flex-1 overflow-y-auto overscroll-contain p-3">
        {/* 输入联想 */}
        {input.trim() && !keyword && (
          <div className="mb-4 overflow-hidden rounded-xl bg-card shadow-sm">
            {suggestions.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">{t('mallMp.search.noSuggest')}</p>
            ) : (
              suggestions.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => submit(pick(p.name, zh))}
                  className="flex min-h-[44px] w-full items-center gap-2 px-3 py-2 text-start text-sm text-foreground transition-colors hover:bg-accent"
                >
                  <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{pick(p.name, zh)}</span>
                </button>
              ))
            )}
          </div>
        )}

        {/* 未搜索：热搜词 */}
        {!keyword && !input.trim() && (
          <div>
            <p className="mb-2 text-sm font-semibold">{t('mallMp.search.hotTitle')}</p>
            <div className="flex flex-wrap gap-2">
              {HOT_WORDS.map((w, i) => (
                <button
                  key={w.zh}
                  type="button"
                  onClick={() => submit(pick(w, zh))}
                  className={`mpm-press-sm rounded-full px-3 py-2 text-xs transition-colors ${
                    i < 3
                      ? 'bg-[var(--mpm-red)]/10 text-[var(--mpm-red)]'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  {i < 3 && <span className="me-1 font-bold">{i + 1}</span>}
                  {pick(w, zh)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 搜索结果 */}
        {keyword && (
          <div>
            <p className="mb-2 text-xs text-muted-foreground">
              {t('mallMp.search.resultCount', { n: results.length, kw: keyword })}
              <button type="button" onClick={() => { setKeyword(''); setInput('') }} className="ms-2 text-[var(--mpm-red)]">
                {t('mallMp.search.backToHot')}
              </button>
            </p>
            {results.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-16 text-center">
                <svg viewBox="0 0 120 120" className="h-28 w-28 text-muted-foreground/40" aria-hidden>
                  <circle cx="52" cy="52" r="30" fill="none" stroke="currentColor" strokeWidth="6" />
                  <line x1="74" y1="74" x2="98" y2="98" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
                  <circle cx="52" cy="52" r="12" fill="currentColor" fillOpacity="0.4" />
                </svg>
                <p className="text-sm text-muted-foreground">{t('mallMp.search.empty')}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {results.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}

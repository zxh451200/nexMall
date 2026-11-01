import { useEffect, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CATEGORIES, PRODUCTS, fmt, pick } from './data'
import { useMall, useZh } from './store'

const ITEM_H = 56

export function CategoryPage() {
  const { t } = useTranslation()
  const zh = useZh()
  const focus = useMall((s) => s.categoryFocus)
  const clearFocus = useMall((s) => s.clearCategoryFocus)
  const openDetail = useMall((s) => s.openDetail)
  const addToCart = useMall((s) => s.addToCart)

  const [active, setActive] = useState(0)
  const rightRef = useRef<HTMLDivElement>(null)
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([])
  const syncing = useRef(false)

  // 金刚区跳转指定分类
  useEffect(() => {
    if (!focus) return
    const idx = CATEGORIES.findIndex((c) => c.id === focus)
    if (idx >= 0) {
      setActive(idx)
      const el = sectionRefs.current[idx]
      const root = rightRef.current
      if (el && root) root.scrollTo({ top: el.offsetTop, behavior: 'smooth' })
    }
    clearFocus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus])

  // 滚动右列表 → 左侧高亮联动
  const onRightScroll = () => {
    if (syncing.current) return
    const root = rightRef.current
    if (!root) return
    const scrollTop = root.scrollTop
    let current = 0
    sectionRefs.current.forEach((el, i) => {
      if (el && el.offsetTop - 8 <= scrollTop) current = i
    })
    setActive((a) => (a === current ? a : current))
  }

  const clickCat = (i: number) => {
    setActive(i)
    const el = sectionRefs.current[i]
    const root = rightRef.current
    if (el && root) {
      syncing.current = true
      root.scrollTo({ top: el.offsetTop, behavior: 'smooth' })
      window.setTimeout(() => {
        syncing.current = false
      }, 500)
    }
  }

  return (
    <div className="flex flex-1 overflow-hidden">
      {/* 左侧竖导航 */}
      <div className="mpm-no-scrollbar w-24 shrink-0 overflow-y-auto bg-muted/60">
        <div className="relative">
          {/* 滑动高亮指示块 */}
          <div
            className="absolute start-0 w-full transition-transform duration-300 ease-out"
            style={{ transform: `translateY(${active * ITEM_H}px)` }}
          >
            <div className="flex h-14 items-center bg-background">
              <span className="h-6 w-1 rounded-e bg-[var(--mpm-red)]" />
            </div>
          </div>
          {CATEGORIES.map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => clickCat(i)}
              style={{ height: ITEM_H }}
              className={`relative flex w-full items-center px-3 text-start text-xs leading-tight transition-colors ${
                active === i ? 'font-bold text-[var(--mpm-red)]' : 'text-muted-foreground'
              }`}
            >
              {pick(c.name, zh)}
            </button>
          ))}
        </div>
      </div>

      {/* 右侧联动列表 */}
      <div
        ref={rightRef}
        onScroll={onRightScroll}
        className="mpm-no-scrollbar flex-1 overflow-y-auto overscroll-contain bg-background"
      >
        {CATEGORIES.map((c, ci) => {
          const list = PRODUCTS.filter((p) => p.cat === c.id)
          return (
            <div
              key={c.id}
              ref={(el) => {
                sectionRefs.current[ci] = el
              }}
              className="p-3"
            >
              <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                <span className="h-4 w-1 rounded bg-[var(--mpm-red)]" />
                {pick(c.name, zh)}
              </p>
              <div className="space-y-2">
                {list.map((p) => (
                  <div
                    key={p.id}
                    className="flex gap-2 rounded-xl bg-card p-2 shadow-sm transition-all duration-300"
                  >
                    <button
                      type="button"
                      onClick={() => openDetail(p.id)}
                      className={`mpm-press-sm h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br ${p.gradient}`}
                      aria-label={pick(p.name, zh)}
                    />
                    <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                      <p className="line-clamp-2 text-xs leading-4">{pick(p.name, zh)}</p>
                      <div className="flex items-end justify-between">
                        <div className="flex items-baseline gap-1">
                          <span className="text-sm font-bold text-[var(--mpm-red)]">¥{fmt(p.price)}</span>
                          <span className="text-[10px] text-muted-foreground line-through">¥{fmt(p.origin)}</span>
                        </div>
                        <button
                          type="button"
                          aria-label={t('mallMp.detail.addCart')}
                          onClick={() => {
                            addToCart(p.id, p.skus[0].id, 1)
                            toast.success(t('mallMp.detail.addedToast'))
                          }}
                          className="mpm-press grid h-8 w-8 place-items-center rounded-full bg-gradient-to-r from-[var(--mpm-red)] to-[var(--mpm-orange)] text-white shadow"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })}
        <p className="pb-4 pt-2 text-center text-[10px] text-muted-foreground">{t('mallMp.list.end')}</p>
      </div>
    </div>
  )
}

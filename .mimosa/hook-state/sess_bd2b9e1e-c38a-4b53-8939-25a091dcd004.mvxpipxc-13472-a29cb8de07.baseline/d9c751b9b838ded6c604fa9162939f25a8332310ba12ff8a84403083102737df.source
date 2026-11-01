/**
 * 收藏列表抽屉：收藏状态实时联动，可加购或取消收藏。
 */
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { PRODUCT_MAP } from '../data'
import { useStore } from '../store'
import { ArtImage } from './ArtImage'

export function FavoritesDrawer() {
  const { t } = useTranslation()
  const store = useStore()

  useEffect(() => {
    if (!store.favOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.setFavOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [store.favOpen, store])

  if (!store.favOpen) return null

  return (
    <div className="mpc-overlay fixed inset-0 z-[60] bg-black/45" onClick={() => store.setFavOpen(false)} role="dialog" aria-modal="true" aria-label={t('mallPc.fav.title')}>
      <aside className="mpc-drawer absolute end-0 top-0 flex h-full w-full max-w-[380px] flex-col bg-background shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b px-4 py-3.5">
          <h3 className="text-base font-semibold">
            {t('mallPc.fav.title')}
            <span className="ms-1.5 text-xs font-normal text-muted-foreground">{t('mallPc.fav.count', { count: store.favorites.length })}</span>
          </h3>
          <button type="button" onClick={() => store.setFavOpen(false)} className="flex size-9 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label={t('mallPc.cart.close')}>
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {store.favorites.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <svg viewBox="0 0 24 24" className="size-14 opacity-30" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
              <path d="M12 20.5s-7.5-4.7-9.3-9A5.2 5.2 0 0 1 12 6.6a5.2 5.2 0 0 1 9.3 4.9c-1.8 4.3-9.3 9-9.3 9Z" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <p className="text-sm">{t('mallPc.fav.empty')}</p>
            <button type="button" onClick={() => store.setFavOpen(false)} className="min-h-9 rounded-full bg-[var(--mpc-red)] px-5 text-sm text-white hover:bg-[var(--mpc-red-dark)]">
              {t('mallPc.cart.goBrowse')}
            </button>
          </div>
        ) : (
          <ul className="flex-1 divide-y overflow-y-auto">
            {store.favorites.map((id) => {
              const p = PRODUCT_MAP[id]
              if (!p) return null
              return (
                <li key={id} className="flex gap-3 p-3.5">
                  <ArtImage product={p} className="h-20 w-20 shrink-0 cursor-pointer rounded-md" />
                  <button type="button" className="min-w-0 flex-1 text-start" onClick={() => store.openDetail(p)}>
                    <p className="line-clamp-2 text-sm leading-snug">{t(p.nameKey)}</p>
                    <p className="mt-1.5 text-sm font-bold text-[var(--mpc-red)]">¥{p.price}</p>
                  </button>
                  <div className="flex shrink-0 flex-col justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        store.addToCart(id, 'mallPc.spec.optA', 1)
                        store.showToast('mallPc.cart.addSuccess')
                      }}
                      className="min-h-8 rounded-full border border-[var(--mpc-red)] px-3 text-xs text-[var(--mpc-red)] transition hover:bg-[var(--mpc-red)] hover:text-white"
                    >
                      {t('mallPc.fav.toCart')}
                    </button>
                    <button type="button" onClick={() => store.toggleFavorite(id)} className="min-h-8 rounded-full border border-border px-3 text-xs text-muted-foreground transition hover:border-[var(--mpc-red)] hover:text-[var(--mpc-red)]">
                      {t('mallPc.fav.remove')}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </aside>
    </div>
  )
}

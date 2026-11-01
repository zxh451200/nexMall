import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ProductCard } from './card'
import { productById } from './data'
import { ViewHeader } from './orders'
import { useMall } from './store'

export function FavoritesView() {
  const { t } = useTranslation()
  const favorites = useMall((s) => s.favorites)
  const toggleFavorite = useMall((s) => s.toggleFavorite)

  return (
    <>
      <ViewHeader title={t('mallMp.mine.menu.favorites')} />
      <div className="mpm-no-scrollbar flex-1 overflow-y-auto overscroll-contain p-3">
        {favorites.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16">
            <Heart className="h-12 w-12 text-muted-foreground/40" />
            <p className="text-xs text-muted-foreground">{t('mallMp.fav.empty')}</p>
          </div>
        ) : (
          <>
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  favorites.forEach((id) => toggleFavorite(id))
                  toast.success(t('mallMp.fav.clearedToast'))
                }}
                className="min-h-[44px] rounded-full px-3 text-xs text-muted-foreground"
              >
                {t('mallMp.fav.clearAll')}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {favorites.map((id) => {
                const p = productById(id)
                if (!p) return null
                return <ProductCard key={id} product={p} />
              })}
            </div>
          </>
        )}
      </div>
    </>
  )
}

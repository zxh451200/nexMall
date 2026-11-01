import { useQuery } from '@tanstack/react-query'
import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'

import { fetchFavorites } from '@/api/member'
import { ProductCard } from '@/components/product-card'
import { useI18n } from '@/i18n'
import { queryKeys } from '@/lib/queries'
import { useMemberToken } from '@/lib/session'

/** 账户页「我的收藏」：商品卡片网格；未登录/空态引导去逛。 */
export function FavoritesCard() {
  const { t } = useI18n()
  const memberToken = useMemberToken()
  const favoritesQuery = useQuery({
    queryKey: queryKeys.favorites,
    queryFn: fetchFavorites,
    enabled: Boolean(memberToken),
  })
  const favorites = favoritesQuery.data ?? []

  if (!memberToken) return null

  return (
    <section className="mt-6 rounded-3xl border border-border bg-card p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold text-foreground">
          <Heart className="h-4 w-4 text-primary" aria-hidden="true" />
          {t('account.favoritesTitle')}
        </h2>
        <Link to="/shop" className="text-xs font-medium text-primary hover:underline">
          {t('account.favoritesBrowse')}
        </Link>
      </div>

      {favoritesQuery.isLoading ? (
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-border px-4 py-10 text-center">
          <Heart className="mx-auto h-6 w-6 text-muted-foreground/60" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-foreground">{t('account.favoritesEmpty')}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t('account.favoritesEmptyBody')}</p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
          {favorites.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  )
}

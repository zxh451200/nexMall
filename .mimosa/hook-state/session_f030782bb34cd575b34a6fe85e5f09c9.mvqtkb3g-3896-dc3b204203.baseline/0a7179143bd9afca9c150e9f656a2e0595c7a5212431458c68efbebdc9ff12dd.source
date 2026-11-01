import { useQuery } from '@tanstack/react-query'
import { PackageSearch } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { StatCard } from '@/framework/components/StatCard'
import type { DashboardCard } from '@/framework/modules/dashboard/types'
import { api } from '@/framework/request/http'

interface LowStockItem {
  skuId: string
  productId: string
  title: string
  skuCode: string
  available: number
}

/** 低库存预警：可售数 <= 10 的 SKU 数量；接口失败显示占位符，不影响其它卡片。 */
function LowStockCard() {
  const { t } = useTranslation()
  const { data, isError } = useQuery({
    queryKey: ['catalog', 'cards', 'low-stock'],
    queryFn: () => api.get<LowStockItem[]>('/products/low-stock', { threshold: 10, limit: 50 }, { silent: true }),
    staleTime: 60_000,
    retry: false,
  })
  const value = isError || !Array.isArray(data) ? '—' : String(data.length)
  return (
    <Link to="/catalog" className="block focus-visible:outline-none">
      <StatCard
        title={t('catalog.cards.lowStock')}
        value={value}
        hint={t('catalog.cards.lowStockHint')}
        icon={<PackageSearch aria-hidden="true" />}
      />
    </Link>
  )
}

export const cards: DashboardCard[] = [
  {
    id: 'catalog-low-stock',
    title: 'catalog.cards.lowStock',
    perm: 'catalog:list',
    size: 'sm',
    order: 83,
    component: LowStockCard,
  },
]

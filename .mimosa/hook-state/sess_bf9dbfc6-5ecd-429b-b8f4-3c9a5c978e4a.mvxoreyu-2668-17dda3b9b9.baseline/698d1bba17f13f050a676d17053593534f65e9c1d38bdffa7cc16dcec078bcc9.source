import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'shop',
    component: lazy(() => import('./ShopPage')),
    perm: 'shop:list',
    menu: { title: 'shop.menu', icon: 'FileText', order: 100, group: 'content' },
  },
]

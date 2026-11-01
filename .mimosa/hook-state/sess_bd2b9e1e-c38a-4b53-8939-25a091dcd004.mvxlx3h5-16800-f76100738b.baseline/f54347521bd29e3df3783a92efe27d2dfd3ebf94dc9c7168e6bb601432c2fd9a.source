import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'catalog',
    component: lazy(() => import('./CatalogPage')),
    perm: 'catalog:list',
    menu: { title: 'catalog.menu', icon: 'FileText', order: 100, group: 'content' },
  },
]

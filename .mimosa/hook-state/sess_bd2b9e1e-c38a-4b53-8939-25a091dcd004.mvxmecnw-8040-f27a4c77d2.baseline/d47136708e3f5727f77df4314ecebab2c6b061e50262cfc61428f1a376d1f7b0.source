import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'promo',
    component: lazy(() => import('./page')),
    perm: 'promo:list',
    menu: { title: 'promo.menu', icon: 'Ticket', order: 110, group: 'content' },
  },
]

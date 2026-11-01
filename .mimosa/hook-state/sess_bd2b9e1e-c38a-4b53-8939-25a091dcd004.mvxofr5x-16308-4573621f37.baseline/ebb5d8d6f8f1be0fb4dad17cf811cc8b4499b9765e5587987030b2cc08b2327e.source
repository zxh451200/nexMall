import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'fulfillment',
    component: lazy(() => import('./page')),
    perm: 'fulfillment:list',
    menu: { title: 'fulfillment.menu', icon: 'Truck', order: 120, group: 'content' },
  },
]

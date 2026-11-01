import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'pricing',
    component: lazy(() => import('./PricingPage')),
    perm: 'pricing:list',
    menu: { title: 'pricing.menu', icon: 'FileText', order: 100, group: 'content' },
  },
]

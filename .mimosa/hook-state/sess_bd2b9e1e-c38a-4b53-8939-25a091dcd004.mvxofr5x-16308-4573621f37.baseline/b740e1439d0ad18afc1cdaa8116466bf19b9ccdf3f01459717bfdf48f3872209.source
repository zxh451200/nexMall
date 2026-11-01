import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'analytics',
    component: lazy(() => import('./AnalyticsPage')),
    perm: 'analytics:list',
    menu: { title: 'analytics.menu', icon: 'BarChart3', order: 150, group: 'content' },
  },
]

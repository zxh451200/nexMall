import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'trade',
    component: lazy(() => import('./TradePage')),
    perm: 'trade:list',
    menu: { title: 'trade.menu', icon: 'FileText', order: 100, group: 'content' },
  },
]

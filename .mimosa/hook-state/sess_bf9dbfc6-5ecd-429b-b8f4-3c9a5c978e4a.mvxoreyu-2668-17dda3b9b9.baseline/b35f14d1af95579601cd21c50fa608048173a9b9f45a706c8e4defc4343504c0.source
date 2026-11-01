import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'settlement',
    component: lazy(() => import('./page')),
    perm: 'settlement:list',
    menu: { title: 'settlement.menu', icon: 'Wallet', order: 140, group: 'content' },
  },
]

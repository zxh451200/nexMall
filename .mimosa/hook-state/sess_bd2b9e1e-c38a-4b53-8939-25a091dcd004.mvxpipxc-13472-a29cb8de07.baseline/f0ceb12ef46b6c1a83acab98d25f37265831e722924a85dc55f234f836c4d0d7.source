import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'marketing',
    component: lazy(() => import('./page')),
    perm: 'pricing:list',
    menu: { title: 'marketing.title', icon: 'Megaphone', order: 160, group: 'content' },
  },
]

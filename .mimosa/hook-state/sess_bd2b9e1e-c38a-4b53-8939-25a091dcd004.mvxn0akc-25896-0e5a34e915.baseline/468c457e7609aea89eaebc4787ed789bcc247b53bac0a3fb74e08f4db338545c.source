import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'content',
    component: lazy(() => import('./page')),
    perm: 'content:list',
    menu: { title: 'content.menu', icon: 'Newspaper', order: 150, group: 'content' },
  },
]

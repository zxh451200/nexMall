import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'review',
    component: lazy(() => import('./ReviewPage')),
    perm: 'review:list',
    menu: { title: 'review.menu', icon: 'Star', order: 156, group: 'content' },
  },
]

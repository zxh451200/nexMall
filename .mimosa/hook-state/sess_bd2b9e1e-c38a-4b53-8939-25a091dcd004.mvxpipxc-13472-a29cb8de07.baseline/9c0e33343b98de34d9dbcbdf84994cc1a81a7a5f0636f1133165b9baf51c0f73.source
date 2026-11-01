import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'mall-pc',
    component: lazy(() => import('./page')),
    perm: 'mall-pc:view',
    menu: { title: 'mallPc.menu', icon: 'ShoppingBag', order: 130, group: 'content' },
  },
]

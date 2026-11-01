import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'customs',
    component: lazy(() => import('./page')),
    perm: 'customs:list',
    menu: { title: 'customs.menu', icon: 'FileCheck', order: 130, group: 'content' },
  },
]

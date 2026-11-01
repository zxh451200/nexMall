import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'member',
    component: lazy(() => import('./MemberPage')),
    perm: 'member:list',
    menu: { title: 'member.menu', icon: 'Users', order: 155, group: 'content' },
  },
]

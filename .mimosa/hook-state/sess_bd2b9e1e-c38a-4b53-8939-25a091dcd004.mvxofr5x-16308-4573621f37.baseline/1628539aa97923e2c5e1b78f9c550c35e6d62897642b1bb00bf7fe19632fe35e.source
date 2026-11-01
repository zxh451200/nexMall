import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'payment',
    component: lazy(() => import('./PaymentPage')),
    perm: 'payment:list',
    menu: { title: 'payment.menu', icon: 'FileText', order: 100, group: 'content' },
  },
]

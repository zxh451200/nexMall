import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'merchant/kyc',
    component: lazy(() => import('./KYCPage')),
    perm: 'shop:list',
    menu: { title: 'kyc.menu', icon: 'BadgeCheck', order: 145, group: 'content' },
  },
]

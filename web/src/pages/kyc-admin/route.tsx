import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

export const routes: ModuleRoute[] = [
  {
    path: 'admin/kyc',
    component: lazy(() => import('./AdminKYCPage')),
    // 只有超管（perms 含 *）可见；后端对应 d.Admin 路由。
    perm: '*',
    menu: { title: 'kyc.adminMenu', icon: 'ShieldCheck', order: 146, group: 'content' },
  },
]

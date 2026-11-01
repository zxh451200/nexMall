import { lazy } from 'react'
import type { ModuleRoute } from '@/framework/router/types'

// path '*' 覆盖框架内置 NotFoundPage（mergeRoutes 同 path 用户页优先，且模块路由先于框架兜底渲染）
export const routes: ModuleRoute[] = [
  {
    path: '*',
    component: lazy(() => import('./NotFoundPage')),
  },
]

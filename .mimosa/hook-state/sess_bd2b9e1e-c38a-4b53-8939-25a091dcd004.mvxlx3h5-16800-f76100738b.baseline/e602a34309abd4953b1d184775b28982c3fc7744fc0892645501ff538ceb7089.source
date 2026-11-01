// 公开商城独立入口（用户区）：不走后台路由树、不套 RequireAuth，免登录直接逛。
// 复用 web/src/pages/mall-pc 与 mall-mp 的页面组件（均为纯 mock、不调后端接口）。
// 由 web/vite.store.config.ts 单独构建到 web/store-dist，经 internal/boot 托管在 :18080/store.html。
import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { Toaster } from 'sonner'
import enUS from '../locales/en-US.json'
import zhCN from '../locales/zh-CN.json'
import '../index.css'

void i18n.use(initReactI18next).init({
  resources: {
    'zh-CN': { translation: zhCN },
    'en-US': { translation: enUS },
  },
  lng: 'zh-CN',
  fallbackLng: 'en-US',
  interpolation: { escapeValue: false },
})

// ?page=mp 打开小程序形态，默认 PC 形态
const isMp = new URLSearchParams(window.location.search).get('page') === 'mp'
const MallPage = lazy(() => import(isMp ? '../pages/mall-mp/page' : '../pages/mall-pc/page'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>
      <MallPage />
    </Suspense>
    <Toaster position="top-center" richColors />
  </StrictMode>,
)

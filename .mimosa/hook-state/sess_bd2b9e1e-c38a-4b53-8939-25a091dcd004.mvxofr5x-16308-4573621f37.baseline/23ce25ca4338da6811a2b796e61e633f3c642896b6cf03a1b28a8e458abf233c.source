import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

import { flushAnalytics, trackPageView } from '@/lib/analytics'

/** 路由级 page_view + 页面隐藏时补发队列；埋点本身受 Cookie 同意闸门控制。 */
export function AnalyticsTracker() {
  const { pathname } = useLocation()

  useEffect(() => {
    trackPageView()
  }, [pathname])

  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === 'hidden') flushAnalytics(true)
    }
    const onPageHide = () => flushAnalytics(true)
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [])

  return null
}

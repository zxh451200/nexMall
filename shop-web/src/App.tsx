import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'

import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { MobileTabBar } from '@/components/mobile-tab-bar'
import { AnalyticsTracker } from '@/components/analytics-tracker'
import { CookieConsent } from '@/components/cookie-consent'
import { SupportChat } from '@/components/support-chat'
import { BackToTop } from '@/components/back-to-top'
import { ToastProvider } from '@/components/toast'
import { useSiteStructuredData } from '@/lib/seo'
import { AccountPage } from '@/pages/account-page'
import { ArticlePage } from '@/pages/article-page'
import { ArticlesPage } from '@/pages/articles-page'
import { CartPage } from '@/pages/cart-page'
import { CatalogPage } from '@/pages/catalog-page'
import { CheckoutPage } from '@/pages/checkout-page'
import { DealsPage } from '@/pages/deals-page'
import { ForgotPasswordPage } from '@/pages/forgot-password-page'
import { HomePage } from '@/pages/home-page'
import { LegalPage } from '@/pages/legal-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { OrderLookupPage } from '@/pages/order-lookup-page'
import { ProductPage } from '@/pages/product-page'
import { ResetPasswordPage } from '@/pages/reset-password-page'
import { VerifyEmailPage } from '@/pages/verify-email-page'

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return null
}

export default function App() {
  useSiteStructuredData()

  return (
    <ToastProvider>
      <div className="flex min-h-dvh flex-col">
        <ScrollToTop />
        <AnalyticsTracker />
        <SiteHeader />
        <main className="flex-1 pb-14 md:pb-0">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<CatalogPage />} />
            <Route path="/p/:id" element={<ProductPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders/lookup" element={<OrderLookupPage />} />
            <Route path="/deals" element={<DealsPage />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/account/forgot" element={<ForgotPasswordPage />} />
            <Route path="/account/reset" element={<ResetPasswordPage />} />
            <Route path="/account/verify" element={<VerifyEmailPage />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/:slug" element={<ArticlePage />} />
            <Route path="/legal/:type" element={<LegalPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <SiteFooter />
        <MobileTabBar />
        <SupportChat />
        <BackToTop />
        <CookieConsent />
      </div>
    </ToastProvider>
  )
}

import { lazy, Suspense } from 'react'
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom'
import { IS_DEMO } from './lib/supabase'

const Router: any = IS_DEMO ? MemoryRouter : BrowserRouter
const routerProps = IS_DEMO ? { initialEntries: [window.location.hash.slice(1) || '/'] } : {}
import { StoreProvider } from './lib/store'
import { LangProvider } from './lib/i18n'
import Layout from './components/Layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import ProductPage from './pages/ProductPage'
import { CartPage, CheckoutPage, OrderSuccessPage, WishlistPage } from './pages/CartPages'
import RequestPage from './pages/RequestPage'
import AccountPage from './pages/Account'
import ComparePage from './pages/ComparePage'
import TrackPage from './pages/TrackPage'
import VerifyPage from './pages/VerifyPage'
import { AboutPage, ContactPage, FaqPage, NotFoundPage, ServicesPage } from './pages/InfoPages'
import { ADMIN } from './lib/adminPath'
const AdminShell = lazy(() => import('./pages/admin/AdminShell'))
const admin = () => import('./pages/admin/AdminPages')
const AdminDashboard = lazy(() => admin().then((m) => ({ default: m.AdminDashboard })))
const AdminProducts = lazy(() => admin().then((m) => ({ default: m.AdminProducts })))
const AdminOrders = lazy(() => admin().then((m) => ({ default: m.AdminOrders })))
const AdminReviews = lazy(() => admin().then((m) => ({ default: m.AdminReviews })))
const AdminMessages = lazy(() => admin().then((m) => ({ default: m.AdminMessages })))
const AdminRequests = lazy(() => admin().then((m) => ({ default: m.AdminRequests })))
const adminX = () => import('./pages/admin/AdminExtras')
const AdminReports = lazy(() => adminX().then((m) => ({ default: m.AdminReports })))
const AdminInvoices = lazy(() => adminX().then((m) => ({ default: m.AdminInvoices })))
const AdminPromos = lazy(() => adminX().then((m) => ({ default: m.AdminPromos })))
const AdminSettings = lazy(() => admin().then((m) => ({ default: m.AdminSettings })))

export default function App() {
  return (
    <LangProvider>
    <StoreProvider>
      <Router {...routerProps}>
        <Suspense fallback={<div className="grid min-h-screen place-items-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600" /></div>}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="product/:slug" element={<ProductPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="order-success" element={<OrderSuccessPage />} />
            <Route path="wishlist" element={<WishlistPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="faq" element={<FaqPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="request" element={<RequestPage />} />
            <Route path="account" element={<AccountPage />} />
            <Route path="compare" element={<ComparePage />} />
            <Route path="track" element={<TrackPage />} />
            <Route path="verify" element={<VerifyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
          <Route path={ADMIN.slice(1)} element={<AdminShell />}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="requests" element={<AdminRequests />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="invoices" element={<AdminInvoices />} />
            <Route path="promos" element={<AdminPromos />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Routes>
        </Suspense>
      </Router>
    </StoreProvider>
    </LangProvider>
  )
}

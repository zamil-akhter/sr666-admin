import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { AppShell } from '@/components/layout/AppShell'
import { ROUTES } from '@/config/navigation'
import { AdminDataProvider } from '@/context/AdminDataContext'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { ThemeProvider, useTheme } from '@/context/ThemeContext'

// Route-level code splitting so only the active screen's JS chunk loads first.
const LoginPage = lazy(() => import('@/pages/auth/LoginPage').then((m) => ({ default: m.LoginPage })))
const DashboardPage = lazy(() => import('@/pages/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const UsersPage = lazy(() => import('@/pages/users/UsersPage').then((m) => ({ default: m.UsersPage })))
const UserDetailPage = lazy(() => import('@/pages/users/UserDetailPage').then((m) => ({ default: m.UserDetailPage })))
const UserAnalyticsPage = lazy(() => import('@/pages/users/UserAnalyticsPage').then((m) => ({ default: m.UserAnalyticsPage })))

// CMS & Support
const BannersPage = lazy(() => import('@/pages/cms/BannersPage').then((m) => ({ default: m.BannersPage })))
const MessagesPage = lazy(() => import('@/pages/cms/MessagesPage').then((m) => ({ default: m.MessagesPage })))
const FaqsPage = lazy(() => import('@/pages/cms/FaqsPage').then((m) => ({ default: m.FaqsPage })))
const SupportChannelsPage = lazy(() => import('@/pages/cms/SupportChannelsPage').then((m) => ({ default: m.SupportChannelsPage })))
const FindUsLinksPage = lazy(() => import('@/pages/cms/FindUsLinksPage').then((m) => ({ default: m.FindUsLinksPage })))
const SecurityQuestionsPage = lazy(() => import('@/pages/cms/SecurityQuestionsPage').then((m) => ({ default: m.SecurityQuestionsPage })))

// Games & Promos
const GameCategoriesPage = lazy(() => import('@/pages/games/GameCategoriesPage').then((m) => ({ default: m.GameCategoriesPage })))
const GamesPage = lazy(() => import('@/pages/games/GamesPage').then((m) => ({ default: m.GamesPage })))
const PromotionsPage = lazy(() => import('@/pages/games/PromotionsPage').then((m) => ({ default: m.PromotionsPage })))
const PromoClaimsPage = lazy(() => import('@/pages/games/PromoClaimsPage').then((m) => ({ default: m.PromoClaimsPage })))
const CommissionRatesPage = lazy(() => import('@/pages/games/CommissionRatesPage').then((m) => ({ default: m.CommissionRatesPage })))
const ReferralsPage = lazy(() => import('@/pages/games/ReferralsPage').then((m) => ({ default: m.ReferralsPage })))

// Money & Reviews
const DepositsPage = lazy(() => import('@/pages/money/DepositsPage').then((m) => ({ default: m.DepositsPage })))
const WithdrawalsPage = lazy(() => import('@/pages/money/WithdrawalsPage').then((m) => ({ default: m.WithdrawalsPage })))
const BankAccountsPage = lazy(() => import('@/pages/money/BankAccountsPage').then((m) => ({ default: m.BankAccountsPage })))
const WalletsPage = lazy(() => import('@/pages/money/WalletsPage').then((m) => ({ default: m.WalletsPage })))
const TransactionsPage = lazy(() => import('@/pages/money/TransactionsPage').then((m) => ({ default: m.TransactionsPage })))
const GameBetsPage = lazy(() => import('@/pages/money/GameBetsPage').then((m) => ({ default: m.GameBetsPage })))
const FeedbacksPage = lazy(() => import('@/pages/money/FeedbacksPage').then((m) => ({ default: m.FeedbacksPage })))

// System & Audit
const AuditLogsPage = lazy(() => import('@/pages/system/AuditLogsPage').then((m) => ({ default: m.AuditLogsPage })))
const OtpLogsPage = lazy(() => import('@/pages/system/OtpLogsPage').then((m) => ({ default: m.OtpLogsPage })))

function RouteFallback() {
  return (
    <div className="route-fallback" aria-busy="true" aria-label="Loading page">
      <div className="defer-skeleton-line defer-skeleton-line--title" style={{ width: '28%', height: 22 }} />
      <div className="route-fallback-row">
        <div className="route-fallback-tile" />
        <div className="route-fallback-tile" />
        <div className="route-fallback-tile" />
        <div className="route-fallback-tile" />
      </div>
      <div className="defer-skeleton-card" style={{ minHeight: 280 }}>
        <div className="defer-skeleton-line defer-skeleton-line--sub" style={{ width: '36%' }} />
        <div className="defer-skeleton-block" />
      </div>
    </div>
  )
}

function ProtectedLayout() {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />
  }
  return <AppShell />
}

function PublicOnlyLogin() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }
  return (
    <Suspense fallback={<RouteFallback />}>
      <LoginPage />
    </Suspense>
  )
}

function AppRoutes() {
  const { theme } = useTheme()

  return (
    <>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path={ROUTES.LOGIN} element={<PublicOnlyLogin />} />

          <Route element={<ProtectedLayout />}>
            <Route index element={<Navigate to={ROUTES.DASHBOARD} replace />} />
            <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
            <Route path={ROUTES.USERS} element={<UsersPage />} />
            <Route path={`${ROUTES.USERS}/:id`} element={<UserDetailPage />} />
            <Route path={ROUTES.USER_ANALYTICS} element={<UserAnalyticsPage />} />

            {/* Money & Reviews */}
            <Route path={ROUTES.DEPOSITS} element={<DepositsPage />} />
            <Route path={ROUTES.WITHDRAWALS} element={<WithdrawalsPage />} />
            <Route path={ROUTES.BANK_ACCOUNTS} element={<BankAccountsPage />} />
            <Route path={ROUTES.WALLETS} element={<WalletsPage />} />
            <Route path={ROUTES.TRANSACTIONS} element={<TransactionsPage />} />
            <Route path={ROUTES.GAME_BETS} element={<GameBetsPage />} />
            <Route path={ROUTES.FEEDBACKS} element={<FeedbacksPage />} />

            {/* Games & Promos */}
            <Route path={ROUTES.GAME_CATEGORIES} element={<GameCategoriesPage />} />
            <Route path={ROUTES.GAMES} element={<GamesPage />} />
            <Route path={ROUTES.PROMOTIONS} element={<PromotionsPage />} />
            <Route path={ROUTES.PROMO_CLAIMS} element={<PromoClaimsPage />} />
            <Route path={ROUTES.COMMISSION_RATES} element={<CommissionRatesPage />} />
            <Route path={ROUTES.REFERRALS} element={<ReferralsPage />} />

            {/* CMS & Support */}
            <Route path={ROUTES.BANNERS} element={<BannersPage />} />
            <Route path={ROUTES.MESSAGES} element={<MessagesPage />} />
            <Route path={ROUTES.FAQS} element={<FaqsPage />} />
            <Route path={ROUTES.SUPPORT_CHANNELS} element={<SupportChannelsPage />} />
            <Route path={ROUTES.FIND_US} element={<FindUsLinksPage />} />
            <Route path={ROUTES.SECURITY_QUESTIONS} element={<SecurityQuestionsPage />} />

            {/* System & Audit */}
            <Route path={ROUTES.AUDIT_LOGS} element={<AuditLogsPage />} />
            <Route path={ROUTES.OTP_LOGS} element={<OtpLogsPage />} />
          </Route>

          <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
        </Routes>
      </Suspense>

      <ToastContainer position="top-right" autoClose={2800} newestOnTop theme={theme} />
    </>
  )
}

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AdminDataProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AdminDataProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}
export default App

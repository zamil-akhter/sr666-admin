import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { AppShell } from '@/components/layout/AppShell'
import { ROUTES } from '@/config/navigation'
import { AdminDataProvider } from '@/context/AdminDataContext'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { ThemeProvider, useTheme } from '@/context/ThemeContext'
import { LoginPage } from '@/pages/auth/LoginPage'
import { BannersPage } from '@/pages/cms/BannersPage'
import { FaqsPage } from '@/pages/cms/FaqsPage'
import { FindUsLinksPage } from '@/pages/cms/FindUsLinksPage'
import { MessagesPage } from '@/pages/cms/MessagesPage'
import { SecurityQuestionsPage } from '@/pages/cms/SecurityQuestionsPage'
import { SupportChannelsPage } from '@/pages/cms/SupportChannelsPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { CommissionRatesPage } from '@/pages/games/CommissionRatesPage'
import { GameCategoriesPage } from '@/pages/games/GameCategoriesPage'
import { GamesPage } from '@/pages/games/GamesPage'
import { PromoClaimsPage } from '@/pages/games/PromoClaimsPage'
import { PromotionsPage } from '@/pages/games/PromotionsPage'
import { ReferralsPage } from '@/pages/games/ReferralsPage'
import { BankAccountsPage } from '@/pages/money/BankAccountsPage'
import { DepositsPage } from '@/pages/money/DepositsPage'
import { FeedbacksPage } from '@/pages/money/FeedbacksPage'
import { GameBetsPage } from '@/pages/money/GameBetsPage'
import { TransactionsPage } from '@/pages/money/TransactionsPage'
import { WalletsPage } from '@/pages/money/WalletsPage'
import { WithdrawalsPage } from '@/pages/money/WithdrawalsPage'
import { AuditLogsPage } from '@/pages/system/AuditLogsPage'
import { OtpLogsPage } from '@/pages/system/OtpLogsPage'
import { UserAnalyticsPage } from '@/pages/users/UserAnalyticsPage'
import { UserDetailPage } from '@/pages/users/UserDetailPage'
import { UsersPage } from '@/pages/users/UsersPage'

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
  return <LoginPage />
}

function AppRoutes() {
  const { theme } = useTheme()

  return (
    <>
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

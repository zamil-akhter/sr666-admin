export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  USERS: '/users',
  USER_ANALYTICS: '/user-analytics',
  // CMS & Support
  BANNERS: '/banners',
  MESSAGES: '/messages',
  FAQS: '/faqs',
  SUPPORT_CHANNELS: '/support-channels',
  FIND_US: '/find-us',
  SECURITY_QUESTIONS: '/security-questions',
  // Games & Promos
  GAME_CATEGORIES: '/game-categories',
  GAMES: '/games',
  PROMOTIONS: '/promotions',
  PROMO_CLAIMS: '/promo-claims',
  COMMISSION_RATES: '/commission-rates',
  REFERRALS: '/referrals',
  // Money & Reviews
  DEPOSITS: '/deposits',
  WITHDRAWALS: '/withdrawals',
  BANK_ACCOUNTS: '/bank-accounts',
  WALLETS: '/wallets',
  TRANSACTIONS: '/transactions',
  GAME_BETS: '/game-bets',
  FEEDBACKS: '/feedbacks',
  // System
  AUDIT_LOGS: '/audit-logs',
  OTP_LOGS: '/otp-logs',
} as const

export type NavBadgeKey = 'pendingDeposits' | 'pendingWithdrawals' | 'pendingFeedbacks' | 'unverifiedBanks'

export interface NavItemConfig {
  label: string
  path: string
  icon: string
  badgeKey?: NavBadgeKey
  live?: boolean
}

export interface NavGroupConfig {
  title: string
  items: NavItemConfig[]
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    title: 'Overview',
    items: [
      { label: 'Dashboard', path: ROUTES.DASHBOARD, icon: 'LayoutDashboard' },
      { label: 'Users', path: ROUTES.USERS, icon: 'Users', live: true },
      { label: 'User Analytics', path: ROUTES.USER_ANALYTICS, icon: 'BarChart3', live: true },
    ],
  },
  {
    title: 'Money & Reviews',
    items: [
      { label: 'Deposits', path: ROUTES.DEPOSITS, icon: 'ArrowDownToLine', badgeKey: 'pendingDeposits' },
      { label: 'Withdrawals', path: ROUTES.WITHDRAWALS, icon: 'ArrowUpFromLine', badgeKey: 'pendingWithdrawals' },
      { label: 'Bank Accounts', path: ROUTES.BANK_ACCOUNTS, icon: 'Landmark', badgeKey: 'unverifiedBanks' },
      { label: 'Wallets', path: ROUTES.WALLETS, icon: 'Wallet' },
      { label: 'Transactions', path: ROUTES.TRANSACTIONS, icon: 'ReceiptText' },
      { label: 'Game Bets', path: ROUTES.GAME_BETS, icon: 'Dices' },
      { label: 'Feedbacks', path: ROUTES.FEEDBACKS, icon: 'MessageSquareHeart', badgeKey: 'pendingFeedbacks', live: true },
    ],
  },
  {
    title: 'Games & Promos',
    items: [
      { label: 'Game Categories', path: ROUTES.GAME_CATEGORIES, icon: 'FolderKanban' },
      { label: 'Games Catalog', path: ROUTES.GAMES, icon: 'Gamepad2' },
      { label: 'Promotions', path: ROUTES.PROMOTIONS, icon: 'Gift' },
      { label: 'Promo Claims', path: ROUTES.PROMO_CLAIMS, icon: 'TicketCheck' },
      { label: 'Commission Rates', path: ROUTES.COMMISSION_RATES, icon: 'Percent' },
      { label: 'Referrals', path: ROUTES.REFERRALS, icon: 'Network' },
    ],
  },
  {
    title: 'CMS & Support',
    items: [
      { label: 'Banners', path: ROUTES.BANNERS, icon: 'Image' },
      { label: 'Messages Center', path: ROUTES.MESSAGES, icon: 'Megaphone', live: true },
      { label: 'FAQs', path: ROUTES.FAQS, icon: 'CircleHelp', live: true },
      { label: 'Support Channels', path: ROUTES.SUPPORT_CHANNELS, icon: 'Headset', live: true },
      { label: 'Find Us URLs', path: ROUTES.FIND_US, icon: 'Globe', live: true },
      { label: 'Security Questions', path: ROUTES.SECURITY_QUESTIONS, icon: 'ShieldQuestion', live: true },
    ],
  },
  {
    title: 'System & Audit',
    items: [
      { label: 'Audit Logs', path: ROUTES.AUDIT_LOGS, icon: 'ClipboardList', live: true },
      { label: 'OTP Logs', path: ROUTES.OTP_LOGS, icon: 'KeyRound' },
    ],
  },
]

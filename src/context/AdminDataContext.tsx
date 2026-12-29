import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  INITIAL_AUDIT_LOGS,
  INITIAL_BANK_ACCOUNTS,
  INITIAL_BANNERS,
  INITIAL_COMMISSION_RATES,
  INITIAL_DEPOSITS,
  INITIAL_FAQS,
  INITIAL_FEEDBACKS,
  INITIAL_GAME_BETS,
  INITIAL_GAME_CATEGORIES,
  INITIAL_GAMES,
  INITIAL_MESSAGES,
  INITIAL_OTP_LOGS,
  INITIAL_PROMO_CLAIMS,
  INITIAL_PROMOTIONS,
  INITIAL_REFERRALS,
  INITIAL_SECURITY_QUESTIONS,
  INITIAL_SUPPORT_CHANNELS,
  INITIAL_TRANSACTIONS,
  INITIAL_WALLETS,
  INITIAL_WITHDRAWALS,
} from '@/data/mockStore'
import { formatUserLabel, generateId } from '@/lib/format'
import { DepositStatus, FeedbackStatus, Role, TransactionDirection, TransactionStatus, TransactionType, WithdrawalStatus } from '@/types/enums'
import type {
  AuditLogItem,
  BankAccountItem,
  BannerItem,
  CommissionRateItem,
  DepositItem,
  FaqItem,
  GameBetItem,
  GameCategoryItem,
  GameItem,
  MessageCenterItem,
  OtpLogItem,
  PromoClaimItem,
  PromotionItem,
  ReferralItem,
  RewardFeedbackItem,
  SecurityQuestionItem,
  SupportChannelItem,
  TransactionItem,
  WalletItem,
  WithdrawalItem,
} from '@/types/models'
import { useAuth } from './AuthContext'

export interface SidebarBadgeCounts {
  pendingDeposits: number
  pendingWithdrawals: number
  pendingFeedbacks: number
  unverifiedBanks: number
}

interface AdminDataContextValue {
  badgeCounts: SidebarBadgeCounts
  securityQuestions: SecurityQuestionItem[]
  setSecurityQuestions: React.Dispatch<React.SetStateAction<SecurityQuestionItem[]>>
  banners: BannerItem[]
  setBanners: React.Dispatch<React.SetStateAction<BannerItem[]>>
  messages: MessageCenterItem[]
  setMessages: React.Dispatch<React.SetStateAction<MessageCenterItem[]>>
  supportChannels: SupportChannelItem[]
  setSupportChannels: React.Dispatch<React.SetStateAction<SupportChannelItem[]>>
  faqs: FaqItem[]
  setFaqs: React.Dispatch<React.SetStateAction<FaqItem[]>>
  gameCategories: GameCategoryItem[]
  setGameCategories: React.Dispatch<React.SetStateAction<GameCategoryItem[]>>
  games: GameItem[]
  setGames: React.Dispatch<React.SetStateAction<GameItem[]>>
  promotions: PromotionItem[]
  setPromotions: React.Dispatch<React.SetStateAction<PromotionItem[]>>
  promoClaims: PromoClaimItem[]
  setPromoClaims: React.Dispatch<React.SetStateAction<PromoClaimItem[]>>
  commissionRates: CommissionRateItem[]
  setCommissionRates: React.Dispatch<React.SetStateAction<CommissionRateItem[]>>
  referrals: ReferralItem[]
  wallets: WalletItem[]
  transactions: TransactionItem[]
  deposits: DepositItem[]
  setDeposits: React.Dispatch<React.SetStateAction<DepositItem[]>>
  bankAccounts: BankAccountItem[]
  setBankAccounts: React.Dispatch<React.SetStateAction<BankAccountItem[]>>
  withdrawals: WithdrawalItem[]
  setWithdrawals: React.Dispatch<React.SetStateAction<WithdrawalItem[]>>
  gameBets: GameBetItem[]
  feedbacks: RewardFeedbackItem[]
  setFeedbacks: React.Dispatch<React.SetStateAction<RewardFeedbackItem[]>>
  auditLogs: AuditLogItem[]
  otpLogs: OtpLogItem[]
  recordAudit: (entry: Omit<AuditLogItem, 'id' | 'actorId' | 'actorLabel' | 'actorRole' | 'createdAt'>) => void
  adjustWallet: (walletId: string, direction: TransactionDirection, amount: number, remark: string) => void
}

const AdminDataContext = createContext<AdminDataContextValue | null>(null)

export function AdminDataProvider({ children }: { children: ReactNode }) {
  const { admin } = useAuth()
  const [securityQuestions, setSecurityQuestions] = useState(INITIAL_SECURITY_QUESTIONS)
  const [banners, setBanners] = useState(INITIAL_BANNERS)
  const [messages, setMessages] = useState(INITIAL_MESSAGES)
  const [supportChannels, setSupportChannels] = useState(INITIAL_SUPPORT_CHANNELS)
  const [faqs, setFaqs] = useState(INITIAL_FAQS)
  const [gameCategories, setGameCategories] = useState(INITIAL_GAME_CATEGORIES)
  const [games, setGames] = useState(INITIAL_GAMES)
  const [promotions, setPromotions] = useState(INITIAL_PROMOTIONS)
  const [promoClaims, setPromoClaims] = useState(INITIAL_PROMO_CLAIMS)
  const [commissionRates, setCommissionRates] = useState(INITIAL_COMMISSION_RATES)
  const [referrals] = useState(INITIAL_REFERRALS)
  const [wallets, setWallets] = useState(INITIAL_WALLETS)
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS)
  const [deposits, setDeposits] = useState(INITIAL_DEPOSITS)
  const [bankAccounts, setBankAccounts] = useState(INITIAL_BANK_ACCOUNTS)
  const [withdrawals, setWithdrawals] = useState(INITIAL_WITHDRAWALS)
  const [gameBets] = useState(INITIAL_GAME_BETS)
  const [feedbacks, setFeedbacks] = useState(INITIAL_FEEDBACKS)
  const [auditLogs, setAuditLogs] = useState(INITIAL_AUDIT_LOGS)
  const [otpLogs] = useState(INITIAL_OTP_LOGS)

  const recordAudit = useCallback(
    (entry: Omit<AuditLogItem, 'id' | 'actorId' | 'actorLabel' | 'actorRole' | 'createdAt'>) => {
      const log: AuditLogItem = {
        id: generateId('al'),
        actorId: admin?.id ?? 'admin_preview',
        actorLabel: admin ? formatUserLabel(admin) : 'Super Admin',
        actorRole: admin?.role ?? Role.ADMIN,
        createdAt: new Date().toISOString(),
        ipAddress: 'local-admin',
        ...entry,
      }
      setAuditLogs((prev) => [log, ...prev])
    },
    [admin],
  )

  const adjustWallet = useCallback(
    (walletId: string, direction: TransactionDirection, amount: number, remark: string) => {
      setWallets((prev) =>
        prev.map((w) => {
          if (w.id !== walletId) return w
          const before = w.availableBalance
          const after = direction === TransactionDirection.CREDIT ? before + amount : Math.max(0, before - amount)
          const tx: TransactionItem = {
            id: generateId('tx'),
            userId: w.userId,
            userLabel: w.userLabel,
            referenceId: `ADJ-${Date.now().toString().slice(-6)}`,
            type: TransactionType.ADJUSTMENT,
            direction,
            amount,
            balanceBefore: before,
            balanceAfter: after,
            status: TransactionStatus.COMPLETED,
            remark,
            createdAt: new Date().toISOString(),
          }
          setTransactions((tPrev) => [tx, ...tPrev])
          recordAudit({
            action: 'WALLET_ADJUSTED',
            targetType: 'Wallet',
            targetId: w.id,
            before: { availableBalance: before },
            after: { availableBalance: after, direction, amount, remark },
          })
          return { ...w, availableBalance: after, updatedAt: new Date().toISOString() }
        }),
      )
    },
    [recordAudit],
  )

  const badgeCounts = useMemo<SidebarBadgeCounts>(
    () => ({
      pendingDeposits: deposits.filter((d) => d.status === DepositStatus.PENDING).length,
      pendingWithdrawals: withdrawals.filter((w) => w.status === WithdrawalStatus.PENDING || w.status === WithdrawalStatus.UNDER_REVIEW).length,
      pendingFeedbacks: feedbacks.filter((f) => f.status === FeedbackStatus.PENDING).length,
      unverifiedBanks: bankAccounts.filter((b) => !b.isVerified).length,
    }),
    [deposits, withdrawals, feedbacks, bankAccounts],
  )

  return (
    <AdminDataContext.Provider
      value={{
        badgeCounts,
        securityQuestions,
        setSecurityQuestions,
        banners,
        setBanners,
        messages,
        setMessages,
        supportChannels,
        setSupportChannels,
        faqs,
        setFaqs,
        gameCategories,
        setGameCategories,
        games,
        setGames,
        promotions,
        setPromotions,
        promoClaims,
        setPromoClaims,
        commissionRates,
        setCommissionRates,
        referrals,
        wallets,
        transactions,
        deposits,
        setDeposits,
        bankAccounts,
        setBankAccounts,
        withdrawals,
        setWithdrawals,
        gameBets,
        feedbacks,
        setFeedbacks,
        auditLogs,
        otpLogs,
        recordAudit,
        adjustWallet,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAdminData() {
  const ctx = useContext(AdminDataContext)
  if (!ctx) throw new Error('useAdminData must be used inside AdminDataProvider')
  return ctx
}

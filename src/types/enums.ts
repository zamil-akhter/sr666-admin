export const RegisterAs = {
  PHONE: 'PHONE',
  ACCOUNT: 'ACCOUNT',
} as const
export type RegisterAs = (typeof RegisterAs)[keyof typeof RegisterAs]

export const Role = {
  USER: 'USER',
  ADMIN: 'ADMIN',
} as const
export type Role = (typeof Role)[keyof typeof Role]

export const DisplayNamePreference = {
  NICKNAME: 'NICKNAME',
  ID: 'ID',
  PHONE: 'PHONE',
  ACCOUNT_ID: 'ACCOUNT_ID',
} as const
export type DisplayNamePreference = (typeof DisplayNamePreference)[keyof typeof DisplayNamePreference]

export const ThemePreference = {
  LIGHT: 'LIGHT',
  DARK: 'DARK',
  SYSTEM: 'SYSTEM',
  SCHEDULED: 'SCHEDULED',
} as const
export type ThemePreference = (typeof ThemePreference)[keyof typeof ThemePreference]

export const DeviceType = {
  DESKTOP: 'DESKTOP',
  MOBILE: 'MOBILE',
  TABLET: 'TABLET',
  BOT: 'BOT',
  UNKNOWN: 'UNKNOWN',
} as const
export type DeviceType = (typeof DeviceType)[keyof typeof DeviceType]

export const OtpChannel = {
  SMS: 'SMS',
  EMAIL: 'EMAIL',
} as const
export type OtpChannel = (typeof OtpChannel)[keyof typeof OtpChannel]

export const OtpPurpose = {
  REGISTER: 'REGISTER',
  LOGIN: 'LOGIN',
  VERIFY_PHONE: 'VERIFY_PHONE',
  VERIFY_EMAIL: 'VERIFY_EMAIL',
  RESET_PASSWORD: 'RESET_PASSWORD',
} as const
export type OtpPurpose = (typeof OtpPurpose)[keyof typeof OtpPurpose]

export const Currency = {
  PKR: 'PKR',
  INR: 'INR',
  USD: 'USD',
  USDT: 'USDT',
} as const
export type Currency = (typeof Currency)[keyof typeof Currency]

export const TransactionType = {
  DEPOSIT: 'DEPOSIT',
  WITHDRAWAL: 'WITHDRAWAL',
  BONUS: 'BONUS',
  BET: 'BET',
  WIN: 'WIN',
  REFERRAL_COMMISSION: 'REFERRAL_COMMISSION',
  FEEDBACK_REWARD: 'FEEDBACK_REWARD',
  ADJUSTMENT: 'ADJUSTMENT',
} as const
export type TransactionType = (typeof TransactionType)[keyof typeof TransactionType]

export const TransactionDirection = {
  CREDIT: 'CREDIT',
  DEBIT: 'DEBIT',
} as const
export type TransactionDirection = (typeof TransactionDirection)[keyof typeof TransactionDirection]

export const TransactionStatus = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
} as const
export type TransactionStatus = (typeof TransactionStatus)[keyof typeof TransactionStatus]

export const PaymentMethod = {
  EASYPAISA: 'EASYPAISA',
  JAZZCASH: 'JAZZCASH',
  BANK: 'BANK',
  UPI: 'UPI',
  CRYPTO: 'CRYPTO',
} as const
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod]

export const DepositStatus = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
} as const
export type DepositStatus = (typeof DepositStatus)[keyof typeof DepositStatus]

export const WithdrawalStatus = {
  PENDING: 'PENDING',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  PAID: 'PAID',
  REJECTED: 'REJECTED',
} as const
export type WithdrawalStatus = (typeof WithdrawalStatus)[keyof typeof WithdrawalStatus]

export const BannerActionType = {
  ROUTE: 'ROUTE',
  EXTERNAL_URL: 'EXTERNAL_URL',
  PROMO: 'PROMO',
  NONE: 'NONE',
} as const
export type BannerActionType = (typeof BannerActionType)[keyof typeof BannerActionType]

export const GameBadge = {
  HOT: 'HOT',
  NEW: 'NEW',
  VIP: 'VIP',
} as const
export type GameBadge = (typeof GameBadge)[keyof typeof GameBadge]

export const GameBetStatus = {
  OPEN: 'OPEN',
  WON: 'WON',
  LOST: 'LOST',
  CANCELLED: 'CANCELLED',
} as const
export type GameBetStatus = (typeof GameBetStatus)[keyof typeof GameBetStatus]

export const PromotionTabType = {
  EVENTS: 'EVENTS',
  MISSION: 'MISSION',
  REBATE: 'REBATE',
  VIP: 'VIP',
  PENDING: 'PENDING',
} as const
export type PromotionTabType = (typeof PromotionTabType)[keyof typeof PromotionTabType]

export const PromotionRewardType = {
  FIXED: 'FIXED',
  PERCENT: 'PERCENT',
  RANGE: 'RANGE',
} as const
export type PromotionRewardType = (typeof PromotionRewardType)[keyof typeof PromotionRewardType]

export const PromoClaimStatus = {
  UNCLAIMED: 'UNCLAIMED',
  CLAIMED: 'CLAIMED',
  EXPIRED: 'EXPIRED',
} as const
export type PromoClaimStatus = (typeof PromoClaimStatus)[keyof typeof PromoClaimStatus]

export const MessageCenterType = {
  NEWS: 'NEWS',
  NOTICE: 'NOTICE',
  MARQUEE: 'MARQUEE',
} as const
export type MessageCenterType = (typeof MessageCenterType)[keyof typeof MessageCenterType]

export const SupportPlatform = {
  WHATSAPP: 'WHATSAPP',
  TELEGRAM: 'TELEGRAM',
  FACEBOOK: 'FACEBOOK',
  INSTAGRAM: 'INSTAGRAM',
} as const
export type SupportPlatform = (typeof SupportPlatform)[keyof typeof SupportPlatform]

export const FaqCategory = {
  OTHER: 'OTHER',
  CASHOUT: 'CASHOUT',
  RELOAD: 'RELOAD',
  GAME: 'GAME',
} as const
export type FaqCategory = (typeof FaqCategory)[keyof typeof FaqCategory]

export const FeedbackType = {
  FEATURE_SUGGESTION: 'FEATURE_SUGGESTION',
  UI_UX: 'UI_UX',
  BUG_REPORT: 'BUG_REPORT',
  DEPOSIT_WITHDRAWAL: 'DEPOSIT_WITHDRAWAL',
  GAME_ISSUE: 'GAME_ISSUE',
  OTHER: 'OTHER',
} as const
export type FeedbackType = (typeof FeedbackType)[keyof typeof FeedbackType]

export const FeedbackAttachmentKind = {
  IMAGE: 'IMAGE',
  VIDEO: 'VIDEO',
} as const
export type FeedbackAttachmentKind = (typeof FeedbackAttachmentKind)[keyof typeof FeedbackAttachmentKind]

export const FeedbackStatus = {
  PENDING: 'PENDING',
  ADOPTED: 'ADOPTED',
  REJECTED: 'REJECTED',
} as const
export type FeedbackStatus = (typeof FeedbackStatus)[keyof typeof FeedbackStatus]

export const FindUsLinkType = {
  OFFICIAL: 'OFFICIAL',
  MIRROR: 'MIRROR',
} as const
export type FindUsLinkType = (typeof FindUsLinkType)[keyof typeof FindUsLinkType]

import type {
  BannerActionType,
  Currency,
  DepositStatus,
  DeviceType,
  DisplayNamePreference,
  FaqCategory,
  FeedbackAttachmentKind,
  FeedbackStatus,
  FeedbackType,
  GameBadge,
  GameBetStatus,
  MessageCenterType,
  OtpChannel,
  OtpPurpose,
  PaymentMethod,
  PromoClaimStatus,
  PromotionRewardType,
  PromotionTabType,
  RegisterAs,
  Role,
  SupportPlatform,
  ThemePreference,
  TransactionDirection,
  TransactionStatus,
  TransactionType,
  WithdrawalStatus,
} from './enums'

export interface SocialAccounts {
  whatsapp?: string
  facebook?: string
  telegram?: string
  instagram?: string
}

export interface AdminUser {
  id: string
  registerAs: RegisterAs
  role: Role
  countryCode?: string
  phoneNumber?: string
  accountId?: string
  email?: string
  isPhoneVerified: boolean
  isEmailVerified: boolean
  agreedToTerms: boolean
  agreedToTermsAt?: string
  nickName?: string
  displayNamePreference: DisplayNamePreference
  themePreference: ThemePreference
  themeSchedule?: { start: string; end: string }
  dateOfBirth?: string
  socialAccounts?: SocialAccounts
  profilePic?: string
  createdAt?: string
  updatedAt?: string
}

export interface CursorPaginationMeta {
  limit: number
  nextCursor: string | null
  hasNextPage: boolean
}

export interface PaginatedResult<T> {
  items: T[]
  pagination: CursorPaginationMeta
}

export interface UserSessionItem {
  id: string
  userId: string
  deviceType: DeviceType
  deviceBrand?: string
  deviceModel?: string
  browserName?: string
  browserVersion?: string
  operatingSystem?: string
  osVersion?: string
  ipAddress?: string
  country?: string
  city?: string
  loginAt: string
  lastActiveAt: string
  expiresAt: string
  revokedAt?: string
  revokeReason?: string
  isActive: boolean
}

export interface UserSecurityStatus {
  userId: string
  isWithdrawalPasswordSet: boolean
  totpEnabled: boolean
  hasSecurityQuestion: boolean
  failedLoginAttempts: number
  lockedUntil?: string | null
  passwordChangedAt?: string
  withdrawalPasswordChangedAt?: string
  googleLinked: boolean
  notOnlyWalletLinked: boolean
}

export interface SecurityQuestionItem {
  id: string
  question: string
  sortOrder: number
  isActive: boolean
  updatedAt: string
}

export interface BannerItem {
  id: string
  title: string
  subtitle?: string
  imageUrl: string
  mobileImageUrl?: string
  actionType: BannerActionType
  actionValue?: string
  sortOrder: number
  startsAt?: string
  endsAt?: string
  isActive: boolean
}

export interface MessageCenterItem {
  id: string
  type: MessageCenterType
  title: string
  body: string
  isPinned: boolean
  isActive: boolean
  startsAt?: string
  endsAt?: string
  createdBy: string
  createdAt: string
}

export interface SupportChannelItem {
  id: string
  platform: SupportPlatform
  nickname: string
  handle: string
  url: string
  isOnline: boolean
  isActive: boolean
  sortOrder: number
}

export interface FaqItem {
  id: string
  category: FaqCategory
  question: string
  answer: string
  sortOrder: number
  isActive: boolean
}

export interface GameCategoryItem {
  id: string
  slug: string
  name: string
  iconKey?: string
  sortOrder: number
  isActive: boolean
}

export interface GameItem {
  id: string
  gameCode: string
  categoryId: string
  provider: string
  title: string
  thumbnailUrl: string
  badge?: GameBadge | ''
  rtpPercent?: number
  isHot: boolean
  isFeatured: boolean
  isActive: boolean
  playCount: number
  sortOrder: number
}

export interface PromotionItem {
  id: string
  slug: string
  tabType: PromotionTabType
  title: string
  summary?: string
  rulesText?: string
  bannerUrl?: string
  rewardType: PromotionRewardType
  rewardAmount?: number
  rewardPercent?: number
  startsAt?: string
  endsAt?: string
  isActive: boolean
  sortOrder: number
}

export interface PromoClaimItem {
  id: string
  userId: string
  userLabel: string
  promotionId: string
  promotionTitle: string
  amount: number
  status: PromoClaimStatus
  claimedAt?: string
}

export interface CommissionRateItem {
  id: string
  tierLevel: number
  categorySlug: string
  minTurnover: number
  ratePercent: number
  isActive: boolean
}

export interface ReferralItem {
  id: string
  inviterId: string
  inviterLabel: string
  inviteeId: string
  inviteeLabel: string
  inviteCodeUsed: string
  tierLevel: number
  totalSubordinateDeposit: number
  totalSubordinateBet: number
  commissionEarned: number
  createdAt: string
}

export interface WalletItem {
  id: string
  userId: string
  userLabel: string
  currency: Currency
  availableBalance: number
  bonusBalance: number
  lockedBalance: number
  wageringRequired: number
  wageringCompleted: number
  totalDeposited: number
  totalWithdrawn: number
  totalBonusClaimed: number
  updatedAt: string
}

export interface TransactionItem {
  id: string
  userId: string
  userLabel: string
  referenceId: string
  type: TransactionType
  direction: TransactionDirection
  amount: number
  balanceBefore: number
  balanceAfter: number
  status: TransactionStatus
  relatedId?: string
  remark?: string
  createdAt: string
}

export interface DepositItem {
  id: string
  userId: string
  userLabel: string
  orderNo: string
  amount: number
  bonusAmount: number
  paymentMethod: PaymentMethod
  gatewayOrderId?: string
  proofImageUrl?: string
  status: DepositStatus
  reviewedBy?: string
  reviewedAt?: string
  rejectionReason?: string
  createdAt: string
}

export interface BankAccountItem {
  id: string
  userId: string
  userLabel: string
  methodType: PaymentMethod
  accountTitle: string
  accountNumber: string
  bankName?: string
  ifscOrBranchCode?: string
  isDefault: boolean
  isVerified: boolean
  createdAt: string
}

export interface WithdrawalItem {
  id: string
  userId: string
  userLabel: string
  bankAccountId: string
  bankSummary: string
  bankVerified: boolean
  orderNo: string
  amount: number
  fee: number
  netAmount: number
  status: WithdrawalStatus
  reviewedBy?: string
  reviewedAt?: string
  rejectionReason?: string
  payoutRef?: string
  createdAt: string
}

export interface GameBetItem {
  id: string
  userId: string
  userLabel: string
  gameId: string
  gameTitle: string
  roundId: string
  betAmount: number
  validBetAmount: number
  winAmount: number
  netProfit: number
  status: GameBetStatus
  settledAt?: string
  createdAt: string
}

export interface FeedbackAttachment {
  url: string
  kind: FeedbackAttachmentKind
  name: string
  sizeBytes: number
}

export interface RewardFeedbackItem {
  id: string
  userId: string
  userLabel: string
  type: FeedbackType
  content: string
  attachments: FeedbackAttachment[]
  status: FeedbackStatus
  rewardAmount: number
  isRewardClaimed: boolean
  claimedAt?: string
  adminNote?: string
  reviewedBy?: string
  createdAt: string
}

export interface AuditLogItem {
  id: string
  actorId: string
  actorLabel: string
  actorRole: Role
  action: string
  targetType: string
  targetId?: string
  before?: Record<string, unknown>
  after?: Record<string, unknown>
  ipAddress?: string
  createdAt: string
}

export interface OtpLogItem {
  id: string
  target: string
  channel: OtpChannel
  purpose: OtpPurpose
  attempts: number
  expiresAt: string
  verifiedAt?: string
  ipAddress?: string
  createdAt: string
}

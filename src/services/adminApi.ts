import { ENV } from '@/config/env'
import { apiRequest } from '@/lib/apiClient'
import type { FaqCategory, FeedbackAttachmentKind, FeedbackStatus, FeedbackType, FindUsLinkType, MessageCenterType, RegisterAs, Role, SupportPlatform } from '@/types/enums'
import type { AdminUser, PaginatedResult } from '@/types/models'

export interface AdminLoginPayload {
  loginAs: RegisterAs
  countryCode?: string
  phoneNumber?: string
  accountId?: string
  password: string
}

export interface AdminLoginResult {
  accessToken: string
  user: AdminUser
}

export interface GetUsersParams {
  cursor?: string | null
  limit?: number
  search?: string
  registerAs?: RegisterAs | ''
  role?: Role | ''
}

export interface AdminFeedbackUserSummary {
  id: string
  accountId?: string
  countryCode?: string
  phoneNumber?: string
  email?: string
  nickName?: string
}

export interface AdminFeedbackAttachment {
  url: string
  kind: FeedbackAttachmentKind
  name: string
  sizeBytes: number
}

export interface AdminFeedbackItem {
  id: string
  userId: string
  user?: AdminFeedbackUserSummary
  type: FeedbackType
  content: string
  attachments: AdminFeedbackAttachment[]
  status: FeedbackStatus
  rewardAmount: string
  isRewardClaimed: boolean
  claimedAt?: string
  adminNote?: string
  reviewedBy?: string
  reviewer?: AdminFeedbackUserSummary
  createdAt?: string
  updatedAt?: string
}

export interface GetAdminFeedbacksParams {
  cursor?: string | null
  limit?: number
  status?: FeedbackStatus | ''
  type?: FeedbackType | ''
  search?: string
}

export interface ReviewFeedbackPayload {
  status: FeedbackStatus
  rewardAmount?: number
  adminNote?: string
}

export function resolveAdminAssetUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url
  return `${ENV.API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`
}

export function adminLoginApi(payload: AdminLoginPayload): Promise<AdminLoginResult> {
  return apiRequest<AdminLoginResult>('/admin/login', {
    method: 'POST',
    body: payload,
    auth: false,
  })
}

export function getAdminUsersApi(params: GetUsersParams = {}): Promise<PaginatedResult<AdminUser>> {
  return apiRequest<PaginatedResult<AdminUser>>('/admin/users', {
    method: 'GET',
    query: {
      cursor: params.cursor || undefined,
      limit: params.limit ?? 20,
      search: params.search?.trim() || undefined,
      registerAs: params.registerAs || undefined,
      role: params.role || undefined,
    },
  })
}

export function getAdminFeedbacksApi(params: GetAdminFeedbacksParams = {}): Promise<PaginatedResult<AdminFeedbackItem>> {
  return apiRequest<PaginatedResult<AdminFeedbackItem>>('/admin/feedbacks', {
    method: 'GET',
    query: {
      cursor: params.cursor || undefined,
      limit: params.limit ?? 20,
      status: params.status || undefined,
      type: params.type || undefined,
      search: params.search?.trim() || undefined,
    },
  })
}

export function getAdminFeedbackByIdApi(id: string): Promise<AdminFeedbackItem> {
  return apiRequest<AdminFeedbackItem>(`/admin/feedbacks/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

export function reviewAdminFeedbackApi(id: string, payload: ReviewFeedbackPayload): Promise<AdminFeedbackItem> {
  return apiRequest<AdminFeedbackItem>(`/admin/feedbacks/${encodeURIComponent(id)}/review`, {
    method: 'PATCH',
    body: payload,
  })
}

export type AnalyticsRange = '7d' | '30d' | '90d'

export interface GrowthPoint {
  label: string
  newUsers: number
  activeUsers: number
  cumulative: number
}

export interface SegmentStat {
  name: string
  value: number
  share: number
}

export interface FunnelStep {
  step: string
  count: number
  percent: number
}

export interface UserAnalyticsOverviewData {
  range: AnalyticsRange
  summary: {
    totalUsers: number
    newUsersInRange: number
    growthPct: number
    activeUsersInRange: number
    activeUserRate: number
    phoneVerifiedCount: number
    phoneVerificationRate: number
  }
  growthSeries: GrowthPoint[]
  registrationMethods: SegmentStat[]
  themePreferences: SegmentStat[]
  funnel: FunnelStep[]
}

export interface CountryStat {
  country: string
  code: string
  users: number
  share: number
  activeRate: number
}

export interface CityStat {
  city: string
  country: string
  code: string
  users: number
  share: number
}

export interface UserAnalyticsGeographyData {
  totalTrackedUsers: number
  countries: CountryStat[]
  cities: CityStat[]
}

export interface HourlySignupStat {
  hour: string
  signups: number
}

export interface WeekdayStat {
  day: string
  signups: number
  active: number
}

export interface RetentionRow {
  cohort: string
  users: number
  d1: number | null
  d3: number | null
  d7: number | null
  d14: number | null
  d30: number | null
}

export interface UserAnalyticsActivityData {
  range: AnalyticsRange
  peakHour: HourlySignupStat
  hourlySignups: HourlySignupStat[]
  weekdayActivity: WeekdayStat[]
  devices: SegmentStat[]
  operatingSystems: SegmentStat[]
  retentionCohorts: RetentionRow[]
}

export function getUserAnalyticsOverviewApi(range: AnalyticsRange): Promise<UserAnalyticsOverviewData> {
  return apiRequest<UserAnalyticsOverviewData>('/admin/users/analytics/overview', {
    method: 'GET',
    query: { range },
  })
}

export function getUserAnalyticsGeographyApi(country = 'ALL'): Promise<UserAnalyticsGeographyData> {
  return apiRequest<UserAnalyticsGeographyData>('/admin/users/analytics/geography', {
    method: 'GET',
    query: { country },
  })
}

export function getUserAnalyticsActivityApi(range: AnalyticsRange): Promise<UserAnalyticsActivityData> {
  return apiRequest<UserAnalyticsActivityData>('/admin/users/analytics/activity', {
    method: 'GET',
    query: { range },
  })
}

export interface AdminUserSessionSummary {
  id: string
  deviceId?: string
  clientName?: string
  clientVersion?: string
  deviceType: string
  deviceBrand?: string
  deviceModel?: string
  browserName?: string
  browserVersion?: string
  browserEngine?: string
  operatingSystem?: string
  osVersion?: string
  userAgent?: string
  screenResolution?: string
  language?: string
  timezone?: string
  connectionType?: string
  ipAddress?: string
  country?: string
  countryCode?: string
  state?: string
  city?: string
  region?: string
  latitude?: number
  longitude?: number
  loginAt: string
  lastActiveAt: string
  expiresAt: string
  revokedAt?: string
  revokeReason?: string
  isActive: boolean
}

export interface AdminUserSecuritySummary {
  isWithdrawalPasswordSet: boolean
  totpEnabled: boolean
  hasSecurityQuestion: boolean
  securityQuestionText?: string
  failedLoginAttempts: number
  lockedUntil?: string | null
  passwordChangedAt?: string
  withdrawalPasswordChangedAt?: string
  googleLinked: boolean
  notOnlyWalletLinked: boolean
}

export interface AdminUserWalletSummary {
  currency: string
  availableBalance: string
  bonusBalance: string
  lockedBalance: string
  wageringRequired: string
  wageringCompleted: string
  totalDeposited: string
  totalWithdrawn: string
  totalBonusClaimed: string
}

export interface AdminUserRecentFeedback {
  id: string
  type: string
  content: string
  attachments: AdminFeedbackAttachment[]
  status: FeedbackStatus
  rewardAmount: string
  isRewardClaimed: boolean
  adminNote?: string
  createdAt?: string
}

export interface AdminUserDepositItem {
  id: string
  orderNo: string
  amount: string
  bonusAmount: string
  paymentMethod: string
  gatewayOrderId?: string
  proofImageUrl?: string
  status: string
  rejectionReason?: string
  reviewedAt?: string
  createdAt?: string
}

export interface AdminUserWithdrawalItem {
  id: string
  orderNo: string
  amount: string
  fee: string
  netAmount: string
  status: string
  payoutRef?: string
  rejectionReason?: string
  reviewedAt?: string
  createdAt?: string
}

export interface AdminUserBankItem {
  id: string
  methodType: string
  accountTitle: string
  accountNumber: string
  bankName?: string
  ifscOrBranchCode?: string
  isDefault: boolean
  isVerified: boolean
  createdAt?: string
}

export interface AdminUserTransactionItem {
  id: string
  referenceId: string
  type: string
  direction: string
  amount: string
  balanceBefore: string
  balanceAfter: string
  status: string
  remark?: string
  createdAt?: string
}

export interface AdminUserGameBetItem {
  id: string
  roundId: string
  gameTitle: string
  betAmount: string
  validBetAmount: string
  winAmount: string
  netProfit: string
  status: string
  settledAt?: string
  createdAt?: string
}

export interface AdminUserReferralItem {
  id: string
  userId: string
  userLabel: string
  inviteCodeUsed: string
  tierLevel: number
  totalSubordinateDeposit: string
  totalSubordinateBet: string
  commissionEarned: string
  createdAt?: string
}

export interface AdminUserPromoClaimItem {
  id: string
  promotionTitle: string
  amount: string
  status: string
  claimedAt?: string
}

export interface AdminUserFavoriteGameItem {
  id: string
  gameId: string
  title: string
  gameCode: string
  provider: string
  createdAt?: string
}

export interface AdminUserMessageReadItem {
  id: string
  messageId: string
  title: string
  type: string
  readAt: string
}

export interface AdminUserAuditLogItem {
  id: string
  actorRole: string
  action: string
  targetType?: string
  before?: Record<string, unknown>
  after?: Record<string, unknown>
  ipAddress?: string
  createdAt?: string
}

export interface AdminUserOtpLogItem {
  id: string
  target: string
  channel: string
  purpose: string
  attempts: number
  expiresAt: string
  verifiedAt?: string
  ipAddress?: string
  createdAt?: string
}

export interface AdminUserDetailData {
  user: AdminUser
  sessions: AdminUserSessionSummary[]
  security: AdminUserSecuritySummary
  wallet: AdminUserWalletSummary
  recentFeedbacks: AdminUserRecentFeedback[]
  deposits: AdminUserDepositItem[]
  withdrawals: AdminUserWithdrawalItem[]
  bankAccounts: AdminUserBankItem[]
  transactions: AdminUserTransactionItem[]
  gameBets: AdminUserGameBetItem[]
  referredBy: AdminUserReferralItem | null
  referrals: AdminUserReferralItem[]
  promoClaims: AdminUserPromoClaimItem[]
  favoriteGames: AdminUserFavoriteGameItem[]
  readMessages: AdminUserMessageReadItem[]
  auditLogs: AdminUserAuditLogItem[]
  otpLogs: AdminUserOtpLogItem[]
  counts: {
    totalSessions: number
    activeSessions: number
    totalFeedbacks: number
    pendingFeedbacks: number
    depositsCount: number
    withdrawalsCount: number
    bankAccountsCount: number
    transactionsCount: number
    referralsCount: number
    gameBetsCount: number
    promoClaimsCount: number
    favoriteGamesCount: number
    readMessagesCount: number
    auditLogsCount: number
  }
}

export function getAdminUserDetailApi(id: string): Promise<AdminUserDetailData> {
  return apiRequest<AdminUserDetailData>(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

export interface AdminFindUsLinkItem {
  id: string
  type: FindUsLinkType
  label: string
  url: string
  sortOrder: number
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface GetAdminFindUsLinksParams {
  type?: FindUsLinkType | ''
  search?: string
}

export interface SaveFindUsLinkPayload {
  type: FindUsLinkType
  label?: string
  url: string
  sortOrder: number
  isActive: boolean
}

export function getAdminFindUsLinksApi(params: GetAdminFindUsLinksParams = {}): Promise<{ items: AdminFindUsLinkItem[] }> {
  return apiRequest<{ items: AdminFindUsLinkItem[] }>('/admin/find-us', {
    method: 'GET',
    query: {
      type: params.type || undefined,
      search: params.search?.trim() || undefined,
    },
  })
}

export function createAdminFindUsLinkApi(payload: SaveFindUsLinkPayload): Promise<AdminFindUsLinkItem> {
  return apiRequest<AdminFindUsLinkItem>('/admin/find-us', {
    method: 'POST',
    body: payload,
  })
}

export function updateAdminFindUsLinkApi(id: string, payload: Partial<SaveFindUsLinkPayload>): Promise<AdminFindUsLinkItem> {
  return apiRequest<AdminFindUsLinkItem>(`/admin/find-us/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteAdminFindUsLinkApi(id: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/admin/find-us/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function reorderAdminFindUsLinksApi(type: FindUsLinkType, orderedIds: string[]): Promise<{ items: AdminFindUsLinkItem[] }> {
  return apiRequest<{ items: AdminFindUsLinkItem[] }>('/admin/find-us/reorder', {
    method: 'PATCH',
    body: { type, orderedIds },
  })
}

export interface AdminMessageCenterItem {
  id: string
  type: MessageCenterType
  title: string
  body: string
  isPinned: boolean
  isActive: boolean
  startsAt: string | null
  endsAt: string | null
  readCount: number
  createdBy?: string
  createdByLabel?: string
  createdAt?: string
  updatedAt?: string
}

export interface GetAdminMessagesParams {
  cursor?: string | null
  limit?: number
  type?: MessageCenterType | ''
  isPinned?: boolean
  isActive?: boolean
  search?: string
}

export interface CreateAdminMessagePayload {
  type: MessageCenterType
  title: string
  body: string
  isPinned?: boolean
  isActive?: boolean
  startsAt?: string
  endsAt?: string
}

export interface UpdateAdminMessagePayload {
  type?: MessageCenterType
  title?: string
  body?: string
  isPinned?: boolean
  isActive?: boolean
  startsAt?: string | null
  endsAt?: string | null
}

export function getAdminMessagesApi(params: GetAdminMessagesParams = {}): Promise<PaginatedResult<AdminMessageCenterItem>> {
  return apiRequest<PaginatedResult<AdminMessageCenterItem>>('/admin/messages', {
    method: 'GET',
    query: {
      cursor: params.cursor || undefined,
      limit: params.limit ?? 20,
      type: params.type || undefined,
      isPinned: params.isPinned !== undefined ? String(params.isPinned) : undefined,
      isActive: params.isActive !== undefined ? String(params.isActive) : undefined,
      search: params.search?.trim() || undefined,
    },
  })
}

export function getAdminMessageByIdApi(id: string): Promise<AdminMessageCenterItem> {
  return apiRequest<AdminMessageCenterItem>(`/admin/messages/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

export function createAdminMessageApi(payload: CreateAdminMessagePayload): Promise<AdminMessageCenterItem> {
  return apiRequest<AdminMessageCenterItem>('/admin/messages', {
    method: 'POST',
    body: payload,
  })
}

export function updateAdminMessageApi(id: string, payload: UpdateAdminMessagePayload): Promise<AdminMessageCenterItem> {
  return apiRequest<AdminMessageCenterItem>(`/admin/messages/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function toggleAdminMessagePinApi(id: string, isPinned: boolean): Promise<AdminMessageCenterItem> {
  return apiRequest<AdminMessageCenterItem>(`/admin/messages/${encodeURIComponent(id)}/pin`, {
    method: 'PATCH',
    body: { isPinned },
  })
}

export function toggleAdminMessageStatusApi(id: string, isActive: boolean): Promise<AdminMessageCenterItem> {
  return apiRequest<AdminMessageCenterItem>(`/admin/messages/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { isActive },
  })
}

export function deleteAdminMessageApi(id: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/admin/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export interface AdminSupportChannelItem {
  id: string
  platform: SupportPlatform
  nickname: string
  handle: string
  url: string
  isOnline: boolean
  isActive: boolean
  sortOrder: number
  createdAt?: string
  updatedAt?: string
}

export interface GetAdminSupportChannelsParams {
  platform?: SupportPlatform | ''
  isOnline?: boolean
  isActive?: boolean
  search?: string
}

export interface CreateSupportChannelPayload {
  platform: SupportPlatform
  nickname: string
  handle: string
  url: string
  isOnline?: boolean
  isActive?: boolean
  sortOrder?: number
}

export interface UpdateSupportChannelPayload {
  platform?: SupportPlatform
  nickname?: string
  handle?: string
  url?: string
  isOnline?: boolean
  isActive?: boolean
  sortOrder?: number
}

export function getAdminSupportChannelsApi(params: GetAdminSupportChannelsParams = {}): Promise<{ items: AdminSupportChannelItem[] }> {
  return apiRequest<{ items: AdminSupportChannelItem[] }>('/admin/support-channels', {
    method: 'GET',
    query: {
      platform: params.platform || undefined,
      isOnline: params.isOnline !== undefined ? String(params.isOnline) : undefined,
      isActive: params.isActive !== undefined ? String(params.isActive) : undefined,
      search: params.search?.trim() || undefined,
    },
  })
}

export function getAdminSupportChannelByIdApi(id: string): Promise<AdminSupportChannelItem> {
  return apiRequest<AdminSupportChannelItem>(`/admin/support-channels/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

export function createAdminSupportChannelApi(payload: CreateSupportChannelPayload): Promise<AdminSupportChannelItem> {
  return apiRequest<AdminSupportChannelItem>('/admin/support-channels', {
    method: 'POST',
    body: payload,
  })
}

export function updateAdminSupportChannelApi(id: string, payload: UpdateSupportChannelPayload): Promise<AdminSupportChannelItem> {
  return apiRequest<AdminSupportChannelItem>(`/admin/support-channels/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function toggleAdminSupportOnlineApi(id: string, isOnline: boolean): Promise<AdminSupportChannelItem> {
  return apiRequest<AdminSupportChannelItem>(`/admin/support-channels/${encodeURIComponent(id)}/online`, {
    method: 'PATCH',
    body: { isOnline },
  })
}

export function toggleAdminSupportStatusApi(id: string, isActive: boolean): Promise<AdminSupportChannelItem> {
  return apiRequest<AdminSupportChannelItem>(`/admin/support-channels/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { isActive },
  })
}

export function reorderAdminSupportChannelsApi(orderedIds: string[]): Promise<{ items: AdminSupportChannelItem[] }> {
  return apiRequest<{ items: AdminSupportChannelItem[] }>('/admin/support-channels/reorder', {
    method: 'PATCH',
    body: { orderedIds },
  })
}

export function deleteAdminSupportChannelApi(id: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/admin/support-channels/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export interface AdminFaqItem {
  id: string
  category: FaqCategory
  question: string
  answer: string
  sortOrder: number
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface GetAdminFaqsParams {
  category?: FaqCategory | ''
  isActive?: boolean
  search?: string
}

export interface CreateFaqPayload {
  category: FaqCategory
  question: string
  answer: string
  sortOrder?: number
  isActive?: boolean
}

export interface UpdateFaqPayload {
  category?: FaqCategory
  question?: string
  answer?: string
  sortOrder?: number
  isActive?: boolean
}

export function getAdminFaqsApi(params: GetAdminFaqsParams = {}): Promise<{ items: AdminFaqItem[] }> {
  return apiRequest<{ items: AdminFaqItem[] }>('/admin/faqs', {
    method: 'GET',
    query: {
      category: params.category || undefined,
      isActive: params.isActive !== undefined ? String(params.isActive) : undefined,
      search: params.search?.trim() || undefined,
    },
  })
}

export function getAdminFaqByIdApi(id: string): Promise<AdminFaqItem> {
  return apiRequest<AdminFaqItem>(`/admin/faqs/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

export function createAdminFaqApi(payload: CreateFaqPayload): Promise<AdminFaqItem> {
  return apiRequest<AdminFaqItem>('/admin/faqs', {
    method: 'POST',
    body: payload,
  })
}

export function updateAdminFaqApi(id: string, payload: UpdateFaqPayload): Promise<AdminFaqItem> {
  return apiRequest<AdminFaqItem>(`/admin/faqs/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function toggleAdminFaqStatusApi(id: string, isActive: boolean): Promise<AdminFaqItem> {
  return apiRequest<AdminFaqItem>(`/admin/faqs/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { isActive },
  })
}

export function reorderAdminFaqsApi(category: FaqCategory, orderedIds: string[]): Promise<{ items: AdminFaqItem[] }> {
  return apiRequest<{ items: AdminFaqItem[] }>('/admin/faqs/reorder', {
    method: 'PATCH',
    body: { category, orderedIds },
  })
}

export function deleteAdminFaqApi(id: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/admin/faqs/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export interface AdminSecurityQuestionItem {
  id: string
  question: string
  sortOrder: number
  isActive: boolean
  usageCount: number
  canDelete: boolean
  isImmutable: boolean
  createdAt?: string
  updatedAt?: string
}

export interface GetAdminSecurityQuestionsParams {
  isActive?: boolean
  search?: string
}

export interface CreateSecurityQuestionPayload {
  question: string
  sortOrder?: number
  isActive?: boolean
}

export function getAdminSecurityQuestionsApi(
  params: GetAdminSecurityQuestionsParams = {},
): Promise<{ items: AdminSecurityQuestionItem[] }> {
  return apiRequest<{ items: AdminSecurityQuestionItem[] }>('/admin/security-questions', {
    method: 'GET',
    query: {
      isActive: params.isActive !== undefined ? String(params.isActive) : undefined,
      search: params.search?.trim() || undefined,
    },
  })
}

export function getAdminSecurityQuestionByIdApi(id: string): Promise<AdminSecurityQuestionItem> {
  return apiRequest<AdminSecurityQuestionItem>(`/admin/security-questions/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

export function createAdminSecurityQuestionApi(
  payload: CreateSecurityQuestionPayload,
): Promise<AdminSecurityQuestionItem> {
  return apiRequest<AdminSecurityQuestionItem>('/admin/security-questions', {
    method: 'POST',
    body: payload,
  })
}

export function toggleAdminSecurityQuestionStatusApi(
  id: string,
  isActive: boolean,
): Promise<AdminSecurityQuestionItem> {
  return apiRequest<AdminSecurityQuestionItem>(`/admin/security-questions/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: { isActive },
  })
}

export function reorderAdminSecurityQuestionsApi(
  orderedIds: string[],
): Promise<{ items: AdminSecurityQuestionItem[] }> {
  return apiRequest<{ items: AdminSecurityQuestionItem[] }>('/admin/security-questions/reorder', {
    method: 'PATCH',
    body: { orderedIds },
  })
}

export function deleteAdminSecurityQuestionApi(id: string): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/admin/security-questions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export interface AdminAuditLogItem {
  id: string
  actorId: string
  actorLabel: string
  actorEmail?: string
  actorRole: Role
  action: string
  targetType: string
  targetId?: string
  before?: Record<string, unknown>
  after?: Record<string, unknown>
  ipAddress?: string
  userAgent?: string
  createdAt?: string
}

export interface AdminAuditLogSummary {
  totalLogs: number
  todayLogs: number
  last7DaysLogs: number
  uniqueActors: number
  actions: string[]
  targetTypes: string[]
}

export interface GetAdminAuditLogsParams {
  cursor?: string | null
  limit?: number
  action?: string
  targetType?: string
  actorRole?: Role | ''
  from?: string
  to?: string
  search?: string
}

export function getAdminAuditLogSummaryApi(): Promise<AdminAuditLogSummary> {
  return apiRequest<AdminAuditLogSummary>('/admin/audit-logs/summary', {
    method: 'GET',
  })
}

export function getAdminAuditLogsApi(
  params: GetAdminAuditLogsParams = {},
): Promise<PaginatedResult<AdminAuditLogItem>> {
  return apiRequest<PaginatedResult<AdminAuditLogItem>>('/admin/audit-logs', {
    method: 'GET',
    query: {
      cursor: params.cursor || undefined,
      limit: params.limit ?? 25,
      action: params.action?.trim() || undefined,
      targetType: params.targetType?.trim() || undefined,
      actorRole: params.actorRole || undefined,
      from: params.from || undefined,
      to: params.to || undefined,
      search: params.search?.trim() || undefined,
    },
  })
}

export function getAdminAuditLogByIdApi(id: string): Promise<AdminAuditLogItem> {
  return apiRequest<AdminAuditLogItem>(`/admin/audit-logs/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

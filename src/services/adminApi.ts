import { ENV } from '@/config/env'
import { apiRequest } from '@/lib/apiClient'
import type { FeedbackAttachmentKind, FeedbackStatus, FeedbackType, RegisterAs, Role } from '@/types/enums'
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
  deviceType: string
  deviceBrand?: string
  deviceModel?: string
  browserName?: string
  browserVersion?: string
  operatingSystem?: string
  osVersion?: string
  ipAddress?: string
  country?: string
  countryCode?: string
  state?: string
  city?: string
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
  status: FeedbackStatus
  rewardAmount: string
  isRewardClaimed: boolean
  createdAt?: string
}

export interface AdminUserDetailData {
  user: AdminUser
  sessions: AdminUserSessionSummary[]
  security: AdminUserSecuritySummary
  wallet: AdminUserWalletSummary
  recentFeedbacks: AdminUserRecentFeedback[]
  counts: {
    totalSessions: number
    activeSessions: number
    totalFeedbacks: number
    pendingFeedbacks: number
    depositsCount: number
    withdrawalsCount: number
    bankAccountsCount: number
    referralsCount: number
    gameBetsCount: number
  }
}

export function getAdminUserDetailApi(id: string): Promise<AdminUserDetailData> {
  return apiRequest<AdminUserDetailData>(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
}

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

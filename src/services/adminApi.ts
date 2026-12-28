import { apiRequest } from '@/lib/apiClient'
import type { RegisterAs, Role } from '@/types/enums'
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

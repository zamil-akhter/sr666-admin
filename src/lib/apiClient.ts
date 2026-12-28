import { ENV, STORAGE_KEYS } from '@/config/env'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let onUnauthorized: ((message: string) => void) | null = null

export function setUnauthorizedHandler(handler: ((message: string) => void) | null): void {
  onUnauthorized = handler
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined | null>
  auth?: boolean
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true } = options
  const url = new URL(`${ENV.API_BASE_URL}${path}`, window.location.origin)

  if (query) {
    Object.entries(query).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val))
      }
    })
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN)
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  let response: Response
  try {
    response = await fetch(url.toString(), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Unable to reach backend server. Ensure sr666-backend is running.', 0)
  }

  let payload: { statusCode?: number; message?: string; data?: T } | null
  try {
    payload = (await response.json()) as { statusCode?: number; message?: string; data?: T }
  } catch {
    payload = null
  }

  if (!response.ok) {
    const message = payload?.message || `Request failed (${response.status})`
    if (auth && (response.status === 401 || response.status === 403)) {
      onUnauthorized?.(message)
    }
    throw new ApiError(message, response.status)
  }

  if (payload && 'data' in payload && payload.data !== undefined) {
    return payload.data
  }
  return payload as T
}

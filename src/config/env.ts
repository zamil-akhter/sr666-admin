export const ENV = {
  API_BASE_URL: (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '/api',
} as const

export const STORAGE_KEYS = {
  TOKEN: 'sr666-admin-token',
  USER: 'sr666-admin-user',
  THEME: 'sr666-admin-theme',
  SIDEBAR_COLLAPSED: 'sr666-admin-sidebar-collapsed',
} as const

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'react-toastify'
import { STORAGE_KEYS } from '@/config/env'
import { setUnauthorizedHandler } from '@/lib/apiClient'
import { adminLoginApi, type AdminLoginPayload } from '@/services/adminApi'
import type { AdminUser } from '@/types/models'

interface AuthContextValue {
  admin: AdminUser | null
  token: string | null
  isAuthenticated: boolean
  login: (payload: AdminLoginPayload) => Promise<void>
  logout: (silent?: boolean) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readStoredAdmin(): AdminUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER)
    if (!raw) return null
    return JSON.parse(raw) as AdminUser
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEYS.TOKEN))
  const [admin, setAdmin] = useState<AdminUser | null>(() => readStoredAdmin())

  const logout = useCallback((silent = false) => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN)
    localStorage.removeItem(STORAGE_KEYS.USER)
    setToken(null)
    setAdmin(null)
    if (!silent) {
      toast.info('Signed out of Admin Console')
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      logout(true)
      toast.error(msg || 'Session expired. Please sign in again.')
    })
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const login = useCallback(async (payload: AdminLoginPayload) => {
    const result = await adminLoginApi(payload)
    localStorage.setItem(STORAGE_KEYS.TOKEN, result.accessToken)
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(result.user))
    setToken(result.accessToken)
    setAdmin(result.user)
    toast.success('Welcome back to SR666 Admin')
  }, [])

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated: Boolean(token && admin),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

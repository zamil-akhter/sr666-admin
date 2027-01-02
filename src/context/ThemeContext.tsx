import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { STORAGE_KEYS } from '@/config/env'

export type ThemeMode = 'light' | 'dark'

export interface ThemeTransitionOrigin {
  x: number
  y: number
}

interface ThemeContextValue {
  theme: ThemeMode
  toggleTheme: (origin?: ThemeTransitionOrigin) => void
  setTheme: (mode: ThemeMode, origin?: ThemeTransitionOrigin) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readInitialTheme(): ThemeMode {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME)
  if (saved === 'dark' || saved === 'light') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem(STORAGE_KEYS.THEME, theme)
  }, [theme])

  const applyThemeWithTransition = useCallback((next: ThemeMode, origin?: ThemeTransitionOrigin) => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (typeof document.startViewTransition !== 'function' || prefersReducedMotion) {
      setThemeState(next)
      return
    }

    const x = origin?.x ?? window.innerWidth / 2
    const y = origin?.y ?? window.innerHeight / 2
    const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

    document.documentElement.style.setProperty('--theme-reveal-x', `${x}px`)
    document.documentElement.style.setProperty('--theme-reveal-y', `${y}px`)
    document.documentElement.style.setProperty('--theme-reveal-radius', `${endRadius}px`)

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        document.documentElement.setAttribute('data-theme', next)
        localStorage.setItem(STORAGE_KEYS.THEME, next)
        setThemeState(next)
      })
    })

    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
          },
          {
            duration: 520,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      })
      .catch(() => undefined)
  }, [])

  const setTheme = useCallback(
    (mode: ThemeMode, origin?: ThemeTransitionOrigin) => {
      if (mode === theme) return
      applyThemeWithTransition(mode, origin)
    },
    [theme, applyThemeWithTransition],
  )

  const toggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      const next: ThemeMode = theme === 'dark' ? 'light' : 'dark'
      applyThemeWithTransition(next, origin)
    },
    [theme, applyThemeWithTransition],
  )

  return <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}

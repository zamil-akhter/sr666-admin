import { useEffect, useState } from 'react'

export interface AnimatedBarProps {
  percent: number
  className?: string
  duration?: number
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Progress/meter fill bar that smoothly expands from 0% to the target width
 * in sync with AnimatedNumber counters.
 */
export function AnimatedBar({
  percent,
  className = 'ua-meter-fill',
  duration = 850,
}: AnimatedBarProps) {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0))
  const [width, setWidth] = useState<number>(() =>
    getPrefersReducedMotion() ? clamped : 0,
  )

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setWidth(clamped)
    })
    return () => window.cancelAnimationFrame(raf)
  }, [clamped])

  return (
    <div
      className={className}
      style={{
        width: `${width}%`,
        transition: getPrefersReducedMotion()
          ? 'none'
          : `width ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`,
      }}
    />
  )
}

import { useEffect, useRef, useState } from 'react'
import { formatNumber } from '@/lib/format'

export interface AnimatedNumberProps {
  value: number
  duration?: number
  decimals?: number
  prefix?: string
  suffix?: string
  className?: string
  formatter?: (value: number) => string
}

function easeOutCubic(progress: number): number {
  return 1 - Math.pow(1 - progress, 3)
}

function getPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Counts smoothly from 0 (on mount) or the previous value up/down to the target number.
 */
export function AnimatedNumber({
  value,
  duration = 850,
  decimals = 0,
  prefix = '',
  suffix = '',
  className,
  formatter,
}: AnimatedNumberProps) {
  const safeTarget = Number.isFinite(value) ? value : 0
  const [display, setDisplay] = useState<number>(() =>
    getPrefersReducedMotion() ? safeTarget : 0,
  )
  const currentRef = useRef<number>(getPrefersReducedMotion() ? safeTarget : 0)

  useEffect(() => {
    if (getPrefersReducedMotion()) {
      const raf = window.requestAnimationFrame(() => {
        currentRef.current = safeTarget
        setDisplay(safeTarget)
      })
      return () => window.cancelAnimationFrame(raf)
    }

    const startVal = currentRef.current
    const delta = safeTarget - startVal
    if (delta === 0) return

    let frameId = 0
    let startTime: number | null = null

    const step = (timestamp: number) => {
      if (startTime === null) startTime = timestamp
      const elapsed = timestamp - startTime
      const progress = Math.min(1, elapsed / duration)
      const eased = easeOutCubic(progress)
      const nextVal = startVal + delta * eased

      if (progress < 1) {
        currentRef.current = nextVal
        setDisplay(nextVal)
        frameId = window.requestAnimationFrame(step)
      } else {
        currentRef.current = safeTarget
        setDisplay(safeTarget)
      }
    }

    frameId = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frameId)
  }, [safeTarget, duration])

  const formatted = formatter
    ? formatter(display)
    : decimals > 0
      ? display.toFixed(decimals)
      : formatNumber(Math.round(display))

  return (
    <span className={className} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}

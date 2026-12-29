import type { ReactNode } from 'react'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info'

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone
  dot?: boolean
}

export function Badge({ children, tone = 'neutral', dot = false }: BadgeProps) {
  return (
    <span className={`badge badge-${tone}`}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  )
}

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  ADMIN: 'accent',
  USER: 'neutral',
  ACTIVE: 'success',
  ONLINE: 'success',
  APPROVED: 'success',
  PAID: 'success',
  COMPLETED: 'success',
  CLAIMED: 'success',
  WON: 'success',
  ADOPTED: 'success',
  VERIFIED: 'success',
  PENDING: 'warning',
  UNDER_REVIEW: 'info',
  PROCESSING: 'info',
  OPEN: 'info',
  UNCLAIMED: 'info',
  NEW: 'info',
  HOT: 'danger',
  VIP: 'warning',
  REJECTED: 'danger',
  FAILED: 'danger',
  EXPIRED: 'neutral',
  CANCELLED: 'neutral',
  LOST: 'danger',
  INACTIVE: 'neutral',
  OFFLINE: 'neutral',
  CREDIT: 'success',
  DEBIT: 'danger',
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = STATUS_TONE_MAP[status] ?? 'neutral'
  return (
    <Badge tone={tone} dot>
      {label ?? status.replace(/_/g, ' ')}
    </Badge>
  )
}

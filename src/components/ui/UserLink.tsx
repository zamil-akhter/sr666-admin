import { Link } from 'react-router-dom'
import { ROUTES } from '@/config/navigation'

interface UserLinkProps {
  userId?: string | null
  label: string
  className?: string
  subtle?: boolean
}

/**
 * Clickable user name/identifier linking directly to the 360-degree user detail page.
 */
export function UserLink({ userId, label, className = 'cell-primary', subtle = false }: UserLinkProps) {
  if (!userId) {
    return <span className={className}>{label}</span>
  }

  return (
    <Link
      to={`${ROUTES.USERS}/${encodeURIComponent(userId)}`}
      className={className}
      onClick={(e) => e.stopPropagation()}
      style={{
        color: subtle ? 'var(--text-secondary)' : 'var(--accent)',
        textDecoration: 'none',
        fontWeight: subtle ? 500 : 600,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.textDecoration = 'underline'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.textDecoration = 'none'
      }}
    >
      {label}
    </Link>
  )
}

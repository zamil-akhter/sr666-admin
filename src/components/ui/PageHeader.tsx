import type { ReactNode } from 'react'
import { Badge } from './Badge'

interface PageHeaderProps {
  title: string
  subtitle?: string
  mode?: 'live' | 'preview'
  actions?: ReactNode
}

export function PageHeader({ title, subtitle, mode, actions }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div>
        <div className="page-title-row">
          <h1 className="page-title">{title}</h1>
          {mode === 'live' && (
            <Badge tone="success" dot>
              Live API
            </Badge>
          )}
          {mode === 'preview' && (
            <Badge tone="info" dot>
              Preview data · API pending
            </Badge>
          )}
        </div>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}

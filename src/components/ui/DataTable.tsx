import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'

export interface TableColumn<T> {
  key: string
  header: string
  align?: 'left' | 'right' | 'center'
  width?: string
  render: (row: T) => ReactNode
}

interface DataTableProps<T> {
  columns: TableColumn<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  onRowClick?: (row: T) => void
  getRowClassName?: (row: T, index: number) => string | undefined
  striped?: boolean
  footer?: ReactNode
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter criteria.',
  onRowClick,
  getRowClassName,
  striped = false,
  footer,
}: DataTableProps<T>) {
  return (
    <>
      <div className="table-wrap">
        <table className={striped ? 'data-table data-table--striped' : 'data-table'}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={{ textAlign: col.align ?? 'left', width: col.width }}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      <div className="skeleton-bar" style={{ width: col.key === 'actions' ? '70px' : '82%' }} />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <div className="empty-state">
                    <Inbox size={32} strokeWidth={1.5} />
                    <div className="empty-state-title">{emptyTitle}</div>
                    <div>{emptyDescription}</div>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row, index) => {
                const classes = [
                  onRowClick ? 'clickable' : '',
                  getRowClassName?.(row, index) ?? '',
                ]
                  .filter(Boolean)
                  .join(' ')
                return (
                <tr
                  key={getRowKey(row)}
                  className={classes || undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                >
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align ?? 'left' }}>
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      {footer && <div className="table-footer">{footer}</div>}
    </>
  )
}

import { useState } from 'react'
import { Download } from 'lucide-react'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { exportToCsv, formatCurrency, formatDateTime } from '@/lib/format'
import { TransactionType } from '@/types/enums'
import type { TransactionItem } from '@/types/models'

export function TransactionsPage() {
  const { transactions } = useAdminData()
  const [typeFilter, setTypeFilter] = useState<TransactionType | ''>('')

  const filtered = typeFilter ? transactions.filter((t) => t.type === typeFilter) : transactions

  const handleExport = () => {
    exportToCsv(
      'sr666-transactions.csv',
      ['Reference', 'User', 'Type', 'Direction', 'Amount', 'Before', 'After', 'Status', 'Remark', 'CreatedAt'],
      filtered.map((t) => [t.referenceId, t.userLabel, t.type, t.direction, t.amount, t.balanceBefore, t.balanceAfter, t.status, t.remark, t.createdAt]),
    )
  }

  const columns: TableColumn<TransactionItem>[] = [
    { key: 'ref', header: 'Reference', render: (t) => <span className="mono cell-primary">{t.referenceId}</span> },
    { key: 'user', header: 'User', render: (t) => <UserLink userId={t.userId} label={t.userLabel} /> },
    { key: 'type', header: 'Type', render: (t) => <Badge tone="neutral">{t.type}</Badge> },
    { key: 'dir', header: 'Direction', render: (t) => <StatusBadge status={t.direction} /> },
    {
      key: 'amount',
      header: 'Amount',
      render: (t) => (
        <strong className={t.direction === 'CREDIT' ? 'text-success' : 'text-danger'}>
          {t.direction === 'CREDIT' ? '+' : '-'}
          {formatCurrency(t.amount)}
        </strong>
      ),
    },
    { key: 'balance', header: 'Before → After', render: (t) => `${formatCurrency(t.balanceBefore)} → ${formatCurrency(t.balanceAfter)}` },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    { key: 'remark', header: 'Remark', render: (t) => <span className="text-secondary">{t.remark || '—'}</span> },
    { key: 'date', header: 'Time', render: (t) => <span className="text-secondary">{formatDateTime(t.createdAt)}</span> },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Transactions Ledger"
        subtitle="Immutable double-entry ledger — strictly read-only."
        mode="preview"
        actions={
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={15} /> Export CSV
          </button>
        }
      />
      <section className="card">
        <div className="toolbar">
          <select className="select toolbar-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as TransactionType | '')}>
            <option value="">All types</option>
            {Object.values(TransactionType).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(t) => t.id} />
      </section>
    </div>
  )
}

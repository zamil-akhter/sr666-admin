import { useState } from 'react'
import { Download } from 'lucide-react'
import { StatusBadge } from '@/components/ui/Badge'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { exportToCsv, formatCurrency, formatDateTime } from '@/lib/format'
import { GameBetStatus } from '@/types/enums'
import type { GameBetItem } from '@/types/models'

export function GameBetsPage() {
  const { gameBets } = useAdminData()
  const [statusFilter, setStatusFilter] = useState<GameBetStatus | ''>('')

  const filtered = statusFilter ? gameBets.filter((b) => b.status === statusFilter) : gameBets

  const handleExport = () => {
    exportToCsv(
      'sr666-game-bets.csv',
      ['RoundId', 'User', 'Game', 'Bet', 'ValidBet', 'Win', 'NetProfit', 'Status', 'CreatedAt'],
      filtered.map((b) => [b.roundId, b.userLabel, b.gameTitle, b.betAmount, b.validBetAmount, b.winAmount, b.netProfit, b.status, b.createdAt]),
    )
  }

  const columns: TableColumn<GameBetItem>[] = [
    { key: 'round', header: 'Round ID', render: (b) => <span className="mono cell-primary">{b.roundId}</span> },
    { key: 'user', header: 'User', render: (b) => <UserLink userId={b.userId} label={b.userLabel} /> },
    { key: 'game', header: 'Game', render: (b) => b.gameTitle },
    { key: 'bet', header: 'Bet / Valid', render: (b) => `${formatCurrency(b.betAmount)} / ${formatCurrency(b.validBetAmount)}` },
    { key: 'win', header: 'Win', render: (b) => formatCurrency(b.winAmount) },
    {
      key: 'profit',
      header: 'Net Profit',
      render: (b) => (
        <strong className={b.netProfit > 0 ? 'text-success' : b.netProfit < 0 ? 'text-danger' : 'text-muted'}>
          {b.netProfit > 0 ? '+' : ''}
          {formatCurrency(b.netProfit)}
        </strong>
      ),
    },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
    { key: 'date', header: 'Created', render: (b) => <span className="text-secondary">{formatDateTime(b.createdAt)}</span> },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Game Bets"
        subtitle="Read-only audit log of user wagers and round settlements."
        mode="preview"
        actions={
          <button type="button" className="btn btn-secondary" onClick={handleExport}>
            <Download size={15} /> Export CSV
          </button>
        }
      />
      <section className="card">
        <div className="toolbar">
          <select className="select toolbar-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as GameBetStatus | '')}>
            <option value="">All statuses</option>
            {Object.values(GameBetStatus).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(b) => b.id} />
      </section>
    </div>
  )
}

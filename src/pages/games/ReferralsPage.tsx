import { Badge } from '@/components/ui/Badge'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateShort } from '@/lib/format'
import type { ReferralItem } from '@/types/models'

export function ReferralsPage() {
  const { referrals } = useAdminData()

  const columns: TableColumn<ReferralItem>[] = [
    { key: 'inviter', header: 'Inviter', render: (r) => <UserLink userId={r.inviterId} label={r.inviterLabel} /> },
    { key: 'invitee', header: 'Invitee', render: (r) => <UserLink userId={r.inviteeId} label={r.inviteeLabel} subtle /> },
    { key: 'code', header: 'Invite Code', render: (r) => <span className="mono">{r.inviteCodeUsed}</span> },
    { key: 'tier', header: 'Tier', render: (r) => <Badge tone="info">Tier {r.tierLevel}</Badge> },
    { key: 'deposit', header: 'Subordinate Deposit', render: (r) => formatCurrency(r.totalSubordinateDeposit) },
    { key: 'bet', header: 'Subordinate Bet', render: (r) => formatCurrency(r.totalSubordinateBet) },
    { key: 'commission', header: 'Commission', render: (r) => <strong className="text-success">{formatCurrency(r.commissionEarned)}</strong> },
    { key: 'date', header: 'Joined', render: (r) => <span className="text-secondary">{formatDateShort(r.createdAt)}</span> },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="Referrals" subtitle="Read-only inviter/invitee hierarchy and commission performance." mode="preview" />
      <section className="card">
        <DataTable columns={columns} rows={referrals} getRowKey={(r) => r.id} />
      </section>
    </div>
  )
}

import { Badge, StatusBadge } from '@/components/ui/Badge'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatDateTime } from '@/lib/format'
import type { OtpLogItem } from '@/types/models'

export function OtpLogsPage() {
  const { otpLogs } = useAdminData()

  const columns: TableColumn<OtpLogItem>[] = [
    { key: 'target', header: 'Target (Masked)', render: (o) => <span className="mono cell-primary">{o.target}</span> },
    { key: 'channel', header: 'Channel', render: (o) => <Badge tone="neutral">{o.channel}</Badge> },
    { key: 'purpose', header: 'Purpose', render: (o) => <Badge tone="info">{o.purpose}</Badge> },
    { key: 'attempts', header: 'Attempts', render: (o) => <strong>{o.attempts}</strong> },
    {
      key: 'status',
      header: 'Status',
      render: (o) => (
        <StatusBadge
          status={o.verifiedAt ? 'VERIFIED' : new Date(o.expiresAt).getTime() < Date.now() ? 'EXPIRED' : 'PENDING'}
          label={o.verifiedAt ? 'Verified' : new Date(o.expiresAt).getTime() < Date.now() ? 'Expired' : 'Active'}
        />
      ),
    },
    { key: 'ip', header: 'IP Address', render: (o) => <span className="mono text-secondary">{o.ipAddress || '—'}</span> },
    { key: 'expires', header: 'Expires At', render: (o) => <span className="text-secondary">{formatDateTime(o.expiresAt)}</span> },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="OTP Logs" subtitle="Read-only delivery & expiry diagnostics. Raw OTP codes are intentionally masked." mode="preview" />
      <div className="notice-banner warning">Security policy: Raw OTP verification codes are never displayed in the admin console.</div>
      <section className="card">
        <DataTable columns={columns} rows={otpLogs} getRowKey={(o) => o.id} />
      </section>
    </div>
  )
}

import { useState } from 'react'
import { toast } from 'react-toastify'
import { StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { PromoClaimStatus } from '@/types/enums'
import type { PromoClaimItem } from '@/types/models'

type TabVal = 'ALL' | PromoClaimStatus

export function PromoClaimsPage() {
  const { promoClaims, setPromoClaims, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>('ALL')

  const filtered = tab === 'ALL' ? promoClaims : promoClaims.filter((c) => c.status === tab)

  const columns: TableColumn<PromoClaimItem>[] = [
    { key: 'user', header: 'User', render: (c) => <UserLink userId={c.userId} label={c.userLabel} /> },
    { key: 'promo', header: 'Promotion', render: (c) => c.promotionTitle },
    { key: 'amount', header: 'Amount', render: (c) => <strong>{formatCurrency(c.amount)}</strong> },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    { key: 'claimedAt', header: 'Claimed At', render: (c) => <span className="text-secondary">{formatDateTime(c.claimedAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) =>
        c.status === PromoClaimStatus.UNCLAIMED ? (
          <button
            type="button"
            className="btn btn-danger-soft btn-sm"
            onClick={() => {
              setPromoClaims((prev) => prev.map((x) => (x.id === c.id ? { ...x, status: PromoClaimStatus.EXPIRED } : x)))
              recordAudit({ action: 'PROMO_CLAIM_EXPIRED', targetType: 'PromoClaim', targetId: c.id, before: { status: c.status }, after: { status: PromoClaimStatus.EXPIRED } })
              toast.info('Claim marked expired')
            }}
          >
            Expire
          </button>
        ) : null,
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="Promo Claims" subtitle="Audit user promotion claims and expire overdue rewards." mode="preview" />
      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              { value: 'ALL', label: 'All', count: promoClaims.length },
              ...Object.values(PromoClaimStatus).map((s) => ({ value: s, label: s, count: promoClaims.filter((c) => c.status === s).length })),
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(c) => c.id} />
      </section>
    </div>
  )
}

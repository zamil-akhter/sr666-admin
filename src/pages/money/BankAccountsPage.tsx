import { useState } from 'react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { Switch, Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { formatDateShort } from '@/lib/format'
import type { BankAccountItem } from '@/types/models'

type TabVal = 'UNVERIFIED' | 'ALL'

export function BankAccountsPage() {
  const { bankAccounts, setBankAccounts, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>('UNVERIFIED')

  const filtered = tab === 'ALL' ? bankAccounts : bankAccounts.filter((b) => !b.isVerified)

  const columns: TableColumn<BankAccountItem>[] = [
    {
      key: 'user',
      header: 'User / Title',
      render: (b) => (
        <div>
          <div className="cell-primary">{b.accountTitle}</div>
          <div className="cell-secondary">
            <UserLink userId={b.userId} label={b.userLabel} subtle />
          </div>
        </div>
      ),
    },
    { key: 'method', header: 'Method', render: (b) => <Badge tone="neutral">{b.methodType}</Badge> },
    {
      key: 'account',
      header: 'Account Number',
      render: (b) => (
        <div>
          <div className="mono cell-primary">{b.accountNumber}</div>
          {b.bankName && (
            <div className="cell-secondary">
              {b.bankName} {b.ifscOrBranchCode ? `· ${b.ifscOrBranchCode}` : ''}
            </div>
          )}
        </div>
      ),
    },
    { key: 'created', header: 'Added', render: (b) => <span className="text-secondary">{formatDateShort(b.createdAt)}</span> },
    {
      key: 'verified',
      header: 'Verified',
      render: (b) => (
        <div className="row-flex">
          <Switch
            checked={b.isVerified}
            label={`Verify ${b.accountTitle}`}
            onChange={(next) => {
              setBankAccounts((prev) => prev.map((x) => (x.id === b.id ? { ...x, isVerified: next } : x)))
              recordAudit({ action: next ? 'BANK_VERIFIED' : 'BANK_UNVERIFIED', targetType: 'BankAccount', targetId: b.id, after: { isVerified: next } })
              toast.success(next ? 'Bank account verified' : 'Verification removed')
            }}
          />
          <Badge tone={b.isVerified ? 'success' : 'warning'}>{b.isVerified ? 'Verified' : 'Pending'}</Badge>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="Bank Accounts" subtitle="Verify user withdrawal destinations before payout approval." mode="preview" />
      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              { value: 'UNVERIFIED', label: 'Unverified', count: bankAccounts.filter((b) => !b.isVerified).length },
              { value: 'ALL', label: 'All Accounts', count: bankAccounts.length },
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(b) => b.id} />
      </section>
    </div>
  )
}

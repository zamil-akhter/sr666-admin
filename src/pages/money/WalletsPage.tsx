import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { TransactionDirection } from '@/types/enums'
import type { WalletItem } from '@/types/models'

export function WalletsPage() {
  const { wallets, adjustWallet } = useAdminData()
  const [target, setTarget] = useState<WalletItem | null>(null)
  const [direction, setDirection] = useState<TransactionDirection>(TransactionDirection.CREDIT)
  const [amount, setAmount] = useState('')
  const [remark, setRemark] = useState('')

  const submitAdjustment = () => {
    if (!target) return
    const num = Number(amount)
    if (!num || num <= 0) {
      toast.error('Enter a valid positive amount.')
      return
    }
    if (!remark.trim()) {
      toast.error('Audit remark is mandatory for wallet adjustments.')
      return
    }
    adjustWallet(target.id, direction, num, remark.trim())
    setTarget(null)
    setAmount('')
    setRemark('')
    toast.success('Wallet adjusted & ledger ADJUSTMENT entry recorded')
  }

  const columns: TableColumn<WalletItem>[] = [
    { key: 'user', header: 'User', render: (w) => <UserLink userId={w.userId} label={w.userLabel} /> },
    { key: 'currency', header: 'Currency', render: (w) => <Badge tone="neutral">{w.currency}</Badge> },
    { key: 'available', header: 'Available', render: (w) => <strong className="text-success">{formatCurrency(w.availableBalance, w.currency)}</strong> },
    { key: 'bonus', header: 'Bonus / Locked', render: (w) => `${formatCurrency(w.bonusBalance, w.currency)} / ${formatCurrency(w.lockedBalance, w.currency)}` },
    { key: 'wager', header: 'Wagering', render: (w) => `${formatCurrency(w.wageringCompleted, w.currency)} / ${formatCurrency(w.wageringRequired, w.currency)}` },
    { key: 'totals', header: 'Total In / Out', render: (w) => `${formatCurrency(w.totalDeposited, w.currency)} / ${formatCurrency(w.totalWithdrawn, w.currency)}` },
    { key: 'updated', header: 'Updated', render: (w) => <span className="text-secondary">{formatDateTime(w.updatedAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (w) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setTarget(w)
            setDirection(TransactionDirection.CREDIT)
            setAmount('')
            setRemark('')
          }}
        >
          <SlidersHorizontal size={14} /> Adjust
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="Wallets" subtitle="Inspect balances and perform audited manual CREDIT / DEBIT adjustments." mode="preview" />
      <div className="notice-banner">
        Every manual adjustment automatically creates an immutable <code>ADJUSTMENT</code> entry in Transactions and an Audit Log record.
      </div>
      <section className="card">
        <DataTable columns={columns} rows={wallets} getRowKey={(w) => w.id} />
      </section>

      <Modal
        open={Boolean(target)}
        title="Manual Wallet Adjustment"
        subtitle={target ? `${target.userLabel} · Current ${formatCurrency(target.availableBalance, target.currency)}` : ''}
        onClose={() => setTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setTarget(null)}>
              Cancel
            </button>
            <button type="button" className={`btn ${direction === TransactionDirection.DEBIT ? 'btn-danger' : 'btn-primary'}`} onClick={submitAdjustment}>
              Apply {direction}
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Direction</span>
              <select className="select" value={direction} onChange={(e) => setDirection(e.target.value as TransactionDirection)}>
                <option value={TransactionDirection.CREDIT}>CREDIT (+ Add funds)</option>
                <option value={TransactionDirection.DEBIT}>DEBIT (- Deduct funds)</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Amount*</span>
              <input className="input" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
          </div>
          <label className="field">
            <span className="field-label">Mandatory Audit Remark*</span>
            <textarea className="textarea" placeholder="Explain why this manual balance adjustment is required..." value={remark} onChange={(e) => setRemark(e.target.value)} />
          </label>
        </div>
      </Modal>
    </div>
  )
}

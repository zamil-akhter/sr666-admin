import { useState } from 'react'
import { CheckCircle2, Send, XCircle } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { WithdrawalStatus } from '@/types/enums'
import type { WithdrawalItem } from '@/types/models'

type TabVal = 'QUEUE' | WithdrawalStatus | 'ALL'

export function WithdrawalsPage() {
  const { withdrawals, setWithdrawals, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>('QUEUE')
  const [paidTarget, setPaidTarget] = useState<WithdrawalItem | null>(null)
  const [payoutRef, setPayoutRef] = useState('')
  const [rejectTarget, setRejectTarget] = useState<WithdrawalItem | null>(null)

  const filtered =
    tab === 'ALL'
      ? withdrawals
      : tab === 'QUEUE'
        ? withdrawals.filter((w) => w.status === WithdrawalStatus.PENDING || w.status === WithdrawalStatus.UNDER_REVIEW || w.status === WithdrawalStatus.APPROVED)
        : withdrawals.filter((w) => w.status === tab)

  const approve = (w: WithdrawalItem) => {
    setWithdrawals((prev) => prev.map((x) => (x.id === w.id ? { ...x, status: WithdrawalStatus.APPROVED, reviewedBy: 'Admin', reviewedAt: new Date().toISOString() } : x)))
    recordAudit({ action: 'WITHDRAWAL_APPROVED', targetType: 'Withdrawal', targetId: w.id, before: { status: w.status }, after: { status: WithdrawalStatus.APPROVED } })
    toast.success('Withdrawal approved — ready to mark paid')
  }

  const markPaid = () => {
    if (!paidTarget || !payoutRef.trim()) {
      toast.error('Payout reference is required.')
      return
    }
    setWithdrawals((prev) =>
      prev.map((x) => (x.id === paidTarget.id ? { ...x, status: WithdrawalStatus.PAID, payoutRef: payoutRef.trim(), reviewedBy: 'Admin', reviewedAt: new Date().toISOString() } : x)),
    )
    recordAudit({ action: 'WITHDRAWAL_PAID', targetType: 'Withdrawal', targetId: paidTarget.id, before: { status: paidTarget.status }, after: { status: WithdrawalStatus.PAID, payoutRef: payoutRef.trim() } })
    setPaidTarget(null)
    setPayoutRef('')
    toast.success('Withdrawal marked PAID')
  }

  const columns: TableColumn<WithdrawalItem>[] = [
    {
      key: 'order',
      header: 'Order / User',
      render: (w) => (
        <div>
          <UserLink userId={w.userId} label={w.userLabel} />
          <div className="cell-secondary mono">{w.orderNo}</div>
        </div>
      ),
    },
    {
      key: 'bank',
      header: 'Destination Bank',
      render: (w) => (
        <div>
          <div className="cell-primary">{w.bankSummary}</div>
          <div style={{ marginTop: 3 }}>
            <Badge tone={w.bankVerified ? 'success' : 'warning'}>{w.bankVerified ? 'Verified Bank' : 'Unverified Bank'}</Badge>
          </div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount / Net',
      render: (w) => (
        <div>
          <div className="cell-primary">{formatCurrency(w.netAmount)}</div>
          <div className="cell-secondary">
            Req {formatCurrency(w.amount)} · Fee {formatCurrency(w.fee)}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (w) => (
        <div>
          <StatusBadge status={w.status} />
          {w.payoutRef && <div className="cell-secondary mono">Ref: {w.payoutRef}</div>}
          {w.rejectionReason && <div className="cell-secondary text-danger">{w.rejectionReason}</div>}
        </div>
      ),
    },
    { key: 'createdAt', header: 'Requested', render: (w) => <span className="text-secondary">{formatDateTime(w.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (w) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          {(w.status === WithdrawalStatus.PENDING || w.status === WithdrawalStatus.UNDER_REVIEW) && (
            <>
              <button type="button" className="btn btn-success-soft btn-sm" onClick={() => approve(w)}>
                <CheckCircle2 size={14} /> Approve
              </button>
              <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => setRejectTarget(w)}>
                <XCircle size={14} /> Reject
              </button>
            </>
          )}
          {w.status === WithdrawalStatus.APPROVED && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setPaidTarget(w)
                setPayoutRef('')
              }}
            >
              <Send size={14} /> Mark Paid
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="Withdrawals Queue" subtitle="Review destination bank verification, approve requests, and record payout references." mode="preview" />
      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              {
                value: 'QUEUE',
                label: 'Action Queue',
                count: withdrawals.filter((w) => w.status === WithdrawalStatus.PENDING || w.status === WithdrawalStatus.UNDER_REVIEW || w.status === WithdrawalStatus.APPROVED).length,
              },
              { value: WithdrawalStatus.PAID, label: 'Paid', count: withdrawals.filter((w) => w.status === WithdrawalStatus.PAID).length },
              { value: WithdrawalStatus.REJECTED, label: 'Rejected', count: withdrawals.filter((w) => w.status === WithdrawalStatus.REJECTED).length },
              { value: 'ALL', label: 'All', count: withdrawals.length },
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(w) => w.id} />
      </section>

      <Modal
        open={Boolean(paidTarget)}
        title="Record Payout Reference"
        subtitle={paidTarget ? `${paidTarget.orderNo} · Net ${formatCurrency(paidTarget.netAmount)}` : ''}
        onClose={() => setPaidTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setPaidTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" disabled={!payoutRef.trim()} onClick={markPaid}>
              Confirm Paid
            </button>
          </>
        }
      >
        <label className="field">
          <span className="field-label">
            Bank / Gateway Payout Reference<span className="field-required">*</span>
          </span>
          <input className="input mono" placeholder="e.g. TXN-MZN-99301" value={payoutRef} onChange={(e) => setPayoutRef(e.target.value)} />
        </label>
      </Modal>

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Reject withdrawal?"
        description={rejectTarget ? `Reject ${rejectTarget.orderNo} for ${rejectTarget.userLabel}? Funds should be returned to wallet.` : ''}
        confirmLabel="Reject Withdrawal"
        tone="danger"
        reasonLabel="Rejection reason"
        reasonRequired
        onCancel={() => setRejectTarget(null)}
        onConfirm={(reason) => {
          if (!rejectTarget) return
          setWithdrawals((prev) =>
            prev.map((x) => (x.id === rejectTarget.id ? { ...x, status: WithdrawalStatus.REJECTED, rejectionReason: reason, reviewedBy: 'Admin', reviewedAt: new Date().toISOString() } : x)),
          )
          recordAudit({ action: 'WITHDRAWAL_REJECTED', targetType: 'Withdrawal', targetId: rejectTarget.id, before: { status: rejectTarget.status }, after: { status: WithdrawalStatus.REJECTED, rejectionReason: reason } })
          setRejectTarget(null)
          toast.info('Withdrawal rejected')
        }}
      />
    </div>
  )
}

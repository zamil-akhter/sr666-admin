import { useState } from 'react'
import { CheckCircle2, Eye, XCircle } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ImagePreviewModal } from '@/components/ui/ImagePreviewModal'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { DepositStatus } from '@/types/enums'
import type { DepositItem } from '@/types/models'

type TabVal = 'ALL' | DepositStatus

export function DepositsPage() {
  const { deposits, setDeposits, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>(DepositStatus.PENDING)
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [approveTarget, setApproveTarget] = useState<DepositItem | null>(null)
  const [bonusInput, setBonusInput] = useState('0')
  const [rejectTarget, setRejectTarget] = useState<DepositItem | null>(null)

  const filtered = tab === 'ALL' ? deposits : deposits.filter((d) => d.status === tab)

  const openApprove = (d: DepositItem) => {
    setApproveTarget(d)
    setBonusInput(String(d.bonusAmount ?? 0))
  }

  const confirmApprove = () => {
    if (!approveTarget) return
    const bonus = Math.max(0, Number(bonusInput) || 0)
    setDeposits((prev) =>
      prev.map((d) =>
        d.id === approveTarget.id
          ? { ...d, status: DepositStatus.APPROVED, bonusAmount: bonus, reviewedBy: 'Admin', reviewedAt: new Date().toISOString() }
          : d,
      ),
    )
    recordAudit({
      action: 'DEPOSIT_APPROVED',
      targetType: 'Deposit',
      targetId: approveTarget.id,
      before: { status: approveTarget.status, bonusAmount: approveTarget.bonusAmount },
      after: { status: DepositStatus.APPROVED, bonusAmount: bonus },
    })
    setApproveTarget(null)
    toast.success('Deposit approved')
  }

  const columns: TableColumn<DepositItem>[] = [
    {
      key: 'order',
      header: 'Order / User',
      render: (d) => (
        <div>
          <UserLink userId={d.userId} label={d.userLabel} />
          <div className="cell-secondary mono">{d.orderNo}</div>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (d) => (
        <div>
          <div className="cell-primary">{formatCurrency(d.amount)}</div>
          {d.bonusAmount > 0 && <div className="cell-secondary text-success">+{formatCurrency(d.bonusAmount)} bonus</div>}
        </div>
      ),
    },
    {
      key: 'method',
      header: 'Method',
      render: (d) => (
        <div>
          <Badge tone="neutral">{d.paymentMethod}</Badge>
          {d.gatewayOrderId && <div className="cell-secondary mono">{d.gatewayOrderId}</div>}
        </div>
      ),
    },
    {
      key: 'proof',
      header: 'Proof',
      render: (d) =>
        d.proofImageUrl ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setProofUrl(d.proofImageUrl ?? null)}>
            <Eye size={14} /> View
          </button>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <div>
          <StatusBadge status={d.status} />
          {d.rejectionReason && <div className="cell-secondary text-danger">{d.rejectionReason}</div>}
        </div>
      ),
    },
    { key: 'createdAt', header: 'Created', render: (d) => <span className="text-secondary">{formatDateTime(d.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (d) =>
        d.status === DepositStatus.PENDING ? (
          <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-success-soft btn-sm" onClick={() => openApprove(d)}>
              <CheckCircle2 size={14} /> Approve
            </button>
            <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => setRejectTarget(d)}>
              <XCircle size={14} /> Reject
            </button>
          </div>
        ) : (
          <span className="cell-secondary">{d.reviewedBy ? `By ${d.reviewedBy}` : '—'}</span>
        ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="Deposits Queue" subtitle="Verify payment proofs, adjust bonus amount, and approve or reject deposits." mode="preview" />
      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              { value: DepositStatus.PENDING, label: 'Pending', count: deposits.filter((d) => d.status === DepositStatus.PENDING).length },
              { value: DepositStatus.APPROVED, label: 'Approved', count: deposits.filter((d) => d.status === DepositStatus.APPROVED).length },
              { value: DepositStatus.REJECTED, label: 'Rejected', count: deposits.filter((d) => d.status === DepositStatus.REJECTED).length },
              { value: 'ALL', label: 'All', count: deposits.length },
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(d) => d.id} />
      </section>

      <ImagePreviewModal open={Boolean(proofUrl)} src={proofUrl} title="Deposit Payment Proof" onClose={() => setProofUrl(null)} />

      <Modal
        open={Boolean(approveTarget)}
        title="Approve Deposit"
        subtitle={approveTarget ? `${approveTarget.orderNo} · ${approveTarget.userLabel}` : ''}
        onClose={() => setApproveTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setApproveTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={confirmApprove}>
              Confirm Approval
            </button>
          </>
        }
      >
        {approveTarget && (
          <div className="stack-md">
            <div className="info-grid">
              <div className="info-item">
                <div className="info-label">Deposit Amount</div>
                <div className="info-value">{formatCurrency(approveTarget.amount)}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Method</div>
                <div className="info-value">{approveTarget.paymentMethod}</div>
              </div>
            </div>
            <label className="field">
              <span className="field-label">Bonus Amount to Credit (optional)</span>
              <input className="input" type="number" min={0} value={bonusInput} onChange={(e) => setBonusInput(e.target.value)} />
            </label>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title="Reject deposit request?"
        description={rejectTarget ? `Reject ${rejectTarget.orderNo} (${formatCurrency(rejectTarget.amount)}) for ${rejectTarget.userLabel}.` : ''}
        confirmLabel="Reject Deposit"
        tone="danger"
        reasonLabel="Rejection reason"
        reasonPlaceholder="e.g. Receipt UTR does not match bank statement"
        reasonRequired
        onCancel={() => setRejectTarget(null)}
        onConfirm={(reason) => {
          if (!rejectTarget) return
          setDeposits((prev) =>
            prev.map((d) =>
              d.id === rejectTarget.id ? { ...d, status: DepositStatus.REJECTED, rejectionReason: reason, reviewedBy: 'Admin', reviewedAt: new Date().toISOString() } : d,
            ),
          )
          recordAudit({
            action: 'DEPOSIT_REJECTED',
            targetType: 'Deposit',
            targetId: rejectTarget.id,
            before: { status: rejectTarget.status },
            after: { status: DepositStatus.REJECTED, rejectionReason: reason },
          })
          setRejectTarget(null)
          toast.info('Deposit rejected')
        }}
      />
    </div>
  )
}

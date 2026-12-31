import { useState } from 'react'
import { Paperclip } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ImagePreviewModal } from '@/components/ui/ImagePreviewModal'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { FeedbackStatus } from '@/types/enums'
import type { RewardFeedbackItem } from '@/types/models'

type TabVal = 'ALL' | FeedbackStatus

export function FeedbacksPage() {
  const { feedbacks, setFeedbacks, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>(FeedbackStatus.PENDING)
  const [previewSrc, setPreviewSrc] = useState<string | null>(null)
  const [reviewTarget, setReviewTarget] = useState<RewardFeedbackItem | null>(null)
  const [status, setStatus] = useState<FeedbackStatus>(FeedbackStatus.ADOPTED)
  const [rewardAmount, setRewardAmount] = useState('0')
  const [adminNote, setAdminNote] = useState('')

  const filtered = tab === 'ALL' ? feedbacks : feedbacks.filter((f) => f.status === tab)

  const openReview = (f: RewardFeedbackItem) => {
    setReviewTarget(f)
    setStatus(f.status === FeedbackStatus.PENDING ? FeedbackStatus.ADOPTED : f.status)
    setRewardAmount(String(f.rewardAmount || 0))
    setAdminNote(f.adminNote ?? '')
  }

  const saveReview = () => {
    if (!reviewTarget) return
    const reward = status === FeedbackStatus.ADOPTED ? Math.max(0, Number(rewardAmount) || 0) : 0
    setFeedbacks((prev) =>
      prev.map((f) => (f.id === reviewTarget.id ? { ...f, status, rewardAmount: reward, adminNote: adminNote.trim(), reviewedBy: 'Admin' } : f)),
    )
    recordAudit({
      action: status === FeedbackStatus.ADOPTED ? 'FEEDBACK_ADOPTED' : 'FEEDBACK_REJECTED',
      targetType: 'RewardFeedback',
      targetId: reviewTarget.id,
      before: { status: reviewTarget.status, rewardAmount: reviewTarget.rewardAmount },
      after: { status, rewardAmount: reward, adminNote: adminNote.trim() },
    })
    setReviewTarget(null)
    toast.success('Feedback review saved')
  }

  const columns: TableColumn<RewardFeedbackItem>[] = [
    {
      key: 'content',
      header: 'Feedback',
      render: (f) => (
        <div style={{ maxWidth: 400 }}>
          <div className="row-flex">
            <span className="cell-primary">{f.userLabel}</span>
            <Badge tone="neutral">{f.type.replace(/_/g, ' ')}</Badge>
          </div>
          <div className="cell-secondary truncate">{f.content}</div>
        </div>
      ),
    },
    {
      key: 'attachments',
      header: 'Files',
      render: (f) =>
        f.attachments.length > 0 ? (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPreviewSrc(f.attachments[0].url)}>
            <Paperclip size={13} /> {f.attachments.length} file
          </button>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'reward',
      header: 'Reward',
      render: (f) => (f.rewardAmount > 0 ? <strong className="text-success">{formatCurrency(f.rewardAmount)}</strong> : '—'),
    },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge status={f.status} /> },
    { key: 'date', header: 'Submitted', render: (f) => <span className="text-secondary">{formatDateTime(f.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (f) => (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openReview(f)}>
          Review
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader title="Reward Feedbacks" subtitle="Evaluate user suggestions, inspect attachments, and assign reward bonuses." mode="preview" />
      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              { value: FeedbackStatus.PENDING, label: 'Pending', count: feedbacks.filter((f) => f.status === FeedbackStatus.PENDING).length },
              { value: FeedbackStatus.ADOPTED, label: 'Adopted', count: feedbacks.filter((f) => f.status === FeedbackStatus.ADOPTED).length },
              { value: FeedbackStatus.REJECTED, label: 'Rejected', count: feedbacks.filter((f) => f.status === FeedbackStatus.REJECTED).length },
              { value: 'ALL', label: 'All', count: feedbacks.length },
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(f) => f.id} />
      </section>

      <ImagePreviewModal open={Boolean(previewSrc)} src={previewSrc} title="Feedback Attachment" onClose={() => setPreviewSrc(null)} />

      <Modal
        open={Boolean(reviewTarget)}
        title="Review Feedback"
        subtitle={reviewTarget ? `${reviewTarget.userLabel} · ${reviewTarget.type.replace(/_/g, ' ')}` : ''}
        onClose={() => setReviewTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setReviewTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={saveReview}>
              Save Review
            </button>
          </>
        }
      >
        {reviewTarget && (
          <div className="stack-md">
            <div className="info-item">
              <div className="info-label">User Submission</div>
              <div className="info-value">{reviewTarget.content}</div>
            </div>
            <div className="grid-2">
              <label className="field">
                <span className="field-label">Decision</span>
                <select className="select" value={status} onChange={(e) => setStatus(e.target.value as FeedbackStatus)}>
                  <option value={FeedbackStatus.ADOPTED}>ADOPTED (Grant reward)</option>
                  <option value={FeedbackStatus.REJECTED}>REJECTED</option>
                  <option value={FeedbackStatus.PENDING}>PENDING</option>
                </select>
              </label>
              <label className="field">
                <span className="field-label">Reward Amount</span>
                <input
                  className="input"
                  type="number"
                  min={0}
                  disabled={status !== FeedbackStatus.ADOPTED}
                  value={rewardAmount}
                  onChange={(e) => setRewardAmount(e.target.value)}
                />
              </label>
            </div>
            <label className="field">
              <span className="field-label">Admin Note</span>
              <textarea className="textarea" placeholder="Visible to internal team and optionally user..." value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
            </label>
          </div>
        )}
      </Modal>
    </div>
  )
}

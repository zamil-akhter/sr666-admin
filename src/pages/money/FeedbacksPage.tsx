import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Paperclip, RefreshCw, Search, ShieldAlert } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ImagePreviewModal } from '@/components/ui/ImagePreviewModal'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateTime, formatPhone, shortId } from '@/lib/format'
import { getAdminFeedbackByIdApi, getAdminFeedbacksApi, resolveAdminAssetUrl, reviewAdminFeedbackApi, type AdminFeedbackItem, type AdminFeedbackUserSummary } from '@/services/adminApi'
import { FeedbackAttachmentKind, FeedbackStatus, FeedbackType } from '@/types/enums'

type TabVal = 'ALL' | FeedbackStatus

function formatSummaryUser(user?: AdminFeedbackUserSummary, fallbackId?: string): string {
  if (user?.nickName) return user.nickName
  if (user?.accountId) return user.accountId
  if (user?.phoneNumber) return formatPhone(user.countryCode, user.phoneNumber)
  if (user?.email) return user.email
  return fallbackId ? shortId(fallbackId) : 'Unknown'
}

export function FeedbacksPage() {
  const { recordAudit } = useAdminData()
  const [items, setItems] = useState<AdminFeedbackItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [tab, setTab] = useState<TabVal>(FeedbackStatus.PENDING)
  const [typeFilter, setTypeFilter] = useState<FeedbackType | ''>('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [limit, setLimit] = useState(20)

  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasNextPage, setHasNextPage] = useState(false)

  const [previewSrc, setPreviewSrc] = useState<string | null>(null)
  const [reviewTarget, setReviewTarget] = useState<AdminFeedbackItem | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [savingReview, setSavingReview] = useState(false)
  const [status, setStatus] = useState<FeedbackStatus>(FeedbackStatus.ADOPTED)
  const [rewardAmount, setRewardAmount] = useState('0')
  const [adminNote, setAdminNote] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setCursorStack([null])
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const currentCursor = cursorStack[cursorStack.length - 1] ?? null

  const loadFeedbacks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getAdminFeedbacksApi({
        cursor: currentCursor,
        limit,
        status: tab === 'ALL' ? '' : tab,
        type: typeFilter,
        search: debouncedSearch,
      })
      setItems(res.items)
      setNextCursor(res.pagination.nextCursor)
      setHasNextPage(res.pagination.hasNextPage)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load feedbacks.'
      setError(msg)
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [currentCursor, limit, tab, typeFilter, debouncedSearch])

  useEffect(() => {
    let cancelled = false
    getAdminFeedbacksApi({
      cursor: currentCursor,
      limit,
      status: tab === 'ALL' ? '' : tab,
      type: typeFilter,
      search: debouncedSearch,
    })
      .then((res) => {
        if (cancelled) return
        setError(null)
        setItems(res.items)
        setNextCursor(res.pagination.nextCursor)
        setHasNextPage(res.pagination.hasNextPage)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : 'Failed to load feedbacks.'
        setError(msg)
        setItems([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [currentCursor, limit, tab, typeFilter, debouncedSearch])

  const openReview = async (row: AdminFeedbackItem) => {
    setLoadingDetail(true)
    try {
      const detail = await getAdminFeedbackByIdApi(row.id)
      setReviewTarget(detail)
      setStatus(detail.status === FeedbackStatus.PENDING ? FeedbackStatus.ADOPTED : detail.status)
      setRewardAmount(String(Number(detail.rewardAmount || 0)))
      setAdminNote(detail.adminNote ?? '')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load feedback detail.')
    } finally {
      setLoadingDetail(false)
    }
  }

  const saveReview = async () => {
    if (!reviewTarget || savingReview) return
    const nextReward = status === FeedbackStatus.ADOPTED ? Math.max(0, Number(rewardAmount) || 0) : 0
    setSavingReview(true)
    try {
      const updated = await reviewAdminFeedbackApi(reviewTarget.id, {
        status,
        rewardAmount: nextReward,
        adminNote: adminNote.trim(),
      })
      recordAudit({
        action: status === FeedbackStatus.ADOPTED ? 'FEEDBACK_ADOPTED' : status === FeedbackStatus.REJECTED ? 'FEEDBACK_REJECTED' : 'FEEDBACK_REVIEWED',
        targetType: 'RewardFeedback',
        targetId: updated.id,
        before: { status: reviewTarget.status, rewardAmount: reviewTarget.rewardAmount },
        after: { status: updated.status, rewardAmount: updated.rewardAmount, adminNote: updated.adminNote },
      })
      toast.success('Feedback review saved')
      setReviewTarget(null)
      await loadFeedbacks()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save feedback review.')
    } finally {
      setSavingReview(false)
    }
  }

  const columns: TableColumn<AdminFeedbackItem>[] = [
    {
      key: 'content',
      header: 'Feedback',
      render: (f) => (
        <div style={{ maxWidth: 420 }}>
          <div className="row-flex">
            <UserLink userId={f.userId} label={formatSummaryUser(f.user, f.userId)} />
            <Badge tone="neutral">{f.type.replace(/_/g, ' ')}</Badge>
          </div>
          <div className="cell-secondary truncate">{f.content}</div>
        </div>
      ),
    },
    {
      key: 'attachments',
      header: 'Files',
      render: (f) => {
        if (f.attachments.length === 0) return <span className="text-muted">—</span>
        const first = f.attachments[0]
        const url = resolveAdminAssetUrl(first.url)
        return first.kind === FeedbackAttachmentKind.IMAGE ? (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={(e) => {
              e.stopPropagation()
              setPreviewSrc(url)
            }}
          >
            <Paperclip size={13} /> {f.attachments.length} file{f.attachments.length === 1 ? '' : 's'}
          </button>
        ) : (
          <a href={url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" onClick={(e) => e.stopPropagation()}>
            <Paperclip size={13} /> {f.attachments.length} file{f.attachments.length === 1 ? '' : 's'}
          </a>
        )
      },
    },
    {
      key: 'reward',
      header: 'Reward',
      render: (f) => {
        const amt = Number(f.rewardAmount || 0)
        if (amt <= 0) return '—'
        return (
          <div>
            <strong className="text-success">{formatCurrency(amt)}</strong>
            {f.isRewardClaimed && <div className="cell-secondary">Claimed</div>}
          </div>
        )
      },
    },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge status={f.status} /> },
    { key: 'date', header: 'Submitted', render: (f) => <span className="text-secondary">{formatDateTime(f.createdAt)}</span> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (f) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={loadingDetail}
          onClick={(e) => {
            e.stopPropagation()
            void openReview(f)
          }}
        >
          {f.isRewardClaimed ? 'View' : 'Review'}
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Reward Feedbacks"
        subtitle="Connected directly to GET /admin/feedbacks with cursor pagination and filters."
        mode="live"
        actions={
          <button type="button" className="btn btn-secondary" onClick={() => void loadFeedbacks()} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      {error && (
        <div className="notice-banner danger">
          <ShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={(next) => {
              setTab(next)
              setCursorStack([null])
            }}
            items={[
              { value: FeedbackStatus.PENDING, label: 'Pending' },
              { value: FeedbackStatus.ADOPTED, label: 'Adopted' },
              { value: FeedbackStatus.REJECTED, label: 'Rejected' },
              { value: 'ALL', label: 'All' },
            ]}
          />
        </div>

        <div className="toolbar" style={{ borderRadius: 0 }}>
          <div className="toolbar-group" style={{ flex: 1 }}>
            <div className="input-with-icon toolbar-search">
              <Search size={15} />
              <input
                type="text"
                className="input"
                placeholder="Search feedback content or admin note..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select toolbar-select"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as FeedbackType | '')
                setCursorStack([null])
              }}
            >
              <option value="">All types</option>
              {Object.values(FeedbackType).map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <select
            className="select"
            style={{ width: 110 }}
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value))
              setCursorStack([null])
            }}
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>

        <DataTable
          columns={columns}
          rows={items}
          getRowKey={(f) => f.id}
          loading={loading}
          onRowClick={(f) => void openReview(f)}
          emptyTitle={error ? 'Could not load feedbacks' : 'No matching feedbacks'}
          emptyDescription={error ? 'Ensure sr666-backend is running and your admin token is valid.' : 'Try changing filters or search keywords.'}
          footer={
            <>
              <span>
                Page <strong>{cursorStack.length}</strong> · Showing {items.length} feedbacks
              </span>
              <div className="row-flex">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={cursorStack.length <= 1 || loading}
                  onClick={() => setCursorStack((prev) => prev.slice(0, -1))}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!hasNextPage || !nextCursor || loading}
                  onClick={() => {
                    if (nextCursor) setCursorStack((prev) => [...prev, nextCursor])
                  }}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </>
          }
        />
      </section>

      <ImagePreviewModal open={Boolean(previewSrc)} src={previewSrc} title="Feedback Attachment" onClose={() => setPreviewSrc(null)} />

      <Modal
        open={Boolean(reviewTarget)}
        title={reviewTarget?.isRewardClaimed ? 'Feedback Detail (Reward Claimed)' : 'Review Feedback'}
        subtitle={reviewTarget ? `${formatSummaryUser(reviewTarget.user, reviewTarget.userId)} · ${reviewTarget.type.replace(/_/g, ' ')}` : ''}
        size="lg"
        onClose={() => !savingReview && setReviewTarget(null)}
        footer={
          reviewTarget?.isRewardClaimed ? (
            <button type="button" className="btn btn-secondary" onClick={() => setReviewTarget(null)}>
              Close
            </button>
          ) : (
            <>
              <button type="button" className="btn btn-secondary" disabled={savingReview} onClick={() => setReviewTarget(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-primary" disabled={savingReview} onClick={() => void saveReview()}>
                {savingReview ? 'Saving...' : 'Save Review'}
              </button>
            </>
          )
        }
      >
        {reviewTarget && (
          <div className="stack-md">
            <div className="info-grid">
              <div className="info-item">
                <div className="info-label">Submitted By</div>
                <div className="info-value">
                  <UserLink userId={reviewTarget.userId} label={formatSummaryUser(reviewTarget.user, reviewTarget.userId)} />
                </div>
              </div>
              <div className="info-item">
                <div className="info-label">Submitted At</div>
                <div className="info-value">{formatDateTime(reviewTarget.createdAt)}</div>
              </div>
              {reviewTarget.reviewer && (
                <div className="info-item">
                  <div className="info-label">Last Reviewed By</div>
                  <div className="info-value">{formatSummaryUser(reviewTarget.reviewer, reviewTarget.reviewedBy)}</div>
                </div>
              )}
              {reviewTarget.isRewardClaimed && (
                <div className="info-item">
                  <div className="info-label">Claimed At</div>
                  <div className="info-value">{formatDateTime(reviewTarget.claimedAt)}</div>
                </div>
              )}
            </div>

            <div className="info-item">
              <div className="info-label">User Submission</div>
              <div className="info-value" style={{ whiteSpace: 'pre-wrap' }}>
                {reviewTarget.content}
              </div>
            </div>

            {reviewTarget.attachments.length > 0 && (
              <div className="stack-sm">
                <span className="field-label">Attachments ({reviewTarget.attachments.length})</span>
                <div className="row-flex" style={{ flexWrap: 'wrap' }}>
                  {reviewTarget.attachments.map((att) => {
                    const assetUrl = resolveAdminAssetUrl(att.url)
                    return att.kind === FeedbackAttachmentKind.IMAGE ? (
                      <button
                        key={att.url}
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ padding: 4, height: 'auto' }}
                        onClick={() => setPreviewSrc(assetUrl)}
                      >
                        <img src={assetUrl} alt={att.name} className="thumb" style={{ width: 64, height: 64 }} />
                      </button>
                    ) : (
                      <a key={att.url} href={assetUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                        <Paperclip size={13} /> MP4 · {att.name}
                      </a>
                    )
                  })}
                </div>
              </div>
            )}

            {reviewTarget.isRewardClaimed && (
              <div className="notice-banner warning">Reward has already been claimed by the user and cannot be modified.</div>
            )}

            <div className="grid-2">
              <label className="field">
                <span className="field-label">Decision</span>
                <select
                  className="select"
                  disabled={reviewTarget.isRewardClaimed}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as FeedbackStatus)}
                >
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
                  disabled={reviewTarget.isRewardClaimed || status !== FeedbackStatus.ADOPTED}
                  value={rewardAmount}
                  onChange={(e) => setRewardAmount(e.target.value)}
                />
              </label>
            </div>

            <label className="field">
              <span className="field-label">Admin Note</span>
              <textarea
                className="textarea"
                disabled={reviewTarget.isRewardClaimed}
                placeholder="Visible to internal team and the user in feedback details..."
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
              />
            </label>
          </div>
        )}
      </Modal>
    </div>
  )
}

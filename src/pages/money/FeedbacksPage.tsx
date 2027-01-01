import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Paperclip, RefreshCw, Search, ShieldAlert } from 'lucide-react'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ImagePreviewModal } from '@/components/ui/ImagePreviewModal'
import { PageHeader } from '@/components/ui/PageHeader'
import { formatCurrency, formatDateTime, shortId } from '@/lib/format'
import { getAdminFeedbacksApi, resolveAdminAssetUrl, type AdminFeedbackItem, type AdminFeedbackUserSummary } from '@/services/adminApi'
import { FeedbackAttachmentKind, FeedbackStatus, FeedbackType } from '@/types/enums'

type TabVal = 'ALL' | FeedbackStatus

function formatSummaryUser(user?: AdminFeedbackUserSummary, fallbackId?: string): string {
  if (user?.nickName) return user.nickName
  if (user?.accountId) return user.accountId
  if (user?.phoneNumber) return `${user.countryCode ?? ''}${user.phoneNumber}`
  if (user?.email) return user.email
  return fallbackId ? shortId(fallbackId) : 'Unknown'
}

export function FeedbacksPage() {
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

  const columns: TableColumn<AdminFeedbackItem>[] = [
    {
      key: 'content',
      header: 'Feedback',
      render: (f) => (
        <div style={{ maxWidth: 420 }}>
          <div className="row-flex">
            <span className="cell-primary">{formatSummaryUser(f.user, f.userId)}</span>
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
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPreviewSrc(url)}>
            <Paperclip size={13} /> {f.attachments.length} file{f.attachments.length === 1 ? '' : 's'}
          </button>
        ) : (
          <a href={url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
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
    </div>
  )
}

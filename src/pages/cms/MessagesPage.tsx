import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarClock, ChevronLeft, ChevronRight, Eye, Megaphone, Pencil, Pin, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Switch, Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { formatDateTime, formatNumber } from '@/lib/format'
import {
  createAdminMessageApi,
  deleteAdminMessageApi,
  getAdminMessageByIdApi,
  getAdminMessagesApi,
  toggleAdminMessagePinApi,
  toggleAdminMessageStatusApi,
  updateAdminMessageApi,
  type AdminMessageCenterItem,
} from '@/services/adminApi'
import { MessageCenterType } from '@/types/enums'

type TabVal = 'ALL' | MessageCenterType
type BoolFilter = '' | 'true' | 'false'

const MAX_TITLE_LEN = 160
const MAX_BODY_LEN = 4000

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function fromDatetimeLocalValue(value: string): string | undefined {
  if (!value.trim()) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString()
}

function getTypeTone(type: MessageCenterType): 'accent' | 'warning' | 'info' {
  if (type === MessageCenterType.MARQUEE) return 'accent'
  if (type === MessageCenterType.NOTICE) return 'warning'
  return 'info'
}

function sortMessages(list: AdminMessageCenterItem[]): AdminMessageCenterItem[] {
  return [...list].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
    const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0
    return bTime - aTime
  })
}

export function MessagesPage() {
  const [items, setItems] = useState<AdminMessageCenterItem[]>([])
  const [loading, setLoading] = useState(true)

  const [tab, setTab] = useState<TabVal>('ALL')
  const [pinFilter, setPinFilter] = useState<BoolFilter>('')
  const [statusFilter, setStatusFilter] = useState<BoolFilter>('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [limit, setLimit] = useState(20)

  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasNextPage, setHasNextPage] = useState(false)

  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<AdminMessageCenterItem | null>(null)

  const [detailTarget, setDetailTarget] = useState<AdminMessageCenterItem | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<AdminMessageCenterItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [form, setForm] = useState({
    type: MessageCenterType.NOTICE as MessageCenterType,
    title: '',
    body: '',
    isPinned: false,
    isActive: true,
    startsAt: '',
    endsAt: '',
  })

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setCursorStack([null])
    }, 280)
    return () => clearTimeout(timer)
  }, [search])

  const currentCursor = cursorStack[cursorStack.length - 1] ?? null

  const buildQuery = useCallback(
    () => ({
      cursor: currentCursor,
      limit,
      type: tab === 'ALL' ? ('' as const) : tab,
      isPinned: pinFilter === '' ? undefined : pinFilter === 'true',
      isActive: statusFilter === '' ? undefined : statusFilter === 'true',
      search: debouncedSearch,
    }),
    [currentCursor, limit, tab, pinFilter, statusFilter, debouncedSearch],
  )

  const loadMessages = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminMessagesApi(buildQuery())
      setItems(res.items)
      setNextCursor(res.pagination.nextCursor)
      setHasNextPage(res.pagination.hasNextPage)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load messages.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [buildQuery])

  useEffect(() => {
    let cancelled = false
    getAdminMessagesApi(buildQuery())
      .then((res) => {
        if (cancelled) return
        setItems(res.items)
        setNextCursor(res.pagination.nextCursor)
        setHasNextPage(res.pagination.hasNextPage)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load messages.')
        setItems([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [buildQuery])

  const openCreate = () => {
    setEditing(null)
    setForm({
      type: tab === 'ALL' ? MessageCenterType.NOTICE : tab,
      title: '',
      body: '',
      isPinned: false,
      isActive: true,
      startsAt: '',
      endsAt: '',
    })
    setModalOpen(true)
  }

  const openEdit = (item: AdminMessageCenterItem) => {
    setEditing(item)
    setForm({
      type: item.type,
      title: item.title,
      body: item.body,
      isPinned: item.isPinned,
      isActive: item.isActive,
      startsAt: toDatetimeLocalValue(item.startsAt),
      endsAt: toDatetimeLocalValue(item.endsAt),
    })
    setModalOpen(true)
  }

  const openDetail = async (item: AdminMessageCenterItem) => {
    setDetailTarget(item)
    setLoadingDetail(true)
    try {
      const fresh = await getAdminMessageByIdApi(item.id)
      setDetailTarget(fresh)
      setItems((prev) => prev.map((row) => (row.id === fresh.id ? fresh : row)))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to refresh announcement details.')
    } finally {
      setLoadingDetail(false)
    }
  }

  const handleSave = async () => {
    const trimmedTitle = form.title.trim()
    const trimmedBody = form.body.trim()
    if (!trimmedTitle || !trimmedBody) {
      toast.error('Title and announcement body are required.')
      return
    }

    const startsIso = fromDatetimeLocalValue(form.startsAt)
    const endsIso = fromDatetimeLocalValue(form.endsAt)
    if (startsIso && endsIso && new Date(endsIso) <= new Date(startsIso)) {
      toast.error('End date/time must be later than start date/time.')
      return
    }

    setSaving(true)
    try {
      if (editing) {
        const updated = await updateAdminMessageApi(editing.id, {
          type: form.type,
          title: trimmedTitle,
          body: trimmedBody,
          isPinned: form.isPinned,
          isActive: form.isActive,
          startsAt: startsIso ?? null,
          endsAt: endsIso ?? null,
        })
        setItems((prev) => sortMessages(prev.map((row) => (row.id === updated.id ? updated : row))))
        setDetailTarget((prev) => (prev && prev.id === updated.id ? updated : prev))
        toast.success('Announcement updated')
      } else {
        await createAdminMessageApi({
          type: form.type,
          title: trimmedTitle,
          body: trimmedBody,
          isPinned: form.isPinned,
          isActive: form.isActive,
          ...(startsIso ? { startsAt: startsIso } : {}),
          ...(endsIso ? { endsAt: endsIso } : {}),
        })
        toast.success('Announcement published')
        setCursorStack([null])
        await loadMessages()
      }
      setModalOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save announcement.')
    } finally {
      setSaving(false)
    }
  }

  const handleTogglePin = async (item: AdminMessageCenterItem) => {
    setBusyId(item.id)
    try {
      const updated = await toggleAdminMessagePinApi(item.id, !item.isPinned)
      setItems((prev) => sortMessages(prev.map((row) => (row.id === updated.id ? updated : row))))
      setDetailTarget((prev) => (prev && prev.id === updated.id ? updated : prev))
      toast.success(updated.isPinned ? 'Pinned to top' : 'Unpinned')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update pin status.')
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleStatus = async (item: AdminMessageCenterItem, next: boolean) => {
    setBusyId(item.id)
    try {
      const updated = await toggleAdminMessageStatusApi(item.id, next)
      setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
      setDetailTarget((prev) => (prev && prev.id === updated.id ? updated : prev))
      toast.info(`${item.title} ${next ? 'activated' : 'hidden'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update status.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAdminMessageApi(deleteTarget.id)
      setItems((prev) => prev.filter((row) => row.id !== deleteTarget.id))
      setDetailTarget((prev) => (prev && prev.id === deleteTarget.id ? null : prev))
      setDeleteTarget(null)
      toast.success('Announcement deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete announcement.')
    } finally {
      setDeleting(false)
    }
  }

  const stats = useMemo(
    () => ({
      total: items.length,
      pinned: items.filter((m) => m.isPinned).length,
      active: items.filter((m) => m.isActive).length,
      reads: items.reduce((sum, m) => sum + (m.readCount || 0), 0),
    }),
    [items],
  )

  const columns: TableColumn<AdminMessageCenterItem>[] = [
    {
      key: 'title',
      header: 'Announcement',
      render: (m) => (
        <div style={{ maxWidth: 420 }}>
          <div className="row-flex" style={{ gap: 6, flexWrap: 'wrap' }}>
            {m.isPinned && (
              <Badge tone="warning">
                <Pin size={11} /> Pinned
              </Badge>
            )}
            <span className="cell-primary">{m.title}</span>
          </div>
          <div className="cell-secondary truncate">{m.body}</div>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (m) => <Badge tone={getTypeTone(m.type)}>{m.type}</Badge>,
    },
    {
      key: 'reads',
      header: 'Reads',
      render: (m) => (
        <span className="row-flex text-secondary" style={{ gap: 5 }}>
          <Eye size={14} /> {formatNumber(m.readCount || 0)}
        </span>
      ),
    },
    {
      key: 'schedule',
      header: 'Schedule',
      render: (m) =>
        m.startsAt || m.endsAt ? (
          <div style={{ fontSize: 12 }}>
            <div className="text-secondary">{m.startsAt ? `From ${formatDateTime(m.startsAt)}` : 'Starts immediately'}</div>
            <div className="text-muted">{m.endsAt ? `Until ${formatDateTime(m.endsAt)}` : 'No expiry'}</div>
          </div>
        ) : (
          <span className="text-muted" style={{ fontSize: 12.5 }}>Always active</span>
        ),
    },
    {
      key: 'pin',
      header: 'Pin',
      render: (m) => (
        <button
          type="button"
          className={`btn btn-icon btn-sm ${m.isPinned ? 'btn-lime' : 'btn-ghost'}`}
          disabled={busyId === m.id}
          aria-label={m.isPinned ? `Unpin ${m.title}` : `Pin ${m.title}`}
          title={m.isPinned ? 'Unpin message' : 'Pin to top'}
          onClick={(e) => {
            e.stopPropagation()
            void handleTogglePin(m)
          }}
        >
          <Pin size={14} />
        </button>
      ),
    },
    {
      key: 'active',
      header: 'Active',
      render: (m) => (
        <Switch
          checked={m.isActive}
          disabled={busyId === m.id}
          label={`Toggle ${m.title}`}
          onChange={(next) => void handleToggleStatus(m, next)}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (m) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            aria-label="View details"
            title="View details"
            onClick={(e) => {
              e.stopPropagation()
              void openDetail(m)
            }}
          >
            <Eye size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            aria-label="Edit message"
            title="Edit announcement"
            onClick={(e) => {
              e.stopPropagation()
              openEdit(m)
            }}
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm text-danger"
            aria-label="Delete message"
            title="Delete announcement"
            onClick={(e) => {
              e.stopPropagation()
              setDeleteTarget(m)
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Messages Center"
        subtitle="Create, schedule, pin, and manage NEWS, NOTICE, and MARQUEE announcements across the user app."
        mode="live"
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => void loadMessages()} disabled={loading}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> New Message
            </button>
          </>
        }
      />

      <div className="grid-4">
        <div className="card kpi-card kpi-card--featured">
          <div className="kpi-top">
            <span className="kpi-label">Loaded Announcements</span>
            <span className="kpi-icon">
              <Megaphone size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={stats.total} />
          </div>
          <div className="kpi-meta">Current page view</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Pinned</span>
            <span className="kpi-icon warning">
              <Pin size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={stats.pinned} />
          </div>
          <div className="kpi-meta">Shown at top of feeds</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active</span>
            <span className="kpi-icon info">
              <CalendarClock size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={stats.active} />
          </div>
          <div className="kpi-meta">Visible within schedule</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Reads</span>
            <span className="kpi-icon">
              <Eye size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={stats.reads} />
          </div>
          <div className="kpi-meta">Unique user read receipts</div>
        </div>
      </div>

      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={(next) => {
              setTab(next)
              setCursorStack([null])
            }}
            items={[
              { value: 'ALL', label: 'All' },
              { value: MessageCenterType.NEWS, label: 'News' },
              { value: MessageCenterType.NOTICE, label: 'Notice' },
              { value: MessageCenterType.MARQUEE, label: 'Marquee' },
            ]}
          />
        </div>

        <div className="toolbar">
          <div className="toolbar-group">
            <div className="input-with-icon toolbar-search">
              <Search size={15} />
              <input
                type="text"
                className="input"
                placeholder="Search title or content..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select toolbar-select"
              value={pinFilter}
              onChange={(e) => {
                setPinFilter(e.target.value as BoolFilter)
                setCursorStack([null])
              }}
            >
              <option value="">All pin states</option>
              <option value="true">Pinned only</option>
              <option value="false">Unpinned only</option>
            </select>

            <select
              className="select toolbar-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as BoolFilter)
                setCursorStack([null])
              }}
            >
              <option value="">All statuses</option>
              <option value="true">Active only</option>
              <option value="false">Hidden only</option>
            </select>
          </div>

          <select
            className="select toolbar-select"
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
          getRowKey={(m) => m.id}
          loading={loading}
          onRowClick={(m) => void openDetail(m)}
          emptyTitle="No announcements found"
          emptyDescription="Publish a new NEWS, NOTICE, or MARQUEE announcement or adjust your filters."
          footer={
            <>
              <span>
                Page <strong>{cursorStack.length}</strong> · Showing {items.length} announcements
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        size="lg"
        title={editing ? 'Edit Announcement' : 'New Announcement'}
        subtitle="Configure type, content, pinning, and optional visibility schedule."
        onClose={() => !saving && setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Publish Message'}
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Announcement Type</span>
              <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as MessageCenterType })}>
                {Object.values(MessageCenterType).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <div className="field">
              <span className="field-label">Quick Flags</span>
              <div className="row-flex" style={{ gap: 18, height: 36, flexWrap: 'wrap' }}>
                <label className="row-flex" style={{ cursor: 'pointer' }}>
                  <Switch checked={form.isPinned} onChange={(v) => setForm({ ...form, isPinned: v })} label="Pin message" />
                  <span className="text-secondary">Pin to top</span>
                </label>
                <label className="row-flex" style={{ cursor: 'pointer' }}>
                  <Switch checked={form.isActive} onChange={(v) => setForm({ ...form, isActive: v })} label="Active status" />
                  <span className="text-secondary">Active</span>
                </label>
              </div>
            </div>
          </div>

          <label className="field">
            <div className="row-between">
              <span className="field-label">
                Title<span className="field-required">*</span>
              </span>
              <span className="cell-secondary">{form.title.length}/{MAX_TITLE_LEN}</span>
            </div>
            <input
              className="input"
              maxLength={MAX_TITLE_LEN}
              placeholder="Enter concise announcement headline..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>

          <label className="field">
            <div className="row-between">
              <span className="field-label">
                Body<span className="field-required">*</span>
              </span>
              <span className="cell-secondary">{form.body.length}/{MAX_BODY_LEN}</span>
            </div>
            <textarea
              className="textarea"
              rows={5}
              maxLength={MAX_BODY_LEN}
              placeholder="Write the full announcement message shown to users..."
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </label>

          <div className="grid-2">
            <label className="field">
              <div className="row-between">
                <span className="field-label">Starts At (Optional)</span>
                {form.startsAt && (
                  <button type="button" className="btn btn-ghost btn-sm" style={{ height: 22, padding: '0 6px' }} onClick={() => setForm({ ...form, startsAt: '' })}>
                    Clear
                  </button>
                )}
              </div>
              <input className="input" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            </label>

            <label className="field">
              <div className="row-between">
                <span className="field-label">Ends At (Optional)</span>
                {form.endsAt && (
                  <button type="button" className="btn btn-ghost btn-sm" style={{ height: 22, padding: '0 6px' }} onClick={() => setForm({ ...form, endsAt: '' })}>
                    Clear
                  </button>
                )}
              </div>
              <input className="input" type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
            </label>
          </div>
        </div>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={Boolean(detailTarget)}
        size="lg"
        title={detailTarget?.title || 'Announcement Details'}
        subtitle={detailTarget ? `Created ${formatDateTime(detailTarget.createdAt)}${detailTarget.createdByLabel ? ` by ${detailTarget.createdByLabel}` : ''}` : ''}
        onClose={() => setDetailTarget(null)}
        footer={
          detailTarget ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={busyId === detailTarget.id}
                onClick={() => void handleTogglePin(detailTarget)}
              >
                <Pin size={15} /> {detailTarget.isPinned ? 'Unpin' : 'Pin'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  const target = detailTarget
                  setDetailTarget(null)
                  openEdit(target)
                }}
              >
                <Pencil size={15} /> Edit
              </button>
              <button
                type="button"
                className="btn btn-danger-soft"
                onClick={() => setDeleteTarget(detailTarget)}
              >
                <Trash2 size={15} /> Delete
              </button>
            </>
          ) : null
        }
      >
        {detailTarget && (
          <div className="stack-md">
            <div className="row-flex" style={{ flexWrap: 'wrap', gap: 8 }}>
              <Badge tone={getTypeTone(detailTarget.type)}>{detailTarget.type}</Badge>
              <StatusBadge status={detailTarget.isActive ? 'ACTIVE' : 'CANCELLED'} label={detailTarget.isActive ? 'Active' : 'Hidden'} />
              {detailTarget.isPinned && (
                <Badge tone="warning">
                  <Pin size={11} /> Pinned
                </Badge>
              )}
              <Badge tone="neutral">
                <Eye size={12} /> {formatNumber(detailTarget.readCount || 0)} reads
              </Badge>
            </div>

            <div className="info-item" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
              {detailTarget.body}
            </div>

            <div className="info-grid">
              <div className="info-item">
                <div className="info-label">Starts At</div>
                <div className="info-value">{detailTarget.startsAt ? formatDateTime(detailTarget.startsAt) : 'Immediately'}</div>
              </div>
              <div className="info-item">
                <div className="info-label">Ends At</div>
                <div className="info-value">{detailTarget.endsAt ? formatDateTime(detailTarget.endsAt) : 'No expiry'}</div>
              </div>
            </div>

            {loadingDetail && <div className="cell-secondary">Refreshing latest read count...</div>}
          </div>
        )}
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete announcement?"
        description={deleteTarget ? `Permanently remove "${deleteTarget.title}" and all associated user read receipts?` : ''}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        tone="danger"
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}

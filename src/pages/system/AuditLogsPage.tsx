import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Copy,
  Download,
  FileCode2,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { Badge } from '@/components/ui/Badge'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { copyToClipboard, exportToCsv, formatDateTime } from '@/lib/format'
import {
  getAdminAuditLogByIdApi,
  getAdminAuditLogsApi,
  getAdminAuditLogSummaryApi,
  type AdminAuditLogItem,
  type AdminAuditLogSummary,
} from '@/services/adminApi'
import { Role } from '@/types/enums'
import './AuditLogsPage.css'

type RoleFilter = '' | Role

function getActionTone(action: string): 'success' | 'danger' | 'warning' | 'info' | 'accent' {
  const upper = action.toUpperCase()
  if (upper.includes('DELETE') || upper.includes('REVOKE') || upper.includes('REJECT')) return 'danger'
  if (upper.includes('CREATE') || upper.includes('APPROVE') || upper.includes('CLAIM')) return 'success'
  if (upper.includes('TOGGLE') || upper.includes('STATUS') || upper.includes('PIN')) return 'warning'
  if (upper.includes('UPDATE') || upper.includes('REORDER') || upper.includes('REVIEW')) return 'info'
  return 'accent'
}

function formatDiffValue(val: unknown): string {
  if (val === undefined) return '—'
  if (val === null) return 'null'
  if (typeof val === 'string') return val
  return JSON.stringify(val)
}

interface FieldDiffRow {
  field: string
  before: unknown
  after: unknown
}

function computeChangedFields(
  before?: Record<string, unknown>,
  after?: Record<string, unknown>,
): FieldDiffRow[] {
  const keys = Array.from(
    new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]),
  ).sort()

  const rows: FieldDiffRow[] = []
  for (const key of keys) {
    const bVal = before?.[key]
    const aVal = after?.[key]
    if (JSON.stringify(bVal) !== JSON.stringify(aVal)) {
      rows.push({ field: key, before: bVal, after: aVal })
    }
  }
  return rows
}

export function AuditLogsPage() {
  const [items, setItems] = useState<AdminAuditLogItem[]>([])
  const [summary, setSummary] = useState<AdminAuditLogSummary | null>(null)
  const [loading, setLoading] = useState(true)

  const [actionFilter, setActionFilter] = useState('')
  const [targetTypeFilter, setTargetTypeFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [limit, setLimit] = useState(25)

  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasNextPage, setHasNextPage] = useState(false)

  const [diffTarget, setDiffTarget] = useState<AdminAuditLogItem | null>(null)
  const [loadingDiff, setLoadingDiff] = useState(false)
  const [viewRawJson, setViewRawJson] = useState(false)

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
      action: actionFilter || undefined,
      targetType: targetTypeFilter || undefined,
      actorRole: roleFilter || undefined,
      from: fromDate || undefined,
      to: toDate || undefined,
      search: debouncedSearch || undefined,
    }),
    [currentCursor, limit, actionFilter, targetTypeFilter, roleFilter, fromDate, toDate, debouncedSearch],
  )

  const loadSummary = useCallback(async () => {
    try {
      const res = await getAdminAuditLogSummaryApi()
      setSummary(res)
    } catch {
      // Leave summary intact on transient refresh errors.
    }
  }, [])

  const loadLogs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminAuditLogsApi(buildQuery())
      setItems(res.items)
      setNextCursor(res.pagination.nextCursor)
      setHasNextPage(res.pagination.hasNextPage)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load audit logs.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [buildQuery])

  useEffect(() => {
    let cancelled = false
    getAdminAuditLogSummaryApi()
      .then((res) => {
        if (!cancelled) setSummary(res)
      })
      .catch(() => {
        // Ignore transient summary errors.
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getAdminAuditLogsApi(buildQuery())
      .then((res) => {
        if (cancelled) return
        setItems(res.items)
        setNextCursor(res.pagination.nextCursor)
        setHasNextPage(res.pagination.hasNextPage)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load audit logs.')
        setItems([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [buildQuery])

  const openDiff = async (item: AdminAuditLogItem) => {
    setDiffTarget(item)
    setViewRawJson(false)
    setLoadingDiff(true)
    try {
      const fresh = await getAdminAuditLogByIdApi(item.id)
      setDiffTarget(fresh)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to refresh audit log detail.')
    } finally {
      setLoadingDiff(false)
    }
  }

  const handleCopy = (value: string, label: string) => {
    void copyToClipboard(value).then((ok) => {
      if (ok) toast.success(`${label} copied`)
      else toast.error(`Could not copy ${label.toLowerCase()}`)
    })
  }

  const handleExport = () => {
    exportToCsv(
      `sr666-audit-logs-page-${cursorStack.length}.csv`,
      ['ID', 'Action', 'Actor', 'Role', 'TargetType', 'TargetId', 'IP', 'CreatedAt'],
      items.map((l) => [
        l.id,
        l.action,
        l.actorLabel,
        l.actorRole,
        l.targetType,
        l.targetId ?? '',
        l.ipAddress ?? '',
        l.createdAt ?? '',
      ]),
    )
  }

  const hasActiveFilters = Boolean(
    actionFilter || targetTypeFilter || roleFilter || fromDate || toDate || debouncedSearch,
  )

  const clearFilters = () => {
    setActionFilter('')
    setTargetTypeFilter('')
    setRoleFilter('')
    setFromDate('')
    setToDate('')
    setSearch('')
    setDebouncedSearch('')
    setCursorStack([null])
  }

  const changedFields = useMemo(
    () => (diffTarget ? computeChangedFields(diffTarget.before, diffTarget.after) : []),
    [diffTarget],
  )

  const columns: TableColumn<AdminAuditLogItem>[] = [
    {
      key: 'action',
      header: 'Action',
      render: (l) => <Badge tone={getActionTone(l.action)}>{l.action}</Badge>,
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (l) => (
        <div>
          <div className="cell-primary">{l.actorLabel}</div>
          <div className="cell-secondary">{l.actorRole}</div>
        </div>
      ),
    },
    {
      key: 'target',
      header: 'Target',
      render: (l) => (
        <div>
          <div className="cell-primary">{l.targetType}</div>
          {l.targetId ? (
            <span className="al-target-id">
              <span>{l.targetId.slice(0, 10)}…</span>
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm"
                style={{ width: 20, height: 20, padding: 0 }}
                aria-label="Copy target ID"
                title="Copy full Target ID"
                onClick={() => handleCopy(l.targetId!, 'Target ID')}
              >
                <Copy size={11} />
              </button>
            </span>
          ) : (
            <div className="cell-secondary">—</div>
          )}
        </div>
      ),
    },
    {
      key: 'ip',
      header: 'IP',
      render: (l) => <span className="mono text-secondary">{l.ipAddress || '—'}</span>,
    },
    {
      key: 'time',
      header: 'Timestamp',
      render: (l) => <span className="text-secondary">{formatDateTime(l.createdAt)}</span>,
    },
    {
      key: 'diff',
      header: '',
      align: 'right',
      render: (l) => (
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => void openDiff(l)}
          title="Inspect before/after changes"
        >
          <FileCode2 size={14} /> Diff
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Audit Logs"
        subtitle="Immutable trail of administrative actions and security-sensitive changes with redacted snapshots."
        mode="live"
        actions={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => {
                void loadSummary()
                void loadLogs()
              }}
            >
              <RefreshCw size={15} /> Refresh
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={items.length === 0}
              onClick={handleExport}
            >
              <Download size={15} /> Export CSV
            </button>
          </>
        }
      />

      {/* KPI Summary */}
      <div className="al-kpi-grid">
        <div className="al-kpi-card">
          <div>
            <div className="al-kpi-label">Total Events</div>
            <div className="al-kpi-value">
              <AnimatedNumber value={summary?.totalLogs ?? 0} />
            </div>
          </div>
          <span className="al-kpi-icon">
            <ClipboardList size={18} />
          </span>
        </div>

        <div className="al-kpi-card">
          <div>
            <div className="al-kpi-label">Today</div>
            <div className="al-kpi-value">
              <AnimatedNumber value={summary?.todayLogs ?? 0} />
            </div>
          </div>
          <span className="al-kpi-icon al-kpi-icon--info">
            <Activity size={18} />
          </span>
        </div>

        <div className="al-kpi-card">
          <div>
            <div className="al-kpi-label">Last 7 Days</div>
            <div className="al-kpi-value">
              <AnimatedNumber value={summary?.last7DaysLogs ?? 0} />
            </div>
          </div>
          <span className="al-kpi-icon">
            <CalendarClock size={18} />
          </span>
        </div>

        <div className="al-kpi-card">
          <div>
            <div className="al-kpi-label">Unique Actors</div>
            <div className="al-kpi-value">
              <AnimatedNumber value={summary?.uniqueActors ?? 0} />
            </div>
          </div>
          <span className="al-kpi-icon al-kpi-icon--info">
            <Users size={18} />
          </span>
        </div>
      </div>

      {/* Main Table Card */}
      <section className="card">
        <div className="al-filters">
          <div className="input-with-icon al-search">
            <Search size={15} />
            <input
              className="input"
              placeholder="Search action, target, IP, or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select al-select"
            aria-label="Filter by action"
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value)
              setCursorStack([null])
            }}
          >
            <option value="">All actions</option>
            {(summary?.actions ?? []).map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>

          <select
            className="select al-select"
            aria-label="Filter by target type"
            value={targetTypeFilter}
            onChange={(e) => {
              setTargetTypeFilter(e.target.value)
              setCursorStack([null])
            }}
          >
            <option value="">All targets</option>
            {(summary?.targetTypes ?? []).map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            className="select al-select"
            style={{ minWidth: 120 }}
            aria-label="Filter by actor role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as RoleFilter)
              setCursorStack([null])
            }}
          >
            <option value="">All roles</option>
            <option value={Role.ADMIN}>ADMIN</option>
            <option value={Role.USER}>USER</option>
          </select>

          <input
            type="date"
            className="input al-date"
            aria-label="From date"
            title="Filter from date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value)
              setCursorStack([null])
            }}
          />

          <input
            type="date"
            className="input al-date"
            aria-label="To date"
            title="Filter to date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value)
              setCursorStack([null])
            }}
          />

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <X size={14} /> Clear
            </button>
          )}
        </div>

        <DataTable
          columns={columns}
          rows={items}
          loading={loading}
          getRowKey={(l) => l.id}
          emptyTitle="No audit events found"
          emptyDescription="Adjust filters or perform an admin action to generate immutable audit logs."
        />

        <div className="al-pagination">
          <div className="row-flex" style={{ gap: 8 }}>
            <span className="text-muted" style={{ fontSize: 12 }}>
              Page {cursorStack.length}
            </span>
            <select
              className="select"
              style={{ width: 92, height: 32, fontSize: 12 }}
              aria-label="Rows per page"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value))
                setCursorStack([null])
              }}
            >
              <option value={25}>25 / pg</option>
              <option value={50}>50 / pg</option>
              <option value={100}>100 / pg</option>
            </select>
          </div>

          <div className="row-flex" style={{ gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={cursorStack.length <= 1 || loading}
              onClick={() => setCursorStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))}
            >
              <ChevronLeft size={14} /> Prev
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!hasNextPage || !nextCursor || loading}
              onClick={() => {
                if (nextCursor) setCursorStack((prev) => [...prev, nextCursor])
              }}
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Diff Inspector Modal */}
      <Modal
        open={Boolean(diffTarget)}
        title="Audit Event Inspector"
        subtitle={diffTarget ? `${diffTarget.action} · ${diffTarget.targetType}` : ''}
        size="lg"
        onClose={() => setDiffTarget(null)}
        footer={
          diffTarget ? (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setViewRawJson((prev) => !prev)}
              >
                {viewRawJson ? 'Show Field Diff' : 'Show Raw JSON'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleCopy(JSON.stringify(diffTarget, null, 2), 'Event JSON')}
              >
                <Copy size={14} /> Copy JSON
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setDiffTarget(null)}>
                Done
              </button>
            </>
          ) : null
        }
      >
        {diffTarget && (
          <div className="stack-md">
            <div className="al-meta-grid">
              <div className="al-meta-card">
                <div className="al-meta-label">Actor</div>
                <div className="al-meta-value" title={diffTarget.actorLabel}>
                  {diffTarget.actorLabel} ({diffTarget.actorRole})
                </div>
              </div>
              <div className="al-meta-card">
                <div className="al-meta-label">Target</div>
                <div className="al-meta-value" title={diffTarget.targetId ?? diffTarget.targetType}>
                  {diffTarget.targetType}
                  {diffTarget.targetId ? ` · ${diffTarget.targetId}` : ''}
                </div>
              </div>
              <div className="al-meta-card">
                <div className="al-meta-label">Timestamp</div>
                <div className="al-meta-value">{formatDateTime(diffTarget.createdAt)}</div>
              </div>
              <div className="al-meta-card">
                <div className="al-meta-label">IP Address</div>
                <div className="al-meta-value mono">{diffTarget.ipAddress || '—'}</div>
              </div>
              <div className="al-meta-card">
                <div className="al-meta-label">Event ID</div>
                <div className="al-meta-value mono" title={diffTarget.id}>
                  {diffTarget.id}
                </div>
              </div>
              <div className="al-meta-card">
                <div className="al-meta-label">User Agent</div>
                <div className="al-meta-value" title={diffTarget.userAgent || ''}>
                  {diffTarget.userAgent || '—'}
                </div>
              </div>
            </div>

            {loadingDiff ? (
              <p className="text-muted" style={{ fontSize: 12.5, margin: 0 }}>
                Refreshing latest event snapshot...
              </p>
            ) : null}

            {!viewRawJson ? (
              <div>
                <div className="al-diff-section-title">
                  <span className="field-label">Changed Fields ({changedFields.length})</span>
                  <Badge tone={getActionTone(diffTarget.action)}>{diffTarget.action}</Badge>
                </div>

                {changedFields.length === 0 ? (
                  <p className="text-muted" style={{ fontSize: 13 }}>
                    No field-level diff available. Click &ldquo;Show Raw JSON&rdquo; to inspect raw snapshots.
                  </p>
                ) : (
                  <div className="al-diff-table-wrap">
                    <table className="al-diff-table">
                      <thead>
                        <tr>
                          <th style={{ width: '24%' }}>Field</th>
                          <th style={{ width: '38%' }}>Before</th>
                          <th style={{ width: '38%' }}>After</th>
                        </tr>
                      </thead>
                      <tbody>
                        {changedFields.map((row) => (
                          <tr key={row.field}>
                            <td>
                              <strong>{row.field}</strong>
                            </td>
                            <td className="al-diff-before">{formatDiffValue(row.before)}</td>
                            <td className="al-diff-after">{formatDiffValue(row.after)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              <div className="grid-2">
                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>
                    Before Snapshot
                  </div>
                  <pre className="al-json-pre">{JSON.stringify(diffTarget.before ?? null, null, 2)}</pre>
                </div>
                <div>
                  <div className="field-label" style={{ marginBottom: 6 }}>
                    After Snapshot
                  </div>
                  <pre className="al-json-pre">{JSON.stringify(diffTarget.after ?? null, null, 2)}</pre>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

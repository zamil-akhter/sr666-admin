import { useState } from 'react'
import { FileCode2, Search } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatDateTime } from '@/lib/format'
import type { AuditLogItem } from '@/types/models'

export function AuditLogsPage() {
  const { auditLogs } = useAdminData()
  const [search, setSearch] = useState('')
  const [diffTarget, setDiffTarget] = useState<AuditLogItem | null>(null)

  const q = search.trim().toLowerCase()
  const filtered = q
    ? auditLogs.filter((l) => l.action.toLowerCase().includes(q) || l.targetType.toLowerCase().includes(q) || l.actorLabel.toLowerCase().includes(q))
    : auditLogs

  const columns: TableColumn<AuditLogItem>[] = [
    { key: 'action', header: 'Action', render: (l) => <Badge tone="accent">{l.action}</Badge> },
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
          {l.targetId && <div className="cell-secondary mono">{l.targetId}</div>}
        </div>
      ),
    },
    { key: 'ip', header: 'IP', render: (l) => <span className="mono text-secondary">{l.ipAddress || '—'}</span> },
    { key: 'time', header: 'Timestamp', render: (l) => <span className="text-secondary">{formatDateTime(l.createdAt)}</span> },
    {
      key: 'diff',
      header: '',
      align: 'right',
      render: (l) => (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDiffTarget(l)}>
          <FileCode2 size={14} /> Diff
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Audit Logs"
        subtitle="Append-only trail of every admin action. Actions taken across this session appear here live."
        mode="preview"
      />
      <section className="card">
        <div className="toolbar">
          <div className="input-with-icon toolbar-search">
            <Search size={15} />
            <input className="input" placeholder="Search action, target type, or actor..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(l) => l.id} />
      </section>

      <Modal open={Boolean(diffTarget)} title="Before / After Snapshot" subtitle={diffTarget ? `${diffTarget.action} · ${diffTarget.targetType}` : ''} size="lg" onClose={() => setDiffTarget(null)}>
        {diffTarget && (
          <div className="grid-2">
            <div>
              <div className="field-label" style={{ marginBottom: 6 }}>
                Before
              </div>
              <pre className="code-diff">{JSON.stringify(diffTarget.before ?? null, null, 2)}</pre>
            </div>
            <div>
              <div className="field-label" style={{ marginBottom: 6 }}>
                After
              </div>
              <pre className="code-diff">{JSON.stringify(diffTarget.after ?? null, null, 2)}</pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

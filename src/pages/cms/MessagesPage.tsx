import { useState } from 'react'
import { Pencil, Pin, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { Switch, Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatDateTime, generateId } from '@/lib/format'
import { MessageCenterType } from '@/types/enums'
import type { MessageCenterItem } from '@/types/models'

type TabVal = 'ALL' | MessageCenterType

export function MessagesPage() {
  const { messages, setMessages, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<MessageCenterItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MessageCenterItem | null>(null)
  const [form, setForm] = useState({ type: MessageCenterType.NOTICE as MessageCenterType, title: '', body: '', isPinned: false, isActive: true })

  const filtered = tab === 'ALL' ? messages : messages.filter((m) => m.type === tab)

  const openCreate = () => {
    setEditing(null)
    setForm({ type: tab === 'ALL' ? MessageCenterType.NOTICE : tab, title: '', body: '', isPinned: false, isActive: true })
    setModalOpen(true)
  }

  const openEdit = (item: MessageCenterItem) => {
    setEditing(item)
    setForm({ type: item.type, title: item.title, body: item.body, isPinned: item.isPinned, isActive: item.isActive })
    setModalOpen(true)
  }

  const save = () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast.error('Title and body are required.')
      return
    }
    if (editing) {
      setMessages((prev) => prev.map((m) => (m.id === editing.id ? { ...editing, ...form } : m)))
      recordAudit({ action: 'MESSAGE_UPDATED', targetType: 'MessageCenter', targetId: editing.id, after: { title: form.title, type: form.type } })
      toast.success('Message updated')
    } else {
      const created: MessageCenterItem = { id: generateId('msg'), ...form, createdBy: 'Admin', createdAt: new Date().toISOString() }
      setMessages((prev) => [created, ...prev])
      recordAudit({ action: 'MESSAGE_CREATED', targetType: 'MessageCenter', targetId: created.id, after: { title: created.title } })
      toast.success('Message published')
    }
    setModalOpen(false)
  }

  const columns: TableColumn<MessageCenterItem>[] = [
    {
      key: 'title',
      header: 'Announcement',
      render: (m) => (
        <div style={{ maxWidth: 420 }}>
          <div className="row-flex">
            {m.isPinned && <Pin size={13} className="text-warning" />}
            <span className="cell-primary">{m.title}</span>
          </div>
          <div className="cell-secondary truncate">{m.body}</div>
        </div>
      ),
    },
    { key: 'type', header: 'Type', render: (m) => <Badge tone={m.type === MessageCenterType.MARQUEE ? 'accent' : m.type === MessageCenterType.NOTICE ? 'warning' : 'info'}>{m.type}</Badge> },
    { key: 'createdAt', header: 'Created', render: (m) => <span className="text-secondary">{formatDateTime(m.createdAt)}</span> },
    {
      key: 'active',
      header: 'Active',
      render: (m) => (
        <Switch
          checked={m.isActive}
          label={`Toggle ${m.title}`}
          onChange={(next) => {
            setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, isActive: next } : x)))
            recordAudit({ action: 'MESSAGE_TOGGLED', targetType: 'MessageCenter', targetId: m.id, after: { isActive: next } })
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (m) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(m)} aria-label="Edit message">
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm text-danger" onClick={() => setDeleteTarget(m)} aria-label="Delete message">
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
        subtitle="Publish News, Notices, and scrolling Marquee announcements."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> New Message
          </button>
        }
      />

      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              { value: 'ALL', label: 'All', count: messages.length },
              { value: MessageCenterType.NEWS, label: 'News', count: messages.filter((m) => m.type === MessageCenterType.NEWS).length },
              { value: MessageCenterType.NOTICE, label: 'Notice', count: messages.filter((m) => m.type === MessageCenterType.NOTICE).length },
              { value: MessageCenterType.MARQUEE, label: 'Marquee', count: messages.filter((m) => m.type === MessageCenterType.MARQUEE).length },
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(m) => m.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Message' : 'New Message'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save Message
            </button>
          </>
        }
      >
        <div className="stack-md">
          <label className="field">
            <span className="field-label">Type</span>
            <select className="select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as MessageCenterType })}>
              {Object.values(MessageCenterType).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">
              Title<span className="field-required">*</span>
            </span>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">
              Body<span className="field-required">*</span>
            </span>
            <textarea className="textarea" rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </label>
          <div className="row-flex">
            <Switch checked={form.isPinned} onChange={(v) => setForm({ ...form, isPinned: v })} label="Pin message" />
            <span className="text-secondary">Pin to top</span>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete message?"
        description={deleteTarget ? `Remove "${deleteTarget.title}"?` : ''}
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id))
          recordAudit({ action: 'MESSAGE_DELETED', targetType: 'MessageCenter', targetId: deleteTarget.id })
          setDeleteTarget(null)
          toast.success('Message deleted')
        }}
      />
    </div>
  )
}

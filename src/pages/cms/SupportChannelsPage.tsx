import { useState } from 'react'
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { generateId } from '@/lib/format'
import { SupportPlatform } from '@/types/enums'
import type { SupportChannelItem } from '@/types/models'

export function SupportChannelsPage() {
  const { supportChannels, setSupportChannels, recordAudit } = useAdminData()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<SupportChannelItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SupportChannelItem | null>(null)
  const [form, setForm] = useState({
    platform: SupportPlatform.WHATSAPP as SupportPlatform,
    nickname: '',
    handle: '',
    url: '',
    isOnline: true,
    isActive: true,
    sortOrder: 1,
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ platform: SupportPlatform.WHATSAPP, nickname: '', handle: '', url: '', isOnline: true, isActive: true, sortOrder: supportChannels.length + 1 })
    setModalOpen(true)
  }

  const openEdit = (item: SupportChannelItem) => {
    setEditing(item)
    setForm({ platform: item.platform, nickname: item.nickname, handle: item.handle, url: item.url, isOnline: item.isOnline, isActive: item.isActive, sortOrder: item.sortOrder })
    setModalOpen(true)
  }

  const save = () => {
    if (!form.nickname.trim() || !form.handle.trim() || !form.url.trim()) {
      toast.error('Nickname, handle, and URL are required.')
      return
    }
    if (editing) {
      setSupportChannels((prev) => prev.map((c) => (c.id === editing.id ? { ...editing, ...form } : c)))
      recordAudit({ action: 'SUPPORT_CHANNEL_UPDATED', targetType: 'SupportChannel', targetId: editing.id, after: { nickname: form.nickname } })
      toast.success('Support channel updated')
    } else {
      const created: SupportChannelItem = { id: generateId('sup'), ...form }
      setSupportChannels((prev) => [...prev, created])
      recordAudit({ action: 'SUPPORT_CHANNEL_CREATED', targetType: 'SupportChannel', targetId: created.id, after: { platform: created.platform } })
      toast.success('Support channel added')
    }
    setModalOpen(false)
  }

  const sorted = [...supportChannels].sort((a, b) => a.sortOrder - b.sortOrder)

  const columns: TableColumn<SupportChannelItem>[] = [
    {
      key: 'channel',
      header: 'Channel',
      render: (c) => (
        <div>
          <div className="cell-primary">{c.nickname}</div>
          <div className="cell-secondary">{c.handle}</div>
        </div>
      ),
    },
    { key: 'platform', header: 'Platform', render: (c) => <Badge tone="accent">{c.platform}</Badge> },
    {
      key: 'url',
      header: 'Link',
      render: (c) => (
        <a href={c.url} target="_blank" rel="noreferrer" className="row-flex text-secondary" style={{ fontSize: 12.5 }}>
          Open <ExternalLink size={13} />
        </a>
      ),
    },
    {
      key: 'online',
      header: 'Live Online',
      render: (c) => (
        <div className="row-flex">
          <Switch
            checked={c.isOnline}
            label={`Online toggle ${c.nickname}`}
            onChange={(next) => {
              setSupportChannels((prev) => prev.map((x) => (x.id === c.id ? { ...x, isOnline: next } : x)))
              recordAudit({ action: 'SUPPORT_ONLINE_TOGGLED', targetType: 'SupportChannel', targetId: c.id, after: { isOnline: next } })
              toast.info(`${c.nickname} marked ${next ? 'Online' : 'Offline'}`)
            }}
          />
          <StatusBadge status={c.isOnline ? 'ONLINE' : 'OFFLINE'} />
        </div>
      ),
    },
    {
      key: 'active',
      header: 'Visible',
      render: (c) => (
        <Switch
          checked={c.isActive}
          label={`Visible toggle ${c.nickname}`}
          onChange={(next) => {
            setSupportChannels((prev) => prev.map((x) => (x.id === c.id ? { ...x, isActive: next } : x)))
            recordAudit({ action: 'SUPPORT_CHANNEL_TOGGLED', targetType: 'SupportChannel', targetId: c.id, after: { isActive: next } })
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (c) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(c)} aria-label="Edit channel" title="Edit channel">
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm text-danger" onClick={() => setDeleteTarget(c)} aria-label="Delete channel" title="Delete channel">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Support Channels"
        subtitle="Control official contact cards and the live 'Online now' indicator on /support."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Channel
          </button>
        }
      />
      <section className="card">
        <DataTable columns={columns} rows={sorted} getRowKey={(c) => c.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Support Channel' : 'Add Support Channel'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save Channel
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Platform</span>
              <select className="select" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value as SupportPlatform })}>
                {Object.values(SupportPlatform).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Sort Order</span>
              <input className="input" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
            </label>
          </div>
          <label className="field">
            <span className="field-label">
              Nickname<span className="field-required">*</span>
            </span>
            <input className="input" value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">
              Handle / Number<span className="field-required">*</span>
            </span>
            <input className="input" value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">
              URL<span className="field-required">*</span>
            </span>
            <input className="input" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
          </label>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete support channel?"
        description={deleteTarget ? `Remove "${deleteTarget.nickname}"?` : ''}
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          setSupportChannels((prev) => prev.filter((c) => c.id !== deleteTarget.id))
          recordAudit({ action: 'SUPPORT_CHANNEL_DELETED', targetType: 'SupportChannel', targetId: deleteTarget.id })
          setDeleteTarget(null)
          toast.success('Support channel removed')
        }}
      />
    </div>
  )
}

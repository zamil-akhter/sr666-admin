import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatDateShort, generateId } from '@/lib/format'
import { BannerActionType } from '@/types/enums'
import type { BannerItem } from '@/types/models'

const EMPTY_BANNER: Omit<BannerItem, 'id'> = {
  title: '',
  subtitle: '',
  imageUrl: '',
  mobileImageUrl: '',
  actionType: BannerActionType.ROUTE,
  actionValue: '',
  sortOrder: 1,
  isActive: true,
}

export function BannersPage() {
  const { banners, setBanners, recordAudit } = useAdminData()
  const [editing, setEditing] = useState<BannerItem | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<Omit<BannerItem, 'id'>>(EMPTY_BANNER)
  const [deleteTarget, setDeleteTarget] = useState<BannerItem | null>(null)

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_BANNER, sortOrder: banners.length + 1 })
    setModalOpen(true)
  }

  const openEdit = (item: BannerItem) => {
    setEditing(item)
    setForm({
      title: item.title,
      subtitle: item.subtitle ?? '',
      imageUrl: item.imageUrl,
      mobileImageUrl: item.mobileImageUrl ?? '',
      actionType: item.actionType,
      actionValue: item.actionValue ?? '',
      sortOrder: item.sortOrder,
      startsAt: item.startsAt,
      endsAt: item.endsAt,
      isActive: item.isActive,
    })
    setModalOpen(true)
  }

  const saveBanner = () => {
    if (!form.title.trim() || !form.imageUrl.trim()) {
      toast.error('Title and desktop image URL are required.')
      return
    }
    if (editing) {
      setBanners((prev) => prev.map((b) => (b.id === editing.id ? { ...editing, ...form } : b)))
      recordAudit({ action: 'BANNER_UPDATED', targetType: 'Banner', targetId: editing.id, before: { title: editing.title }, after: { title: form.title } })
      toast.success('Banner updated')
    } else {
      const created: BannerItem = { id: generateId('bn'), ...form }
      setBanners((prev) => [...prev, created])
      recordAudit({ action: 'BANNER_CREATED', targetType: 'Banner', targetId: created.id, after: { title: created.title } })
      toast.success('Banner created')
    }
    setModalOpen(false)
  }

  const sorted = [...banners].sort((a, b) => a.sortOrder - b.sortOrder)

  const columns: TableColumn<BannerItem>[] = [
    {
      key: 'banner',
      header: 'Banner',
      render: (b) => (
        <div className="row-flex">
          <img src={b.imageUrl} alt={b.title} className="thumb" style={{ width: 88, height: 38 }} />
          <div>
            <div className="cell-primary">{b.title}</div>
            <div className="cell-secondary">{b.subtitle || 'No subtitle'}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (b) => (
        <div>
          <Badge tone="neutral">{b.actionType}</Badge>
          {b.actionValue && <div className="cell-secondary mono">{b.actionValue}</div>}
        </div>
      ),
    },
    {
      key: 'schedule',
      header: 'Schedule',
      render: (b) => <span className="text-secondary">{b.startsAt || b.endsAt ? `${formatDateShort(b.startsAt)} → ${formatDateShort(b.endsAt)}` : 'Always on'}</span>,
    },
    { key: 'sortOrder', header: 'Order', render: (b) => <strong>#{b.sortOrder}</strong> },
    {
      key: 'active',
      header: 'Active',
      render: (b) => (
        <Switch
          checked={b.isActive}
          label={`Toggle ${b.title}`}
          onChange={(next) => {
            setBanners((prev) => prev.map((x) => (x.id === b.id ? { ...x, isActive: next } : x)))
            recordAudit({ action: 'BANNER_TOGGLED', targetType: 'Banner', targetId: b.id, after: { isActive: next } })
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (b) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(b)} aria-label="Edit banner" title="Edit banner">
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm text-danger" onClick={() => setDeleteTarget(b)} aria-label="Delete banner" title="Delete banner">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Banners"
        subtitle="Manage home carousel banners, deep links, schedule windows, and ordering."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Banner
          </button>
        }
      />
      <section className="card">
        <DataTable columns={columns} rows={sorted} getRowKey={(b) => b.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Banner' : 'Add Banner'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={saveBanner}>
              Save Banner
            </button>
          </>
        }
      >
        <div className="stack-md">
          <label className="field">
            <span className="field-label">
              Title<span className="field-required">*</span>
            </span>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">Subtitle</span>
            <input className="input" value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">
              Desktop Image URL<span className="field-required">*</span>
            </span>
            <input className="input" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">Mobile Image URL</span>
            <input className="input" value={form.mobileImageUrl} onChange={(e) => setForm({ ...form, mobileImageUrl: e.target.value })} />
          </label>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Action Type</span>
              <select className="select" value={form.actionType} onChange={(e) => setForm({ ...form, actionType: e.target.value as BannerActionType })}>
                {Object.values(BannerActionType).map((t) => (
                  <option key={t} value={t}>
                    {t}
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
            <span className="field-label">Action Value (route / promo slug / URL)</span>
            <input className="input" value={form.actionValue} onChange={(e) => setForm({ ...form, actionValue: e.target.value })} />
          </label>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete banner?"
        description={deleteTarget ? `Remove "${deleteTarget.title}" from the home carousel?` : ''}
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          setBanners((prev) => prev.filter((b) => b.id !== deleteTarget.id))
          recordAudit({ action: 'BANNER_DELETED', targetType: 'Banner', targetId: deleteTarget.id, before: { title: deleteTarget.title } })
          setDeleteTarget(null)
          toast.success('Banner deleted')
        }}
      />
    </div>
  )
}

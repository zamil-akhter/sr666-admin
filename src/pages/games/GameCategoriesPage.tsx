import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Switch } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { generateId } from '@/lib/format'
import type { GameCategoryItem } from '@/types/models'

export function GameCategoriesPage() {
  const { gameCategories, setGameCategories, recordAudit } = useAdminData()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<GameCategoryItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<GameCategoryItem | null>(null)
  const [form, setForm] = useState({ slug: '', name: '', iconKey: '', sortOrder: 1, isActive: true })

  const openCreate = () => {
    setEditing(null)
    setForm({ slug: '', name: '', iconKey: '', sortOrder: gameCategories.length + 1, isActive: true })
    setModalOpen(true)
  }

  const openEdit = (item: GameCategoryItem) => {
    setEditing(item)
    setForm({ slug: item.slug, name: item.name, iconKey: item.iconKey ?? '', sortOrder: item.sortOrder, isActive: item.isActive })
    setModalOpen(true)
  }

  const save = () => {
    if (!form.slug.trim() || !form.name.trim()) {
      toast.error('Slug and name are required.')
      return
    }
    const cleanSlug = form.slug.trim().toLowerCase().replace(/\s+/g, '-')
    if (editing) {
      setGameCategories((prev) => prev.map((c) => (c.id === editing.id ? { ...editing, ...form, slug: cleanSlug } : c)))
      recordAudit({ action: 'GAME_CATEGORY_UPDATED', targetType: 'GameCategory', targetId: editing.id, after: { name: form.name, slug: cleanSlug } })
      toast.success('Category updated')
    } else {
      const created: GameCategoryItem = { id: generateId('cat'), ...form, slug: cleanSlug }
      setGameCategories((prev) => [...prev, created])
      recordAudit({ action: 'GAME_CATEGORY_CREATED', targetType: 'GameCategory', targetId: created.id, after: { name: created.name } })
      toast.success('Category created')
    }
    setModalOpen(false)
  }

  const sorted = [...gameCategories].sort((a, b) => a.sortOrder - b.sortOrder)

  const columns: TableColumn<GameCategoryItem>[] = [
    { key: 'order', header: 'Order', width: '90px', render: (c) => <strong>#{c.sortOrder}</strong> },
    { key: 'name', header: 'Name', render: (c) => <span className="cell-primary">{c.name}</span> },
    { key: 'slug', header: 'Slug', render: (c) => <span className="mono text-secondary">{c.slug}</span> },
    { key: 'icon', header: 'Icon Key', render: (c) => <span className="text-muted">{c.iconKey || '—'}</span> },
    {
      key: 'active',
      header: 'Active',
      render: (c) => (
        <Switch
          checked={c.isActive}
          label={`Toggle ${c.name}`}
          onChange={(next) => {
            setGameCategories((prev) => prev.map((x) => (x.id === c.id ? { ...x, isActive: next } : x)))
            recordAudit({ action: 'GAME_CATEGORY_TOGGLED', targetType: 'GameCategory', targetId: c.id, after: { isActive: next } })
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
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(c)} aria-label="Edit category" title="Edit category">
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm text-danger" onClick={() => setDeleteTarget(c)} aria-label="Delete category" title="Delete category">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Game Categories"
        subtitle="Manage home lobby tabs and category ordering."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Category
          </button>
        }
      />
      <section className="card">
        <DataTable columns={columns} rows={sorted} getRowKey={(c) => c.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Category' : 'Add Category'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save Category
            </button>
          </>
        }
      >
        <div className="stack-md">
          <label className="field">
            <span className="field-label">
              Name<span className="field-required">*</span>
            </span>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">
              Slug<span className="field-required">*</span>
            </span>
            <input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="e.g. crash-games" />
          </label>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Icon Key</span>
              <input className="input" value={form.iconKey} onChange={(e) => setForm({ ...form, iconKey: e.target.value })} placeholder="rocket" />
            </label>
            <label className="field">
              <span className="field-label">Sort Order</span>
              <input className="input" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
            </label>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete category?"
        description={deleteTarget ? `Remove "${deleteTarget.name}"?` : ''}
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          setGameCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id))
          recordAudit({ action: 'GAME_CATEGORY_DELETED', targetType: 'GameCategory', targetId: deleteTarget.id })
          setDeleteTarget(null)
          toast.success('Category removed')
        }}
      />
    </div>
  )
}

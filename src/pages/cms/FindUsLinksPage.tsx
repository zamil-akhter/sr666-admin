import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, ExternalLink, Globe, GripVertical, Link2, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Controls'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { copyToClipboard } from '@/lib/format'
import {
  createAdminFindUsLinkApi,
  deleteAdminFindUsLinkApi,
  getAdminFindUsLinksApi,
  reorderAdminFindUsLinksApi,
  updateAdminFindUsLinkApi,
  type AdminFindUsLinkItem,
} from '@/services/adminApi'
import { FindUsLinkType } from '@/types/enums'
import './FindUsLinksPage.css'

function normalizeExternalHref(raw: string): string {
  const trimmed = raw.trim()
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function sortByOrder(list: AdminFindUsLinkItem[]): AdminFindUsLinkItem[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder)
}

interface LinkSectionProps {
  type: FindUsLinkType
  title: string
  subtitle: string
  addLabel: string
  items: AdminFindUsLinkItem[]
  loading: boolean
  savingOrder: boolean
  togglingId: string | null
  searchActive: boolean
  onAdd: () => void
  onEdit: (item: AdminFindUsLinkItem) => void
  onDelete: (item: AdminFindUsLinkItem) => void
  onToggleActive: (item: AdminFindUsLinkItem, next: boolean) => void
  onCopy: (url: string) => void
  onReorder: (type: FindUsLinkType, nextOrdered: AdminFindUsLinkItem[]) => void
}

function LinkSectionCard({
  type,
  title,
  subtitle,
  addLabel,
  items,
  loading,
  savingOrder,
  togglingId,
  searchActive,
  onAdd,
  onEdit,
  onDelete,
  onToggleActive,
  onCopy,
  onReorder,
}: LinkSectionProps) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const canReorder = !searchActive && !savingOrder && items.length > 1
  const isOfficial = type === FindUsLinkType.OFFICIAL

  const handleDrop = (targetId: string) => {
    const sourceId = dragId
    setDragId(null)
    setOverId(null)
    if (!sourceId || sourceId === targetId || !canReorder) return

    const fromIndex = items.findIndex((i) => i.id === sourceId)
    const toIndex = items.findIndex((i) => i.id === targetId)
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return

    const next = [...items]
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    onReorder(type, next)
  }

  const moveStep = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta
    if (!canReorder || targetIndex < 0 || targetIndex >= items.length) return
    const next = [...items]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    onReorder(type, next)
  }

  return (
    <section className="card">
      <div className="fu-section-head">
        <div className="fu-section-title-wrap">
          <div className={`fu-section-icon ${isOfficial ? '' : 'fu-section-icon--mirror'}`}>
            {isOfficial ? <Globe size={17} /> : <Link2 size={17} />}
          </div>
          <div>
            <div className="row-flex" style={{ gap: 8, flexWrap: 'wrap' }}>
              <h2 className="card-title">{title}</h2>
              <Badge tone={isOfficial ? 'accent' : 'info'}>{items.length}</Badge>
            </div>
            <p className="card-subtitle">{subtitle}</p>
          </div>
        </div>

        <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
          <Plus size={15} /> {addLabel}
        </button>
      </div>

      {loading ? (
        <div className="fu-list">
          {[1, 2].map((n) => (
            <div key={n} className="fu-row">
              <div className="skeleton-bar" style={{ width: '60%', height: 18 }} />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="fu-empty">
          {searchActive ? 'No matching URLs in this section.' : `No ${title.toLowerCase()} added yet.`}
        </div>
      ) : (
        <>
          <div className="fu-list">
            {items.map((item, index) => {
              const isDragging = dragId === item.id
              const isOver = overId === item.id && dragId !== null && dragId !== item.id
              return (
                <div
                  key={item.id}
                  draggable={canReorder}
                  onDragStart={(e) => {
                    if (!canReorder) return
                    setDragId(item.id)
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', item.id)
                  }}
                  onDragOver={(e) => {
                    if (!canReorder || !dragId || dragId === item.id) return
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    setOverId(item.id)
                  }}
                  onDragLeave={() => {
                    setOverId((prev) => (prev === item.id ? null : prev))
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    handleDrop(item.id)
                  }}
                  onDragEnd={() => {
                    setDragId(null)
                    setOverId(null)
                  }}
                  className={`fu-row ${isDragging ? 'fu-row--dragging' : ''} ${isOver ? 'fu-row--over' : ''}`}
                >
                  <span
                    className="fu-drag-handle"
                    title={canReorder ? 'Drag to reorder' : searchActive ? 'Clear search to reorder' : undefined}
                    aria-hidden="true"
                  >
                    <GripVertical size={16} />
                  </span>

                  <span className="fu-order-pill">{String(index + 1).padStart(2, '0')}</span>

                  <div className="fu-row-main">
                    <div className="fu-url-line">
                      <span className="fu-url-text">{item.url}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        aria-label={`Copy ${item.url}`}
                        title="Copy URL"
                        onClick={() => onCopy(item.url)}
                      >
                        <Copy size={13} />
                      </button>
                      <a
                        href={normalizeExternalHref(item.url)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost btn-icon btn-sm"
                        aria-label={`Open ${item.url}`}
                        title="Open in new tab"
                      >
                        <ExternalLink size={13} />
                      </a>
                    </div>
                    {item.label ? <div className="cell-secondary">{item.label}</div> : null}
                  </div>

                  <div className="fu-row-actions">
                    <div className="fu-move-btns">
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        disabled={!canReorder || index === 0}
                        aria-label={`Move ${item.url} up`}
                        title="Move up"
                        onClick={() => moveStep(index, -1)}
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        disabled={!canReorder || index === items.length - 1}
                        aria-label={`Move ${item.url} down`}
                        title="Move down"
                        onClick={() => moveStep(index, 1)}
                      >
                        <ArrowDown size={14} />
                      </button>
                    </div>

                    <div className="row-flex" style={{ gap: 6 }}>
                      <Switch
                        checked={item.isActive}
                        disabled={togglingId === item.id}
                        label={`Toggle visibility for ${item.url}`}
                        onChange={(next) => onToggleActive(item, next)}
                      />
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm"
                        aria-label="Edit link"
                        title="Edit link"
                        onClick={() => onEdit(item)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon btn-sm text-danger"
                        aria-label="Delete link"
                        title="Delete link"
                        onClick={() => onDelete(item)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          {canReorder && (
            <div className="fu-drag-hint">
              Drag rows using the grip handle (or use arrows on mobile) to change display order.
            </div>
          )}
        </>
      )}
    </section>
  )
}

export function FindUsLinksPage() {
  const [items, setItems] = useState<AdminFindUsLinkItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [savingOrderType, setSavingOrderType] = useState<FindUsLinkType | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<AdminFindUsLinkItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminFindUsLinkItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const [form, setForm] = useState({
    type: FindUsLinkType.OFFICIAL as FindUsLinkType,
    label: '',
    url: '',
    sortOrder: 0,
    isActive: true,
  })

  const loadLinks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminFindUsLinksApi()
      setItems(res.items)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load Find Us links.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getAdminFindUsLinksApi()
      .then((res) => {
        if (cancelled) return
        setItems(res.items)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load Find Us links.')
        setItems([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const trimmedSearch = search.trim().toLowerCase()
  const searchActive = trimmedSearch.length > 0

  const officialItems = useMemo(() => {
    const filtered = items.filter((i) => i.type === FindUsLinkType.OFFICIAL)
    const matched = searchActive
      ? filtered.filter(
          (i) => i.url.toLowerCase().includes(trimmedSearch) || i.label.toLowerCase().includes(trimmedSearch),
        )
      : filtered
    return sortByOrder(matched)
  }, [items, searchActive, trimmedSearch])

  const mirrorItems = useMemo(() => {
    const filtered = items.filter((i) => i.type === FindUsLinkType.MIRROR)
    const matched = searchActive
      ? filtered.filter(
          (i) => i.url.toLowerCase().includes(trimmedSearch) || i.label.toLowerCase().includes(trimmedSearch),
        )
      : filtered
    return sortByOrder(matched)
  }, [items, searchActive, trimmedSearch])

  const openCreate = (defaultType: FindUsLinkType) => {
    setEditing(null)
    const countInSection = items.filter((i) => i.type === defaultType).length
    setForm({
      type: defaultType,
      label: '',
      url: '',
      sortOrder: countInSection,
      isActive: true,
    })
    setModalOpen(true)
  }

  const openEdit = (item: AdminFindUsLinkItem) => {
    setEditing(item)
    setForm({
      type: item.type,
      label: item.label || '',
      url: item.url,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.url.trim()) {
      toast.error('URL / domain is required.')
      return
    }
    if (form.type === FindUsLinkType.MIRROR && !form.label.trim()) {
      toast.error('Please enter a label (e.g. Home URL1) for mirror URLs.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        type: form.type,
        label: form.label.trim() || undefined,
        url: form.url.trim(),
        sortOrder: Number.isFinite(form.sortOrder) && form.sortOrder >= 0 ? Math.trunc(form.sortOrder) : 0,
        isActive: form.isActive,
      }

      if (editing) {
        const updated = await updateAdminFindUsLinkApi(editing.id, payload)
        setItems((prev) => prev.map((row) => (row.id === editing.id ? updated : row)))
        toast.success('Find Us link updated')
      } else {
        const created = await createAdminFindUsLinkApi(payload)
        setItems((prev) => [...prev, created])
        toast.success('Find Us link added')
      }
      setModalOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save Find Us link.')
    } finally {
      setSaving(false)
    }
  }

  const handleReorder = async (type: FindUsLinkType, nextOrdered: AdminFindUsLinkItem[]) => {
    const previousItems = items
    const reindexed = nextOrdered.map((item, idx) => ({ ...item, sortOrder: idx }))
    const otherSection = items.filter((i) => i.type !== type)

    setItems([...otherSection, ...reindexed])
    setSavingOrderType(type)

    try {
      const res = await reorderAdminFindUsLinksApi(
        type,
        reindexed.map((i) => i.id),
      )
      setItems((prev) => [...prev.filter((i) => i.type !== type), ...res.items])
      toast.success(
        type === FindUsLinkType.OFFICIAL
          ? 'Official Domains order updated'
          : 'Mirror URLs order updated',
      )
    } catch (err) {
      setItems(previousItems)
      toast.error(err instanceof Error ? err.message : 'Failed to save new order.')
    } finally {
      setSavingOrderType(null)
    }
  }

  const handleToggleActive = async (item: AdminFindUsLinkItem, next: boolean) => {
    setTogglingId(item.id)
    try {
      const updated = await updateAdminFindUsLinkApi(item.id, { isActive: next })
      setItems((prev) => prev.map((row) => (row.id === item.id ? updated : row)))
      toast.info(`${item.url} ${next ? 'enabled' : 'hidden'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update visibility.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAdminFindUsLinkApi(deleteTarget.id)
      setItems((prev) => prev.filter((row) => row.id !== deleteTarget.id))
      setDeleteTarget(null)
      toast.success('Find Us link deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete Find Us link.')
    } finally {
      setDeleting(false)
    }
  }

  const handleCopy = (value: string) => {
    void copyToClipboard(value).then((ok) => {
      if (ok) toast.success('Copied to clipboard')
      else toast.error('Could not copy URL')
    })
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="Find Us URLs"
        subtitle="Manage official domains and backup mirror URLs in separate sections. Drag rows to control the exact order shown to users."
        mode="live"
        actions={
          <button type="button" className="btn btn-secondary" onClick={() => void loadLinks()} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      <div className="card" style={{ padding: '12px 16px' }}>
        <div className="input-with-icon" style={{ maxWidth: 420 }}>
          <Search size={15} />
          <input
            type="text"
            className="input"
            placeholder="Filter official domains or mirror URLs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Section 1: Official Domains (Top) */}
      <LinkSectionCard
        type={FindUsLinkType.OFFICIAL}
        title="Official Domains"
        subtitle="Primary brand domains shown at the top of the Find us modal."
        addLabel="Add Domain"
        items={officialItems}
        loading={loading}
        savingOrder={savingOrderType === FindUsLinkType.OFFICIAL}
        togglingId={togglingId}
        searchActive={searchActive}
        onAdd={() => openCreate(FindUsLinkType.OFFICIAL)}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
        onToggleActive={(item, next) => void handleToggleActive(item, next)}
        onCopy={handleCopy}
        onReorder={(type, nextOrdered) => void handleReorder(type, nextOrdered)}
      />

      {/* Section 2: Mirror URLs (Below) */}
      <LinkSectionCard
        type={FindUsLinkType.MIRROR}
        title="Mirror URLs"
        subtitle="Backup alternate URLs with labels shown below Official Domains."
        addLabel="Add Mirror URL"
        items={mirrorItems}
        loading={loading}
        savingOrder={savingOrderType === FindUsLinkType.MIRROR}
        togglingId={togglingId}
        searchActive={searchActive}
        onAdd={() => openCreate(FindUsLinkType.MIRROR)}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
        onToggleActive={(item, next) => void handleToggleActive(item, next)}
        onCopy={handleCopy}
        onReorder={(type, nextOrdered) => void handleReorder(type, nextOrdered)}
      />

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Find Us URL' : form.type === FindUsLinkType.OFFICIAL ? 'Add Official Domain' : 'Add Mirror URL'}
        onClose={() => !saving && setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add URL'}
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Section Type</span>
              <select
                className="select"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as FindUsLinkType })}
              >
                <option value={FindUsLinkType.OFFICIAL}>Official Domain</option>
                <option value={FindUsLinkType.MIRROR}>Mirror URL</option>
              </select>
            </label>
            <label className="field">
              <span className="field-label">Sort Order</span>
              <input
                className="input"
                type="number"
                min={0}
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })}
              />
            </label>
          </div>

          <label className="field">
            <span className="field-label">
              Label{form.type === FindUsLinkType.MIRROR ? <span className="field-required">*</span> : null}
            </span>
            <input
              className="input"
              placeholder={form.type === FindUsLinkType.MIRROR ? 'e.g. Home URL1' : 'Optional label (e.g. Main Domain)'}
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
            />
          </label>

          <label className="field">
            <span className="field-label">
              Website / Domain URL<span className="field-required">*</span>
            </span>
            <input
              className="input mono"
              placeholder={form.type === FindUsLinkType.OFFICIAL ? 'e.g. sr666.game' : 'e.g. www.sr666a.com'}
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
          </label>

          <div className="row-between">
            <div>
              <div className="field-label">Visible on user app</div>
              <div className="cell-secondary">Inactive URLs stay hidden from the Find us modal.</div>
            </div>
            <Switch
              checked={form.isActive}
              label="Toggle link visibility"
              onChange={(next) => setForm({ ...form, isActive: next })}
            />
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Find Us URL?"
        description={deleteTarget ? `Remove "${deleteTarget.url}" permanently from the Find us modal?` : ''}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        tone="danger"
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}

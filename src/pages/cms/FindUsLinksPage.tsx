import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, ExternalLink, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { Switch, Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { copyToClipboard } from '@/lib/format'
import {
  createAdminFindUsLinkApi,
  deleteAdminFindUsLinkApi,
  getAdminFindUsLinksApi,
  updateAdminFindUsLinkApi,
  type AdminFindUsLinkItem,
} from '@/services/adminApi'
import { FindUsLinkType } from '@/types/enums'

type TabVal = 'ALL' | FindUsLinkType

function normalizeExternalHref(raw: string): string {
  const trimmed = raw.trim()
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export function FindUsLinksPage() {
  const [items, setItems] = useState<AdminFindUsLinkItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<TabVal>('ALL')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<AdminFindUsLinkItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminFindUsLinkItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const [form, setForm] = useState({
    type: FindUsLinkType.MIRROR as FindUsLinkType,
    label: '',
    url: '',
    sortOrder: 0,
    isActive: true,
  })

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 250)
    return () => clearTimeout(timer)
  }, [search])

  const loadLinks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminFindUsLinksApi({
        type: tab === 'ALL' ? '' : tab,
        search: debouncedSearch,
      })
      setItems(res.items)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load Find Us links.')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [tab, debouncedSearch])

  useEffect(() => {
    let cancelled = false
    getAdminFindUsLinksApi({
      type: tab === 'ALL' ? '' : tab,
      search: debouncedSearch,
    })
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
  }, [tab, debouncedSearch])

  const openCreate = () => {
    setEditing(null)
    const defaultType = tab === FindUsLinkType.OFFICIAL ? FindUsLinkType.OFFICIAL : FindUsLinkType.MIRROR
    setForm({
      type: defaultType,
      label: '',
      url: '',
      sortOrder: items.length + 1,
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
        await createAdminFindUsLinkApi(payload)
        toast.success('Find Us link added')
        await loadLinks()
      }
      setModalOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save Find Us link.')
    } finally {
      setSaving(false)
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

  const counts = useMemo(
    () => ({
      all: items.length,
      official: items.filter((i) => i.type === FindUsLinkType.OFFICIAL).length,
      mirror: items.filter((i) => i.type === FindUsLinkType.MIRROR).length,
    }),
    [items],
  )

  const columns: TableColumn<AdminFindUsLinkItem>[] = [
    {
      key: 'url',
      header: 'Website / URL',
      render: (item) => (
        <div>
          <div className="row-flex" style={{ gap: 6 }}>
            <span className="cell-primary mono">{item.url}</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              aria-label={`Copy ${item.url}`}
              onClick={(e) => {
                e.stopPropagation()
                handleCopy(item.url)
              }}
            >
              <Copy size={13} />
            </button>
            <a
              href={normalizeExternalHref(item.url)}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost btn-icon btn-sm"
              aria-label={`Open ${item.url}`}
              onClick={(e) => e.stopPropagation()}
            >
              <ExternalLink size={13} />
            </a>
          </div>
          {item.label ? <div className="cell-secondary">{item.label}</div> : null}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Section',
      render: (item) => (
        <Badge tone={item.type === FindUsLinkType.OFFICIAL ? 'accent' : 'info'}>
          {item.type === FindUsLinkType.OFFICIAL ? 'Official Domain' : 'Mirror URL'}
        </Badge>
      ),
    },
    {
      key: 'sortOrder',
      header: 'Order',
      render: (item) => <span className="mono text-secondary">{item.sortOrder}</span>,
    },
    {
      key: 'active',
      header: 'Visible',
      render: (item) => (
        <Switch
          checked={item.isActive}
          disabled={togglingId === item.id}
          label={`Toggle visibility for ${item.url}`}
          onChange={(next) => void handleToggleActive(item, next)}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (item) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label="Edit link" onClick={() => openEdit(item)}>
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm text-danger" aria-label="Delete link" onClick={() => setDeleteTarget(item)}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Find Us URLs"
        subtitle="Manage official website domains and backup mirror URLs shown inside the user Profile → Find us modal."
        mode="live"
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => void loadLinks()} disabled={loading}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add URL
            </button>
          </>
        }
      />

      <section className="card">
        <div style={{ padding: '0 18px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={(next) => {
              setLoading(true)
              setTab(next)
            }}
            items={[
              { value: 'ALL', label: 'All Links', count: tab === 'ALL' ? counts.all : undefined },
              { value: FindUsLinkType.OFFICIAL, label: 'Official Domains', count: tab === 'ALL' ? counts.official : undefined },
              { value: FindUsLinkType.MIRROR, label: 'Mirror URLs', count: tab === 'ALL' ? counts.mirror : undefined },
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
                placeholder="Search label or domain..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={items}
          getRowKey={(row) => row.id}
          loading={loading}
          emptyTitle="No Find Us links yet"
          emptyDescription="Click 'Add URL' to add official domains or backup mirror URLs."
        />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Find Us URL' : 'Add Find Us URL'}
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

import { useState } from 'react'
import { Pencil, Plus, Search } from 'lucide-react'
import { toast } from 'react-toastify'
import { StatusBadge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatNumber, generateId } from '@/lib/format'
import { GameBadge } from '@/types/enums'
import type { GameItem } from '@/types/models'

export function GamesPage() {
  const { games, setGames, gameCategories, recordAudit } = useAdminData()
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<GameItem | null>(null)
  const [form, setForm] = useState({
    gameCode: '',
    categoryId: gameCategories[0]?.id ?? '',
    provider: '',
    title: '',
    thumbnailUrl: '',
    badge: '' as GameBadge | '',
    rtpPercent: 96.5,
    sortOrder: 1,
  })

  const filtered = games.filter((g) => {
    const matchCat = !catFilter || g.categoryId === catFilter
    const q = search.trim().toLowerCase()
    const matchSearch = !q || g.title.toLowerCase().includes(q) || g.provider.toLowerCase().includes(q) || g.gameCode.toLowerCase().includes(q)
    return matchCat && matchSearch
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ gameCode: '', categoryId: gameCategories[0]?.id ?? '', provider: '', title: '', thumbnailUrl: 'https://placehold.co/160x120/0f766e/ffffff?text=Game', badge: '', rtpPercent: 96.5, sortOrder: games.length + 1 })
    setModalOpen(true)
  }

  const openEdit = (g: GameItem) => {
    setEditing(g)
    setForm({ gameCode: g.gameCode, categoryId: g.categoryId, provider: g.provider, title: g.title, thumbnailUrl: g.thumbnailUrl, badge: g.badge ?? '', rtpPercent: g.rtpPercent ?? 96.5, sortOrder: g.sortOrder })
    setModalOpen(true)
  }

  const save = () => {
    if (!form.title.trim() || !form.gameCode.trim() || !form.provider.trim()) {
      toast.error('Title, game code, and provider are required.')
      return
    }
    if (editing) {
      setGames((prev) => prev.map((g) => (g.id === editing.id ? { ...editing, ...form } : g)))
      recordAudit({ action: 'GAME_UPDATED', targetType: 'Game', targetId: editing.id, after: { title: form.title } })
      toast.success('Game updated')
    } else {
      const created: GameItem = { id: generateId('gm'), ...form, isHot: false, isFeatured: false, isActive: true, playCount: 0 }
      setGames((prev) => [created, ...prev])
      recordAudit({ action: 'GAME_CREATED', targetType: 'Game', targetId: created.id, after: { gameCode: created.gameCode } })
      toast.success('Game added')
    }
    setModalOpen(false)
  }

  const toggleFlag = (g: GameItem, key: 'isHot' | 'isFeatured' | 'isActive', next: boolean) => {
    setGames((prev) => prev.map((x) => (x.id === g.id ? { ...x, [key]: next } : x)))
    recordAudit({ action: 'GAME_FLAG_UPDATED', targetType: 'Game', targetId: g.id, after: { [key]: next } })
  }

  const columns: TableColumn<GameItem>[] = [
    {
      key: 'game',
      header: 'Game',
      render: (g) => (
        <div className="row-flex">
          <img src={g.thumbnailUrl} alt={g.title} className="thumb" />
          <div>
            <div className="row-flex">
              <span className="cell-primary">{g.title}</span>
              {g.badge && <StatusBadge status={g.badge} />}
            </div>
            <div className="cell-secondary mono">{g.gameCode}</div>
          </div>
        </div>
      ),
    },
    { key: 'provider', header: 'Provider', render: (g) => g.provider },
    { key: 'category', header: 'Category', render: (g) => gameCategories.find((c) => c.id === g.categoryId)?.name ?? '—' },
    { key: 'rtp', header: 'RTP', render: (g) => (g.rtpPercent ? `${g.rtpPercent}%` : '—') },
    { key: 'plays', header: 'Plays', render: (g) => <strong>{formatNumber(g.playCount)}</strong> },
    { key: 'hot', header: 'Hot', render: (g) => <Switch checked={g.isHot} label="Hot" onChange={(v) => toggleFlag(g, 'isHot', v)} /> },
    { key: 'featured', header: 'Featured', render: (g) => <Switch checked={g.isFeatured} label="Featured" onChange={(v) => toggleFlag(g, 'isFeatured', v)} /> },
    { key: 'active', header: 'Active', render: (g) => <Switch checked={g.isActive} label="Active" onChange={(v) => toggleFlag(g, 'isActive', v)} /> },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (g) => (
        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(g)} aria-label="Edit game" title="Edit game">
          <Pencil size={15} />
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Games Catalog"
        subtitle="Manage thumbnails, RTP, badges, and Hot / Featured visibility."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Game
          </button>
        }
      />

      <section className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <div className="input-with-icon toolbar-search">
              <Search size={15} />
              <input className="input" placeholder="Search title, code, provider..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="select toolbar-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="">All categories</option>
              {gameCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(g) => g.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Game' : 'Add Game'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save Game
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Title*</span>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">Game Code*</span>
              <input className="input" value={form.gameCode} onChange={(e) => setForm({ ...form, gameCode: e.target.value.toUpperCase() })} />
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Provider*</span>
              <input className="input" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">Category</span>
              <select className="select" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                {gameCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="field">
            <span className="field-label">Thumbnail URL</span>
            <input className="input" value={form.thumbnailUrl} onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })} />
          </label>
          <div className="grid-3">
            <label className="field">
              <span className="field-label">Badge</span>
              <select className="select" value={form.badge} onChange={(e) => setForm({ ...form, badge: e.target.value as GameBadge | '' })}>
                <option value="">None</option>
                {Object.values(GameBadge).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">RTP %</span>
              <input className="input" type="number" step="0.01" value={form.rtpPercent} onChange={(e) => setForm({ ...form, rtpPercent: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span className="field-label">Order</span>
              <input className="input" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} />
            </label>
          </div>
        </div>
      </Modal>
    </div>
  )
}

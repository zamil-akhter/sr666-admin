import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CircleHelp,
  Eye,
  EyeOff,
  GripVertical,
  Info,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { Badge } from '@/components/ui/Badge'
import { Switch, Tabs, type TabOption } from '@/components/ui/Controls'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import {
  createAdminFaqApi,
  deleteAdminFaqApi,
  getAdminFaqsApi,
  reorderAdminFaqsApi,
  toggleAdminFaqStatusApi,
  updateAdminFaqApi,
  type AdminFaqItem,
} from '@/services/adminApi'
import { FaqCategory } from '@/types/enums'
import './FaqsPage.css'

type CategoryTab = 'ALL' | FaqCategory

const CATEGORY_LABELS: Record<FaqCategory, string> = {
  [FaqCategory.OTHER]: 'Other Questions',
  [FaqCategory.CASHOUT]: 'Cashout Questions',
  [FaqCategory.RELOAD]: 'Reload Questions',
  [FaqCategory.GAME]: 'Game Questions',
}

const CATEGORY_SHORT: Record<FaqCategory, string> = {
  [FaqCategory.OTHER]: 'Other',
  [FaqCategory.CASHOUT]: 'Cashout',
  [FaqCategory.RELOAD]: 'Reload',
  [FaqCategory.GAME]: 'Game',
}

const CATEGORY_ORDER: FaqCategory[] = [
  FaqCategory.OTHER,
  FaqCategory.CASHOUT,
  FaqCategory.RELOAD,
  FaqCategory.GAME,
]

function sortFaqs(list: AdminFaqItem[]): AdminFaqItem[] {
  return [...list].sort((a, b) => {
    const catDiff = CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
    if (catDiff !== 0) return catDiff
    return a.sortOrder - b.sortOrder
  })
}

export function FaqsPage() {
  const [faqs, setFaqs] = useState<AdminFaqItem[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<CategoryTab>('ALL')
  const [search, setSearch] = useState('')
  const [savingOrder, setSavingOrder] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<AdminFaqItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminFaqItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const [form, setForm] = useState({
    category: FaqCategory.OTHER as FaqCategory,
    question: '',
    answer: '',
    sortOrder: 0,
    isActive: true,
  })

  const loadFaqs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminFaqsApi()
      setFaqs(sortFaqs(res.items))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load FAQs.')
      setFaqs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getAdminFaqsApi()
      .then((res) => {
        if (cancelled) return
        setFaqs(sortFaqs(res.items))
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load FAQs.')
        setFaqs([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => {
    const total = faqs.length
    const visible = faqs.filter((f) => f.isActive).length
    const hidden = total - visible
    const categoriesUsed = new Set(faqs.map((f) => f.category)).size
    return { total, visible, hidden, categoriesUsed }
  }, [faqs])

  const tabItems = useMemo<TabOption<CategoryTab>[]>(() => {
    return [
      { value: 'ALL', label: 'All', count: faqs.length },
      ...CATEGORY_ORDER.map((cat) => ({
        value: cat,
        label: CATEGORY_SHORT[cat],
        count: faqs.filter((f) => f.category === cat).length,
      })),
    ]
  }, [faqs])

  const trimmedSearch = search.trim().toLowerCase()

  const visibleFaqs = useMemo(() => {
    return sortFaqs(faqs).filter((item) => {
      if (tab !== 'ALL' && item.category !== tab) return false
      if (!trimmedSearch) return true
      return (
        item.question.toLowerCase().includes(trimmedSearch) ||
        item.answer.toLowerCase().includes(trimmedSearch) ||
        CATEGORY_LABELS[item.category].toLowerCase().includes(trimmedSearch)
      )
    })
  }, [faqs, tab, trimmedSearch])

  const canReorder = tab !== 'ALL' && !trimmedSearch && !savingOrder && visibleFaqs.length > 1

  const openCreate = () => {
    setEditing(null)
    const defaultCategory = tab === 'ALL' ? FaqCategory.OTHER : tab
    const nextOrder = faqs.filter((f) => f.category === defaultCategory).length
    setForm({
      category: defaultCategory,
      question: '',
      answer: '',
      sortOrder: nextOrder,
      isActive: true,
    })
    setModalOpen(true)
  }

  const openEdit = (item: AdminFaqItem) => {
    setEditing(item)
    setForm({
      category: item.category,
      question: item.question,
      answer: item.answer,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.question.trim() || !form.answer.trim()) {
      toast.error('Question and answer are required.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        category: form.category,
        question: form.question.trim(),
        answer: form.answer.trim(),
        sortOrder: Number.isFinite(form.sortOrder) && form.sortOrder >= 0 ? Math.trunc(form.sortOrder) : 0,
        isActive: form.isActive,
      }
      if (editing) {
        const updated = await updateAdminFaqApi(editing.id, payload)
        setFaqs((prev) => sortFaqs(prev.map((f) => (f.id === editing.id ? updated : f))))
        toast.success('FAQ updated')
      } else {
        const created = await createAdminFaqApi(payload)
        setFaqs((prev) => sortFaqs([...prev, created]))
        toast.success('FAQ added to Help Center')
      }
      setModalOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save FAQ.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleStatus = async (item: AdminFaqItem, next: boolean) => {
    setTogglingId(item.id)
    try {
      const updated = await toggleAdminFaqStatusApi(item.id, next)
      setFaqs((prev) => prev.map((f) => (f.id === item.id ? updated : f)))
      toast.info(next ? 'FAQ is now visible on Help Center' : 'FAQ hidden from Help Center')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update FAQ visibility.')
    } finally {
      setTogglingId(null)
    }
  }

  const commitReorder = async (category: FaqCategory, nextOrdered: AdminFaqItem[]) => {
    const previous = faqs
    const reindexed = nextOrdered.map((item, idx) => ({ ...item, sortOrder: idx }))
    setFaqs((prev) => sortFaqs([...prev.filter((f) => f.category !== category), ...reindexed]))
    setSavingOrder(true)
    try {
      const res = await reorderAdminFaqsApi(
        category,
        reindexed.map((item) => item.id),
      )
      setFaqs((prev) => sortFaqs([...prev.filter((f) => f.category !== category), ...res.items]))
      toast.success(`${CATEGORY_SHORT[category]} FAQ order updated`)
    } catch (err) {
      setFaqs(previous)
      toast.error(err instanceof Error ? err.message : 'Failed to reorder FAQs.')
    } finally {
      setSavingOrder(false)
    }
  }

  const handleDrop = (targetId: string) => {
    const sourceId = dragId
    setDragId(null)
    setOverId(null)
    if (!sourceId || sourceId === targetId || !canReorder) return

    const fromIndex = visibleFaqs.findIndex((i) => i.id === sourceId)
    const toIndex = visibleFaqs.findIndex((i) => i.id === targetId)
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return

    const next = [...visibleFaqs]
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    void commitReorder(tab as FaqCategory, next)
  }

  const moveStep = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta
    if (!canReorder || targetIndex < 0 || targetIndex >= visibleFaqs.length) return
    const next = [...visibleFaqs]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    void commitReorder(tab as FaqCategory, next)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAdminFaqApi(deleteTarget.id)
      setFaqs((prev) => prev.filter((f) => f.id !== deleteTarget.id))
      setDeleteTarget(null)
      toast.success('FAQ deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete FAQ.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="FAQs"
        subtitle="Add custom Help Center questions and answers on top of the built-in user app FAQs."
        mode="live"
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => void loadFaqs()} disabled={loading}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add FAQ
            </button>
          </>
        }
      />

      <div className="faq-info-strip" role="note">
        <Info size={16} />
        <span>
          Built-in FAQs on the user app remain preserved. Active FAQs you add here are automatically appended under the matching category in Help Center.
        </span>
      </div>

      {/* KPI Summary */}
      <div className="faq-kpi-grid">
        <div className="faq-kpi-card">
          <div>
            <div className="faq-kpi-label">Admin FAQs</div>
            <div className="faq-kpi-value">
              <AnimatedNumber value={stats.total} />
            </div>
          </div>
          <span className="faq-kpi-icon">
            <CircleHelp size={18} />
          </span>
        </div>

        <div className="faq-kpi-card">
          <div>
            <div className="faq-kpi-label">Visible on App</div>
            <div className="faq-kpi-value">
              <AnimatedNumber value={stats.visible} />
            </div>
          </div>
          <span className="faq-kpi-icon">
            <Eye size={18} />
          </span>
        </div>

        <div className="faq-kpi-card">
          <div>
            <div className="faq-kpi-label">Hidden</div>
            <div className="faq-kpi-value">
              <AnimatedNumber value={stats.hidden} />
            </div>
          </div>
          <span className="faq-kpi-icon faq-kpi-icon--hidden">
            <EyeOff size={18} />
          </span>
        </div>

        <div className="faq-kpi-card">
          <div>
            <div className="faq-kpi-label">Categories Used</div>
            <div className="faq-kpi-value">
              <AnimatedNumber value={stats.categoriesUsed} suffix="/4" />
            </div>
          </div>
          <span className="faq-kpi-icon">
            <Layers size={18} />
          </span>
        </div>
      </div>

      {/* Main Card */}
      <section className="card">
        <div className="faq-toolbar">
          <Tabs<CategoryTab> active={tab} onChange={setTab} items={tabItems} />
          <div className="input-with-icon faq-search">
            <Search size={15} />
            <input
              type="text"
              className="input"
              placeholder="Search question or answer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="faq-list">
            {[1, 2, 3].map((n) => (
              <div key={n} className="faq-row">
                <div style={{ flex: 1 }}>
                  <div className="skeleton-bar" style={{ width: '48%', height: 15 }} />
                  <div className="skeleton-bar" style={{ width: '80%', height: 12, marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        ) : visibleFaqs.length === 0 ? (
          <div className="faq-empty">
            <p style={{ margin: 0 }}>
              {trimmedSearch || tab !== 'ALL'
                ? 'No admin FAQs match this filter.'
                : 'No custom FAQs added yet. Built-in Help Center FAQs are still visible to users.'}
            </p>
            {trimmedSearch || tab !== 'ALL' ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setTab('ALL')
                  setSearch('')
                }}
              >
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={15} /> Add FAQ
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="faq-list">
              {visibleFaqs.map((item, index) => {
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
                    className={`faq-row ${isDragging ? 'faq-row--dragging' : ''} ${isOver ? 'faq-row--over' : ''} ${!item.isActive ? 'faq-row--hidden' : ''}`}
                  >
                    <span
                      className={`faq-drag-handle ${canReorder ? '' : 'faq-drag-handle--disabled'}`}
                      title={canReorder ? 'Drag to reorder within this category' : 'Select a specific category and clear search to reorder'}
                      aria-hidden="true"
                    >
                      <GripVertical size={16} />
                    </span>

                    <span className="faq-order-pill">{String(index + 1).padStart(2, '0')}</span>

                    <div className="faq-row-main">
                      <div className="faq-title-line">
                        <span className="faq-question">{item.question}</span>
                        <Badge tone="accent">{CATEGORY_SHORT[item.category]}</Badge>
                        {!item.isActive && <Badge tone="neutral">Hidden</Badge>}
                      </div>
                      <div className="faq-answer">{item.answer}</div>
                    </div>

                    <div className="faq-row-controls">
                      <div className="faq-move-btns">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          disabled={!canReorder || index === 0}
                          aria-label="Move FAQ up"
                          title="Move up"
                          onClick={() => moveStep(index, -1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          disabled={!canReorder || index === visibleFaqs.length - 1}
                          aria-label="Move FAQ down"
                          title="Move down"
                          onClick={() => moveStep(index, 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>

                      <div className="faq-toggle-group" title="Show or hide FAQ in Help Center">
                        <span className="faq-toggle-label">Visible</span>
                        <Switch
                          checked={item.isActive}
                          disabled={togglingId === item.id}
                          label={`Toggle visibility for FAQ ${item.question}`}
                          onChange={(next) => void handleToggleStatus(item, next)}
                        />
                      </div>

                      <div className="faq-action-btns">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => openEdit(item)}
                          aria-label="Edit FAQ"
                          title="Edit FAQ"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm text-danger"
                          onClick={() => setDeleteTarget(item)}
                          aria-label="Delete FAQ"
                          title="Delete FAQ"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="faq-drag-hint">
              {canReorder
                ? `Drag rows using the grip handle (or arrows on mobile) to reorder ${CATEGORY_SHORT[tab as FaqCategory]} FAQs.`
                : 'Select a specific category tab (Other, Cashout, Reload, or Game) and clear search to reorder FAQs.'}
            </div>
          </>
        )}
      </section>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit FAQ' : 'Add FAQ'}
        onClose={() => !saving && setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add FAQ'}
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Category</span>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as FaqCategory })}
              >
                {CATEGORY_ORDER.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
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
              Question<span className="field-required">*</span>
            </span>
            <input
              className="input"
              placeholder="e.g. How long does a JazzCash deposit take?"
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
            />
          </label>

          <label className="field">
            <span className="field-label">
              Answer<span className="field-required">*</span>
            </span>
            <textarea
              className="textarea"
              rows={4}
              placeholder="Write a clear, concise answer for users..."
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
            />
          </label>

          <div className="faq-switch-row">
            <div>
              <div className="field-label">Visible in Help Center</div>
              <div className="cell-secondary">Hidden FAQs stay saved here without appearing on /support.</div>
            </div>
            <Switch
              checked={form.isActive}
              label="Toggle FAQ visibility"
              onChange={(next) => setForm({ ...form, isActive: next })}
            />
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete FAQ?"
        description={deleteTarget ? `Permanently remove "${deleteTarget.question}" from Help Center?` : ''}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        tone="danger"
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}

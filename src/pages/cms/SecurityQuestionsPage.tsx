import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  GripVertical,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldQuestion,
  Trash2,
  Users,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { Badge } from '@/components/ui/Badge'
import { Switch } from '@/components/ui/Controls'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { formatDateTime } from '@/lib/format'
import {
  createAdminSecurityQuestionApi,
  deleteAdminSecurityQuestionApi,
  getAdminSecurityQuestionsApi,
  reorderAdminSecurityQuestionsApi,
  toggleAdminSecurityQuestionStatusApi,
  type AdminSecurityQuestionItem,
} from '@/services/adminApi'
import './SecurityQuestionsPage.css'

function sortQuestions(list: AdminSecurityQuestionItem[]): AdminSecurityQuestionItem[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder)
}

export function SecurityQuestionsPage() {
  const [questions, setQuestions] = useState<AdminSecurityQuestionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [savingOrder, setSavingOrder] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  // Step 1: Add form modal
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [questionText, setQuestionText] = useState('')
  const [sortOrder, setSortOrder] = useState(0)
  const [isActive, setIsActive] = useState(true)

  // Step 2: Mandatory immutability confirmation modal
  const [confirmAddOpen, setConfirmAddOpen] = useState(false)
  const [creating, setCreating] = useState(false)

  // Delete confirmation modal (only allowed when usageCount === 0)
  const [deleteTarget, setDeleteTarget] = useState<AdminSecurityQuestionItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const loadQuestions = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminSecurityQuestionsApi()
      setQuestions(sortQuestions(res.items))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load security questions.')
      setQuestions([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getAdminSecurityQuestionsApi()
      .then((res) => {
        if (cancelled) return
        setQuestions(sortQuestions(res.items))
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load security questions.')
        setQuestions([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => {
    const total = questions.length
    const active = questions.filter((q) => q.isActive).length
    const inUse = questions.filter((q) => q.usageCount > 0).length
    const deletable = questions.filter((q) => q.canDelete).length
    return { total, active, inUse, deletable }
  }, [questions])

  const trimmedSearch = search.trim().toLowerCase()
  const visibleQuestions = useMemo(() => {
    if (!trimmedSearch) return sortQuestions(questions)
    return sortQuestions(questions).filter((q) => q.question.toLowerCase().includes(trimmedSearch))
  }, [questions, trimmedSearch])

  const canReorder = !trimmedSearch && !savingOrder && visibleQuestions.length > 1

  const openCreate = () => {
    setQuestionText('')
    setSortOrder(questions.length)
    setIsActive(true)
    setAddModalOpen(true)
  }

  const handleReviewBeforeAdd = () => {
    const normalized = questionText.trim().replace(/\s+/g, ' ')
    if (!normalized) {
      toast.error('Please enter the security question text.')
      return
    }
    if (normalized.length < 5) {
      toast.error('Question text is too short.')
      return
    }
    setQuestionText(normalized)
    setAddModalOpen(false)
    setConfirmAddOpen(true)
  }

  const handleConfirmCreate = async () => {
    setCreating(true)
    try {
      const created = await createAdminSecurityQuestionApi({
        question: questionText.trim(),
        sortOrder: Number.isFinite(sortOrder) && sortOrder >= 0 ? Math.trunc(sortOrder) : 0,
        isActive,
      })
      setQuestions((prev) => sortQuestions([...prev, created]))
      setConfirmAddOpen(false)
      setQuestionText('')
      toast.success('Security question added permanently')
    } catch (err) {
      setConfirmAddOpen(false)
      setAddModalOpen(true)
      toast.error(err instanceof Error ? err.message : 'Failed to create security question.')
    } finally {
      setCreating(false)
    }
  }

  const handleToggleStatus = async (item: AdminSecurityQuestionItem, next: boolean) => {
    setTogglingId(item.id)
    try {
      const updated = await toggleAdminSecurityQuestionStatusApi(item.id, next)
      setQuestions((prev) => prev.map((q) => (q.id === item.id ? updated : q)))
      toast.info(
        next
          ? 'Question enabled for new user setup'
          : 'Question hidden from new users (existing users remain unaffected)',
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update question status.')
    } finally {
      setTogglingId(null)
    }
  }

  const commitReorder = async (nextOrdered: AdminSecurityQuestionItem[]) => {
    const previous = questions
    const reindexed = nextOrdered.map((item, idx) => ({ ...item, sortOrder: idx }))
    setQuestions(reindexed)
    setSavingOrder(true)
    try {
      const res = await reorderAdminSecurityQuestionsApi(reindexed.map((item) => item.id))
      setQuestions(sortQuestions(res.items))
      toast.success('Security questions order updated')
    } catch (err) {
      setQuestions(previous)
      toast.error(err instanceof Error ? err.message : 'Failed to save new order.')
    } finally {
      setSavingOrder(false)
    }
  }

  const handleDrop = (targetId: string) => {
    const sourceId = dragId
    setDragId(null)
    setOverId(null)
    if (!sourceId || sourceId === targetId || !canReorder) return

    const fromIndex = visibleQuestions.findIndex((i) => i.id === sourceId)
    const toIndex = visibleQuestions.findIndex((i) => i.id === targetId)
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return

    const next = [...visibleQuestions]
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    void commitReorder(next)
  }

  const moveStep = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta
    if (!canReorder || targetIndex < 0 || targetIndex >= visibleQuestions.length) return
    const next = [...visibleQuestions]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    void commitReorder(next)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAdminSecurityQuestionApi(deleteTarget.id)
      setQuestions((prev) => prev.filter((q) => q.id !== deleteTarget.id))
      setDeleteTarget(null)
      toast.success('Unused security question deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete security question.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="Security Questions"
        subtitle="Immutable recovery questions referenced by user_security.securityQuestionId."
        mode="live"
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => void loadQuestions()} disabled={loading}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Question
            </button>
          </>
        }
      />

      {/* Permanent Safety Policy Notice */}
      <div className="sq-policy-banner" role="alert">
        <AlertTriangle size={18} />
        <div>
          <div className="sq-policy-title">Important Immutability & Deletion Rules</div>
          <ul className="sq-policy-list">
            <li>
              <strong>No Editing After Creation:</strong> Once a security question is added, its wording can never be edited. Please verify spelling carefully before confirming.
            </li>
            <li>
              <strong>Safe Deletion Only:</strong> A question can only be deleted if <strong>0 users</strong> have selected it. Once even one user uses a question, deletion is permanently blocked—use the <strong>Active</strong> toggle to hide it from new users instead.
            </li>
          </ul>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="sq-kpi-grid">
        <div className="sq-kpi-card">
          <div>
            <div className="sq-kpi-label">Total Questions</div>
            <div className="sq-kpi-value">
              <AnimatedNumber value={stats.total} />
            </div>
          </div>
          <span className="sq-kpi-icon">
            <ShieldQuestion size={18} />
          </span>
        </div>

        <div className="sq-kpi-card">
          <div>
            <div className="sq-kpi-label">Active for Users</div>
            <div className="sq-kpi-value">
              <AnimatedNumber value={stats.active} />
            </div>
          </div>
          <span className="sq-kpi-icon">
            <CheckCircle2 size={18} />
          </span>
        </div>

        <div className="sq-kpi-card">
          <div>
            <div className="sq-kpi-label">In Use (Locked)</div>
            <div className="sq-kpi-value">
              <AnimatedNumber value={stats.inUse} />
            </div>
          </div>
          <span className="sq-kpi-icon sq-kpi-icon--warning">
            <Users size={18} />
          </span>
        </div>

        <div className="sq-kpi-card">
          <div>
            <div className="sq-kpi-label">Unused (Deletable)</div>
            <div className="sq-kpi-value">
              <AnimatedNumber value={stats.deletable} />
            </div>
          </div>
          <span className="sq-kpi-icon">
            <Trash2 size={18} />
          </span>
        </div>
      </div>

      {/* Main List Card */}
      <section className="card">
        <div className="sq-toolbar">
          <div className="input-with-icon sq-search">
            <Search size={15} />
            <input
              type="text"
              className="input"
              placeholder="Search security questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="text-muted" style={{ fontSize: 12 }}>
            Showing {visibleQuestions.length} of {questions.length}
          </span>
        </div>

        {loading ? (
          <div className="sq-list">
            {[1, 2, 3].map((n) => (
              <div key={n} className="sq-row">
                <div style={{ flex: 1 }}>
                  <div className="skeleton-bar" style={{ width: '58%', height: 15 }} />
                  <div className="skeleton-bar" style={{ width: '32%', height: 12, marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        ) : visibleQuestions.length === 0 ? (
          <div className="sq-empty">
            <p style={{ margin: 0 }}>
              {trimmedSearch
                ? 'No security questions match your search.'
                : 'No security questions created yet. Add your first immutable question.'}
            </p>
            {trimmedSearch ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSearch('')}>
                Clear search
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={15} /> Add Question
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="sq-list">
              {visibleQuestions.map((item, index) => {
                const isDragging = dragId === item.id
                const isOver = overId === item.id && dragId !== null && dragId !== item.id
                const lockedByUsers = item.usageCount > 0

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
                    className={`sq-row ${isDragging ? 'sq-row--dragging' : ''} ${isOver ? 'sq-row--over' : ''} ${!item.isActive ? 'sq-row--hidden' : ''}`}
                  >
                    <span
                      className={`sq-drag-handle ${canReorder ? '' : 'sq-drag-handle--disabled'}`}
                      title={canReorder ? 'Drag to reorder' : 'Clear search to reorder'}
                      aria-hidden="true"
                    >
                      <GripVertical size={16} />
                    </span>

                    <span className="sq-order-pill">{String(index + 1).padStart(2, '0')}</span>

                    <div className="sq-row-main">
                      <div className="sq-question">{item.question}</div>
                      <div className="sq-meta-line">
                        <span className="sq-lock-pill" title="Security questions cannot be edited after creation">
                          <Lock size={11} /> Locked (No Edit)
                        </span>
                        {lockedByUsers ? (
                          <Badge tone="warning">
                            In use by {item.usageCount} {item.usageCount === 1 ? 'user' : 'users'}
                          </Badge>
                        ) : (
                          <Badge tone="success">Unused · Deletable</Badge>
                        )}
                        {!item.isActive && <Badge tone="neutral">Hidden</Badge>}
                        {item.createdAt && (
                          <span className="text-muted" style={{ fontSize: 11.5 }}>
                            Added {formatDateTime(item.createdAt)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="sq-row-controls">
                      <div className="sq-move-btns">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          disabled={!canReorder || index === 0}
                          aria-label="Move question up"
                          title="Move up"
                          onClick={() => moveStep(index, -1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          disabled={!canReorder || index === visibleQuestions.length - 1}
                          aria-label="Move question down"
                          title="Move down"
                          onClick={() => moveStep(index, 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>

                      <div className="sq-toggle-group" title="Show or hide question for new user setup">
                        <span className="sq-toggle-label">Active</span>
                        <Switch
                          checked={item.isActive}
                          disabled={togglingId === item.id}
                          label={`Toggle availability for ${item.question}`}
                          onChange={(next) => void handleToggleStatus(item, next)}
                        />
                      </div>

                      <button
                        type="button"
                        className={`btn btn-ghost btn-icon btn-sm text-danger ${lockedByUsers ? 'sq-delete-disabled' : ''}`}
                        disabled={lockedByUsers}
                        aria-label={
                          lockedByUsers
                            ? `Cannot delete: used by ${item.usageCount} user(s)`
                            : `Delete ${item.question}`
                        }
                        title={
                          lockedByUsers
                            ? `Cannot delete: used by ${item.usageCount} ${item.usageCount === 1 ? 'user' : 'users'}. Turn off Active to hide it instead.`
                            : 'Delete unused question'
                        }
                        onClick={() => {
                          if (!lockedByUsers) setDeleteTarget(item)
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="sq-drag-hint">
              {canReorder
                ? 'Drag rows using the grip handle (or arrows on mobile) to control question order in the user Security Center.'
                : 'Clear the search box to reorder security questions.'}
            </div>
          </>
        )}
      </section>

      {/* Step 1: Add Security Question Form */}
      <Modal
        open={addModalOpen}
        title="Add Security Question"
        onClose={() => setAddModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleReviewBeforeAdd}>
              Review & Continue
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="sq-policy-banner" role="note">
            <Lock size={16} />
            <div>
              <div className="sq-policy-title">Permanent Question Notice</div>
              <div className="text-secondary">
                Once saved, this question <strong>cannot be edited</strong>. It can only be deleted if <strong>0 users</strong> have used it.
              </div>
            </div>
          </div>

          <label className="field">
            <span className="field-label">
              Question Text<span className="field-required">*</span>
            </span>
            <input
              className="input"
              maxLength={200}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="e.g. What was the name of your first school?"
            />
          </label>

          <label className="field">
            <span className="field-label">Sort Order</span>
            <input
              className="input"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
            />
          </label>

          <div className="sq-switch-row">
            <div>
              <div className="field-label">Active for users</div>
              <div className="cell-secondary">Inactive questions stay hidden from new user setup.</div>
            </div>
            <Switch
              checked={isActive}
              label="Toggle active on creation"
              onChange={setIsActive}
            />
          </div>
        </div>
      </Modal>

      {/* Step 2: Mandatory Confirmation Before Permanent Add */}
      <Modal
        open={confirmAddOpen}
        title="Confirm Permanent Addition"
        onClose={() => !creating && (setConfirmAddOpen(false), setAddModalOpen(true))}
        footer={
          <>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={creating}
              onClick={() => {
                setConfirmAddOpen(false)
                setAddModalOpen(true)
              }}
            >
              Go Back & Check
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={creating}
              onClick={() => void handleConfirmCreate()}
            >
              {creating ? 'Adding...' : 'Yes, Add Permanently'}
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="sq-policy-banner" role="alert">
            <AlertTriangle size={18} />
            <div>
              <div className="sq-policy-title">Please confirm carefully before adding</div>
              <ul className="sq-policy-list">
                <li>
                  You will <strong>NOT be able to edit</strong> this question text after adding it.
                </li>
                <li>
                  Deletion is <strong>only allowed while 0 users</strong> have used it. Once a user selects this question, it can only be deactivated.
                </li>
              </ul>
            </div>
          </div>

          <div>
            <div className="field-label" style={{ marginBottom: 6 }}>
              Question to be added:
            </div>
            <div className="sq-confirm-preview">{questionText}</div>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation (only ever reachable when usageCount === 0) */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete unused security question?"
        description={
          deleteTarget
            ? `No users have selected "${deleteTarget.question}" yet. Permanently remove it?`
            : ''
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        tone="danger"
        onCancel={() => !deleting && setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}

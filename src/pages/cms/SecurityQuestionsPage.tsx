import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Switch } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatDateTime, generateId } from '@/lib/format'
import type { SecurityQuestionItem } from '@/types/models'

export function SecurityQuestionsPage() {
  const { securityQuestions, setSecurityQuestions, recordAudit } = useAdminData()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<SecurityQuestionItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SecurityQuestionItem | null>(null)
  const [question, setQuestion] = useState('')
  const [sortOrder, setSortOrder] = useState(1)

  const openCreate = () => {
    setEditing(null)
    setQuestion('')
    setSortOrder(securityQuestions.length + 1)
    setModalOpen(true)
  }

  const openEdit = (item: SecurityQuestionItem) => {
    setEditing(item)
    setQuestion(item.question)
    setSortOrder(item.sortOrder)
    setModalOpen(true)
  }

  const save = () => {
    if (!question.trim()) {
      toast.error('Question text is required.')
      return
    }
    const now = new Date().toISOString()
    if (editing) {
      setSecurityQuestions((prev) => prev.map((q) => (q.id === editing.id ? { ...q, question: question.trim(), sortOrder, updatedAt: now } : q)))
      recordAudit({ action: 'SECURITY_QUESTION_UPDATED', targetType: 'SecurityQuestion', targetId: editing.id, after: { question: question.trim() } })
      toast.success('Question updated')
    } else {
      const created: SecurityQuestionItem = { id: generateId('sq'), question: question.trim(), sortOrder, isActive: true, updatedAt: now }
      setSecurityQuestions((prev) => [...prev, created])
      recordAudit({ action: 'SECURITY_QUESTION_CREATED', targetType: 'SecurityQuestion', targetId: created.id, after: { question: created.question } })
      toast.success('Question added')
    }
    setModalOpen(false)
  }

  const sorted = [...securityQuestions].sort((a, b) => a.sortOrder - b.sortOrder)

  const columns: TableColumn<SecurityQuestionItem>[] = [
    { key: 'order', header: 'Order', width: '90px', render: (q) => <strong>#{q.sortOrder}</strong> },
    { key: 'question', header: 'Question', render: (q) => <span className="cell-primary">{q.question}</span> },
    { key: 'updatedAt', header: 'Updated', render: (q) => <span className="text-secondary">{formatDateTime(q.updatedAt)}</span> },
    {
      key: 'active',
      header: 'Active',
      render: (q) => (
        <Switch
          checked={q.isActive}
          label={`Toggle ${q.question}`}
          onChange={(next) => {
            setSecurityQuestions((prev) => prev.map((x) => (x.id === q.id ? { ...x, isActive: next, updatedAt: new Date().toISOString() } : x)))
            recordAudit({ action: 'SECURITY_QUESTION_TOGGLED', targetType: 'SecurityQuestion', targetId: q.id, after: { isActive: next } })
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (q) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(q)} aria-label="Edit question" title="Edit question">
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm text-danger" onClick={() => setDeleteTarget(q)} aria-label="Delete question" title="Delete question">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Security Questions"
        subtitle="Master question list referenced by user_security.securityQuestionId."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Question
          </button>
        }
      />
      <section className="card">
        <DataTable columns={columns} rows={sorted} getRowKey={(q) => q.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Security Question' : 'Add Security Question'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save Question
            </button>
          </>
        }
      >
        <div className="stack-md">
          <label className="field">
            <span className="field-label">
              Question Text<span className="field-required">*</span>
            </span>
            <input className="input" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. What was your first pet's name?" />
          </label>
          <label className="field">
            <span className="field-label">Sort Order</span>
            <input className="input" type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
          </label>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete security question?"
        description="Disable instead if existing users already reference this question."
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          setSecurityQuestions((prev) => prev.filter((q) => q.id !== deleteTarget.id))
          recordAudit({ action: 'SECURITY_QUESTION_DELETED', targetType: 'SecurityQuestion', targetId: deleteTarget.id })
          setDeleteTarget(null)
          toast.success('Security question removed')
        }}
      />
    </div>
  )
}

import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { Switch, Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { ConfirmModal, Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { generateId } from '@/lib/format'
import { FaqCategory } from '@/types/enums'
import type { FaqItem } from '@/types/models'

type TabVal = 'ALL' | FaqCategory

export function FaqsPage() {
  const { faqs, setFaqs, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<FaqItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null)
  const [form, setForm] = useState({ category: FaqCategory.RELOAD as FaqCategory, question: '', answer: '', sortOrder: 1, isActive: true })

  const filtered = (tab === 'ALL' ? faqs : faqs.filter((f) => f.category === tab)).sort((a, b) => a.sortOrder - b.sortOrder)

  const openCreate = () => {
    setEditing(null)
    setForm({ category: tab === 'ALL' ? FaqCategory.RELOAD : tab, question: '', answer: '', sortOrder: filtered.length + 1, isActive: true })
    setModalOpen(true)
  }

  const openEdit = (item: FaqItem) => {
    setEditing(item)
    setForm({ category: item.category, question: item.question, answer: item.answer, sortOrder: item.sortOrder, isActive: item.isActive })
    setModalOpen(true)
  }

  const save = () => {
    if (!form.question.trim() || !form.answer.trim()) {
      toast.error('Question and answer are required.')
      return
    }
    if (editing) {
      setFaqs((prev) => prev.map((f) => (f.id === editing.id ? { ...editing, ...form } : f)))
      recordAudit({ action: 'FAQ_UPDATED', targetType: 'Faq', targetId: editing.id, after: { question: form.question } })
      toast.success('FAQ updated')
    } else {
      const created: FaqItem = { id: generateId('faq'), ...form }
      setFaqs((prev) => [...prev, created])
      recordAudit({ action: 'FAQ_CREATED', targetType: 'Faq', targetId: created.id, after: { question: created.question } })
      toast.success('FAQ added')
    }
    setModalOpen(false)
  }

  const columns: TableColumn<FaqItem>[] = [
    {
      key: 'qa',
      header: 'Question & Answer',
      render: (f) => (
        <div style={{ maxWidth: 480 }}>
          <div className="cell-primary">{f.question}</div>
          <div className="cell-secondary truncate">{f.answer}</div>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (f) => <Badge tone="neutral">{f.category}</Badge> },
    { key: 'sortOrder', header: 'Order', render: (f) => `#${f.sortOrder}` },
    {
      key: 'active',
      header: 'Active',
      render: (f) => (
        <Switch
          checked={f.isActive}
          label={`Toggle FAQ ${f.id}`}
          onChange={(next) => {
            setFaqs((prev) => prev.map((x) => (x.id === f.id ? { ...x, isActive: next } : x)))
            recordAudit({ action: 'FAQ_TOGGLED', targetType: 'Faq', targetId: f.id, after: { isActive: next } })
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (f) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(f)} aria-label="Edit FAQ" title="Edit FAQ">
            <Pencil size={15} />
          </button>
          <button type="button" className="btn btn-ghost btn-icon btn-sm text-danger" onClick={() => setDeleteTarget(f)} aria-label="Delete FAQ" title="Delete FAQ">
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="FAQs"
        subtitle="Manage Help Center questions and answers shown in the user app."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add FAQ
          </button>
        }
      />
      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              { value: 'ALL', label: 'All', count: faqs.length },
              ...Object.values(FaqCategory).map((c) => ({ value: c, label: c, count: faqs.filter((f) => f.category === c).length })),
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(f) => f.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit FAQ' : 'Add FAQ'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save FAQ
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Category</span>
              <select className="select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FaqCategory })}>
                {Object.values(FaqCategory).map((c) => (
                  <option key={c} value={c}>
                    {c}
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
              Question<span className="field-required">*</span>
            </span>
            <input className="input" value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">
              Answer<span className="field-required">*</span>
            </span>
            <textarea className="textarea" rows={4} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
          </label>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete FAQ?"
        description={deleteTarget ? `Remove "${deleteTarget.question}"?` : ''}
        confirmLabel="Delete"
        tone="danger"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return
          setFaqs((prev) => prev.filter((f) => f.id !== deleteTarget.id))
          recordAudit({ action: 'FAQ_DELETED', targetType: 'Faq', targetId: deleteTarget.id })
          setDeleteTarget(null)
          toast.success('FAQ deleted')
        }}
      />
    </div>
  )
}

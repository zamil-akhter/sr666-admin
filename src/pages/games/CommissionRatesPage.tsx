import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import { Switch } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, generateId } from '@/lib/format'
import type { CommissionRateItem } from '@/types/models'

export function CommissionRatesPage() {
  const { commissionRates, setCommissionRates, recordAudit } = useAdminData()
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<CommissionRateItem | null>(null)
  const [form, setForm] = useState({ tierLevel: 1, categorySlug: 'slots', minTurnover: 1000, ratePercent: 1.0 })

  const openCreate = () => {
    setEditing(null)
    setForm({ tierLevel: 1, categorySlug: 'slots', minTurnover: 1000, ratePercent: 1.0 })
    setModalOpen(true)
  }

  const openEdit = (r: CommissionRateItem) => {
    setEditing(r)
    setForm({ tierLevel: r.tierLevel, categorySlug: r.categorySlug, minTurnover: r.minTurnover, ratePercent: r.ratePercent })
    setModalOpen(true)
  }

  const save = () => {
    if (form.ratePercent < 0 || form.ratePercent > 100) {
      toast.error('Rate percent must be between 0 and 100.')
      return
    }
    if (editing) {
      setCommissionRates((prev) => prev.map((r) => (r.id === editing.id ? { ...editing, ...form } : r)))
      recordAudit({ action: 'COMMISSION_RATE_UPDATED', targetType: 'CommissionRate', targetId: editing.id, after: form })
      toast.success('Commission rate updated')
    } else {
      const created: CommissionRateItem = { id: generateId('cr'), ...form, isActive: true }
      setCommissionRates((prev) => [...prev, created])
      recordAudit({ action: 'COMMISSION_RATE_CREATED', targetType: 'CommissionRate', targetId: created.id, after: form })
      toast.success('Commission rate added')
    }
    setModalOpen(false)
  }

  const columns: TableColumn<CommissionRateItem>[] = [
    { key: 'tier', header: 'Tier Level', render: (r) => <strong>Tier {r.tierLevel}</strong> },
    { key: 'category', header: 'Category Slug', render: (r) => <span className="mono">{r.categorySlug}</span> },
    { key: 'minTurnover', header: 'Min Turnover', render: (r) => formatCurrency(r.minTurnover) },
    { key: 'rate', header: 'Commission Rate', render: (r) => <strong className="text-success">{r.ratePercent}%</strong> },
    {
      key: 'active',
      header: 'Active',
      render: (r) => (
        <Switch
          checked={r.isActive}
          label={`Toggle tier ${r.tierLevel}`}
          onChange={(next) => {
            setCommissionRates((prev) => prev.map((x) => (x.id === r.id ? { ...x, isActive: next } : x)))
            recordAudit({ action: 'COMMISSION_RATE_TOGGLED', targetType: 'CommissionRate', targetId: r.id, after: { isActive: next } })
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (r) => (
        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(r)} aria-label="Edit rate" title="Edit rate">
          <Pencil size={15} />
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Commission Rates"
        subtitle="Configure referral commission percentages by tier and game category."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Rule
          </button>
        }
      />
      <section className="card">
        <DataTable columns={columns} rows={[...commissionRates].sort((a, b) => a.tierLevel - b.tierLevel)} getRowKey={(r) => r.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Commission Rule' : 'Add Commission Rule'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save Rule
            </button>
          </>
        }
      >
        <div className="stack-md">
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Tier Level</span>
              <input className="input" type="number" min={1} value={form.tierLevel} onChange={(e) => setForm({ ...form, tierLevel: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span className="field-label">Category Slug</span>
              <input className="input" value={form.categorySlug} onChange={(e) => setForm({ ...form, categorySlug: e.target.value.toLowerCase() })} />
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Min Turnover</span>
              <input className="input" type="number" value={form.minTurnover} onChange={(e) => setForm({ ...form, minTurnover: Number(e.target.value) })} />
            </label>
            <label className="field">
              <span className="field-label">Rate %</span>
              <input className="input" type="number" step="0.1" value={form.ratePercent} onChange={(e) => setForm({ ...form, ratePercent: Number(e.target.value) })} />
            </label>
          </div>
        </div>
      </Modal>
    </div>
  )
}

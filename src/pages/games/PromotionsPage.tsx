import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge } from '@/components/ui/Badge'
import { Switch, Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAdminData } from '@/context/AdminDataContext'
import { formatCurrency, formatDateShort, generateId } from '@/lib/format'
import { PromotionRewardType, PromotionTabType } from '@/types/enums'
import type { PromotionItem } from '@/types/models'

type TabVal = 'ALL' | PromotionTabType

export function PromotionsPage() {
  const { promotions, setPromotions, recordAudit } = useAdminData()
  const [tab, setTab] = useState<TabVal>('ALL')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<PromotionItem | null>(null)
  const [form, setForm] = useState({
    slug: '',
    tabType: PromotionTabType.EVENTS as PromotionTabType,
    title: '',
    summary: '',
    rulesText: '',
    rewardType: PromotionRewardType.FIXED as PromotionRewardType,
    rewardAmount: 0,
    rewardPercent: 0,
    sortOrder: 1,
  })

  const filtered = tab === 'ALL' ? promotions : promotions.filter((p) => p.tabType === tab)

  const openCreate = () => {
    setEditing(null)
    setForm({ slug: '', tabType: PromotionTabType.EVENTS, title: '', summary: '', rulesText: '', rewardType: PromotionRewardType.FIXED, rewardAmount: 500, rewardPercent: 0, sortOrder: promotions.length + 1 })
    setModalOpen(true)
  }

  const openEdit = (p: PromotionItem) => {
    setEditing(p)
    setForm({ slug: p.slug, tabType: p.tabType, title: p.title, summary: p.summary ?? '', rulesText: p.rulesText ?? '', rewardType: p.rewardType, rewardAmount: p.rewardAmount ?? 0, rewardPercent: p.rewardPercent ?? 0, sortOrder: p.sortOrder })
    setModalOpen(true)
  }

  const save = () => {
    if (!form.title.trim() || !form.slug.trim()) {
      toast.error('Title and slug are required.')
      return
    }
    if (editing) {
      setPromotions((prev) => prev.map((p) => (p.id === editing.id ? { ...editing, ...form } : p)))
      recordAudit({ action: 'PROMOTION_UPDATED', targetType: 'Promotion', targetId: editing.id, after: { title: form.title } })
      toast.success('Promotion updated')
    } else {
      const created: PromotionItem = { id: generateId('pr'), ...form, isActive: true }
      setPromotions((prev) => [created, ...prev])
      recordAudit({ action: 'PROMOTION_CREATED', targetType: 'Promotion', targetId: created.id, after: { slug: created.slug } })
      toast.success('Promotion created')
    }
    setModalOpen(false)
  }

  const columns: TableColumn<PromotionItem>[] = [
    {
      key: 'title',
      header: 'Promotion',
      render: (p) => (
        <div style={{ maxWidth: 360 }}>
          <div className="cell-primary">{p.title}</div>
          <div className="cell-secondary mono">{p.slug}</div>
        </div>
      ),
    },
    { key: 'tab', header: 'Tab', render: (p) => <Badge tone="accent">{p.tabType}</Badge> },
    {
      key: 'reward',
      header: 'Reward',
      render: (p) =>
        p.rewardType === PromotionRewardType.PERCENT ? `${p.rewardPercent ?? 0}%` : `${p.rewardType === PromotionRewardType.RANGE ? 'Up to ' : ''}${formatCurrency(p.rewardAmount ?? 0)}`,
    },
    { key: 'schedule', header: 'Schedule', render: (p) => (p.startsAt || p.endsAt ? `${formatDateShort(p.startsAt)} → ${formatDateShort(p.endsAt)}` : 'Ongoing') },
    {
      key: 'active',
      header: 'Active',
      render: (p) => (
        <Switch
          checked={p.isActive}
          label={`Toggle ${p.title}`}
          onChange={(next) => {
            setPromotions((prev) => prev.map((x) => (x.id === p.id ? { ...x, isActive: next } : x)))
            recordAudit({ action: 'PROMOTION_TOGGLED', targetType: 'Promotion', targetId: p.id, after: { isActive: next } })
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (p) => (
        <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => openEdit(p)} aria-label="Edit promotion" title="Edit promotion">
          <Pencil size={15} />
        </button>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Promotions"
        subtitle="Configure Events, Missions, Rebates, and VIP offers."
        mode="preview"
        actions={
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Promotion
          </button>
        }
      />
      <section className="card">
        <div style={{ padding: '0 16px' }}>
          <Tabs<TabVal>
            active={tab}
            onChange={setTab}
            items={[
              { value: 'ALL', label: 'All', count: promotions.length },
              ...Object.values(PromotionTabType).map((t) => ({ value: t, label: t, count: promotions.filter((p) => p.tabType === t).length })),
            ]}
          />
        </div>
        <DataTable columns={columns} rows={filtered} getRowKey={(p) => p.id} />
      </section>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Promotion' : 'Add Promotion'}
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Save Promotion
            </button>
          </>
        }
      >
        <div className="stack-md">
          <label className="field">
            <span className="field-label">Title*</span>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Slug*</span>
              <input className="input" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">Tab Type</span>
              <select className="select" value={form.tabType} onChange={(e) => setForm({ ...form, tabType: e.target.value as PromotionTabType })}>
                {Object.values(PromotionTabType).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid-2">
            <label className="field">
              <span className="field-label">Reward Type</span>
              <select className="select" value={form.rewardType} onChange={(e) => setForm({ ...form, rewardType: e.target.value as PromotionRewardType })}>
                {Object.values(PromotionRewardType).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            {form.rewardType === PromotionRewardType.PERCENT ? (
              <label className="field">
                <span className="field-label">Reward %</span>
                <input className="input" type="number" step="0.1" value={form.rewardPercent} onChange={(e) => setForm({ ...form, rewardPercent: Number(e.target.value) })} />
              </label>
            ) : (
              <label className="field">
                <span className="field-label">Reward Amount</span>
                <input className="input" type="number" value={form.rewardAmount} onChange={(e) => setForm({ ...form, rewardAmount: Number(e.target.value) })} />
              </label>
            )}
          </div>
          <label className="field">
            <span className="field-label">Summary</span>
            <input className="input" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">Rules</span>
            <textarea className="textarea" rows={3} value={form.rulesText} onChange={(e) => setForm({ ...form, rulesText: e.target.value })} />
          </label>
        </div>
      </Modal>
    </div>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Headset,
  Pencil,
  Plus,
  Radio,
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
import { copyToClipboard } from '@/lib/format'
import {
  createAdminSupportChannelApi,
  deleteAdminSupportChannelApi,
  getAdminSupportChannelsApi,
  reorderAdminSupportChannelsApi,
  toggleAdminSupportOnlineApi,
  toggleAdminSupportStatusApi,
  updateAdminSupportChannelApi,
  type AdminSupportChannelItem,
} from '@/services/adminApi'
import { SupportPlatform } from '@/types/enums'
import './SupportChannelsPage.css'

type PlatformFilter = 'ALL' | SupportPlatform

interface PlatformMeta {
  value: SupportPlatform
  label: string
  handlePlaceholder: string
  urlPlaceholder: string
  nicknamePlaceholder: string
}

const PLATFORM_OPTIONS: PlatformMeta[] = [
  {
    value: SupportPlatform.WHATSAPP,
    label: 'WhatsApp',
    nicknamePlaceholder: 'SR666 | WhatsApp Support',
    handlePlaceholder: '+92-3001234567',
    urlPlaceholder: 'https://whatsapp.com/channel/...',
  },
  {
    value: SupportPlatform.TELEGRAM,
    label: 'Telegram',
    nicknamePlaceholder: 'SR666 | Official Telegram',
    handlePlaceholder: '@sr666_official',
    urlPlaceholder: 'https://t.me/sr666_official',
  },
  {
    value: SupportPlatform.FACEBOOK,
    label: 'Facebook',
    nicknamePlaceholder: 'SR666 | Facebook Page',
    handlePlaceholder: 'SR666OFFICIAL',
    urlPlaceholder: 'https://www.facebook.com/sr666official',
  },
  {
    value: SupportPlatform.INSTAGRAM,
    label: 'Instagram',
    nicknamePlaceholder: 'SR666 | Instagram Official',
    handlePlaceholder: '@sr666.official',
    urlPlaceholder: 'https://www.instagram.com/sr666.official/',
  },
]

const PLATFORM_META_MAP: Record<SupportPlatform, PlatformMeta> = {
  [SupportPlatform.WHATSAPP]: PLATFORM_OPTIONS[0],
  [SupportPlatform.TELEGRAM]: PLATFORM_OPTIONS[1],
  [SupportPlatform.FACEBOOK]: PLATFORM_OPTIONS[2],
  [SupportPlatform.INSTAGRAM]: PLATFORM_OPTIONS[3],
}

function PlatformGlyph({ platform, size = 20 }: { platform: SupportPlatform; size?: number }) {
  switch (platform) {
    case SupportPlatform.WHATSAPP:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2a9.9 9.9 0 0 0-8.46 15.05L2 22l5.1-1.52A9.9 9.9 0 1 0 12.04 2Zm5.78 13.97c-.24.67-1.4 1.29-1.94 1.37-.5.08-1.13.11-1.82-.11a16.8 16.8 0 0 1-1.65-.61c-2.9-1.25-4.8-4.18-4.95-4.38-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1-2.41.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.58.82 2 .89 2.15.08.15.13.32.03.52-.1.2-.15.32-.3.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.3.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.15.27.1 1.72.81 2.01.96.3.15.49.22.56.34.07.12.07.7-.17 1.37Z" />
        </svg>
      )
    case SupportPlatform.TELEGRAM:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M21.93 4.24a1.2 1.2 0 0 0-1.23-.2L2.86 10.92c-.82.32-.81 1.49.02 1.79l4.53 1.64 1.75 5.42c.25.77 1.21.97 1.76.38l2.53-2.71 4.65 3.43c.65.48 1.58.13 1.75-.66l2.9-14.69a1.2 1.2 0 0 0-.82-1.28ZM9.62 14.37l8.2-5.15c.26-.16.53.18.31.39l-6.77 6.13a.8.8 0 0 0-.26.49l-.35 2.48-1.13-3.51a.8.8 0 0 1 .27-.83Z" />
        </svg>
      )
    case SupportPlatform.FACEBOOK:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M13.5 22v-8.2h2.76l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12A22.7 22.7 0 0 0 14.32 4c-2.45 0-4.12 1.49-4.12 4.24v2.36H7.43v3.2h2.77V22h3.3Z" />
        </svg>
      )
    case SupportPlatform.INSTAGRAM:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2.2c3.2 0 3.58.01 4.85.07 1.17.05 1.8.25 2.22.41.56.22.96.48 1.38.9.42.42.68.82.9 1.38.16.42.36 1.05.41 2.22.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.05 1.17-.25 1.8-.41 2.22-.22.56-.48.96-.9 1.38-.42.42-.82.68-1.38.9-.42.16-1.05.36-2.22.41-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-1.17-.05-1.8-.25-2.22-.41a3.7 3.7 0 0 1-1.38-.9 3.7 3.7 0 0 1-.9-1.38c-.16-.42-.36-1.05-.41-2.22C2.21 15.58 2.2 15.2 2.2 12s.01-3.58.07-4.85c.05-1.17.25-1.8.41-2.22.22-.56.48-.96.9-1.38.42-.42.82-.68 1.38-.9.42-.16 1.05-.36 2.22-.41C8.42 2.21 8.8 2.2 12 2.2Zm0 3.35a6.45 6.45 0 1 0 0 12.9 6.45 6.45 0 0 0 0-12.9Zm0 10.64a4.19 4.19 0 1 1 0-8.38 4.19 4.19 0 0 1 0 8.38Zm6.7-12.4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z" />
        </svg>
      )
  }
}

function normalizeExternalHref(raw: string): string {
  const trimmed = raw.trim()
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function sortByOrder(list: AdminSupportChannelItem[]): AdminSupportChannelItem[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder)
}

export function SupportChannelsPage() {
  const [channels, setChannels] = useState<AdminSupportChannelItem[]>([])
  const [loading, setLoading] = useState(true)
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('ALL')
  const [search, setSearch] = useState('')
  const [savingOrder, setSavingOrder] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [overId, setOverId] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<AdminSupportChannelItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminSupportChannelItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [togglingOnlineId, setTogglingOnlineId] = useState<string | null>(null)
  const [togglingStatusId, setTogglingStatusId] = useState<string | null>(null)

  const [form, setForm] = useState({
    platform: SupportPlatform.WHATSAPP as SupportPlatform,
    nickname: '',
    handle: '',
    url: '',
    isOnline: true,
    isActive: true,
    sortOrder: 0,
  })

  const loadChannels = useCallback(async () => {
    setLoading(true)
    try {
      const res = await getAdminSupportChannelsApi()
      setChannels(sortByOrder(res.items))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load support channels.')
      setChannels([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getAdminSupportChannelsApi()
      .then((res) => {
        if (cancelled) return
        setChannels(sortByOrder(res.items))
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load support channels.')
        setChannels([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => {
    const total = channels.length
    const online = channels.filter((c) => c.isOnline).length
    const visible = channels.filter((c) => c.isActive).length
    const hidden = total - visible
    return { total, online, visible, hidden }
  }, [channels])

  const tabOptions = useMemo<TabOption<PlatformFilter>[]>(() => {
    const countOf = (p: SupportPlatform) => channels.filter((c) => c.platform === p).length
    return [
      { value: 'ALL', label: 'All', count: channels.length },
      { value: SupportPlatform.WHATSAPP, label: 'WhatsApp', count: countOf(SupportPlatform.WHATSAPP) },
      { value: SupportPlatform.TELEGRAM, label: 'Telegram', count: countOf(SupportPlatform.TELEGRAM) },
      { value: SupportPlatform.FACEBOOK, label: 'Facebook', count: countOf(SupportPlatform.FACEBOOK) },
      { value: SupportPlatform.INSTAGRAM, label: 'Instagram', count: countOf(SupportPlatform.INSTAGRAM) },
    ]
  }, [channels])

  const trimmedSearch = search.trim().toLowerCase()
  const isFiltered = platformFilter !== 'ALL' || trimmedSearch.length > 0

  const visibleChannels = useMemo(() => {
    return sortByOrder(channels).filter((item) => {
      if (platformFilter !== 'ALL' && item.platform !== platformFilter) return false
      if (!trimmedSearch) return true
      return (
        item.nickname.toLowerCase().includes(trimmedSearch) ||
        item.handle.toLowerCase().includes(trimmedSearch) ||
        item.url.toLowerCase().includes(trimmedSearch) ||
        item.platform.toLowerCase().includes(trimmedSearch)
      )
    })
  }, [channels, platformFilter, trimmedSearch])

  const canReorder = !isFiltered && !savingOrder && visibleChannels.length > 1

  const openCreate = () => {
    setEditing(null)
    const defaultPlatform = platformFilter === 'ALL' ? SupportPlatform.WHATSAPP : platformFilter
    setForm({
      platform: defaultPlatform,
      nickname: '',
      handle: '',
      url: '',
      isOnline: true,
      isActive: true,
      sortOrder: channels.length,
    })
    setModalOpen(true)
  }

  const openEdit = (item: AdminSupportChannelItem) => {
    setEditing(item)
    setForm({
      platform: item.platform,
      nickname: item.nickname,
      handle: item.handle,
      url: item.url,
      isOnline: item.isOnline,
      isActive: item.isActive,
      sortOrder: item.sortOrder,
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.nickname.trim() || !form.handle.trim() || !form.url.trim()) {
      toast.error('Nickname, handle, and URL are required.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        platform: form.platform,
        nickname: form.nickname.trim(),
        handle: form.handle.trim(),
        url: form.url.trim(),
        isOnline: form.isOnline,
        isActive: form.isActive,
        sortOrder: Number.isFinite(form.sortOrder) && form.sortOrder >= 0 ? Math.trunc(form.sortOrder) : 0,
      }
      if (editing) {
        const updated = await updateAdminSupportChannelApi(editing.id, payload)
        setChannels((prev) => sortByOrder(prev.map((c) => (c.id === editing.id ? updated : c))))
        toast.success('Support channel updated')
      } else {
        const created = await createAdminSupportChannelApi(payload)
        setChannels((prev) => sortByOrder([...prev, created]))
        toast.success(`${PLATFORM_META_MAP[created.platform].label} channel added`)
      }
      setModalOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save support channel.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleOnline = async (item: AdminSupportChannelItem, next: boolean) => {
    setTogglingOnlineId(item.id)
    try {
      const updated = await toggleAdminSupportOnlineApi(item.id, next)
      setChannels((prev) => prev.map((c) => (c.id === item.id ? updated : c)))
      toast.info(`${item.nickname} marked ${next ? 'Online now' : 'Offline'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update online status.')
    } finally {
      setTogglingOnlineId(null)
    }
  }

  const handleToggleStatus = async (item: AdminSupportChannelItem, next: boolean) => {
    setTogglingStatusId(item.id)
    try {
      const updated = await toggleAdminSupportStatusApi(item.id, next)
      setChannels((prev) => prev.map((c) => (c.id === item.id ? updated : c)))
      toast.info(`${item.nickname} ${next ? 'is now visible on app' : 'hidden from app'}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update visibility.')
    } finally {
      setTogglingStatusId(null)
    }
  }

  const commitReorder = async (nextOrdered: AdminSupportChannelItem[]) => {
    const previous = channels
    const reindexed = nextOrdered.map((item, idx) => ({ ...item, sortOrder: idx }))
    setChannels(reindexed)
    setSavingOrder(true)
    try {
      const res = await reorderAdminSupportChannelsApi(reindexed.map((item) => item.id))
      setChannels(sortByOrder(res.items))
      toast.success('Support channels order updated')
    } catch (err) {
      setChannels(previous)
      toast.error(err instanceof Error ? err.message : 'Failed to save channel order.')
    } finally {
      setSavingOrder(false)
    }
  }

  const handleDrop = (targetId: string) => {
    const sourceId = dragId
    setDragId(null)
    setOverId(null)
    if (!sourceId || sourceId === targetId || !canReorder) return

    const fromIndex = visibleChannels.findIndex((i) => i.id === sourceId)
    const toIndex = visibleChannels.findIndex((i) => i.id === targetId)
    if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return

    const next = [...visibleChannels]
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    void commitReorder(next)
  }

  const moveStep = (index: number, delta: -1 | 1) => {
    const targetIndex = index + delta
    if (!canReorder || targetIndex < 0 || targetIndex >= visibleChannels.length) return
    const next = [...visibleChannels]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    void commitReorder(next)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteAdminSupportChannelApi(deleteTarget.id)
      setChannels((prev) => prev.filter((c) => c.id !== deleteTarget.id))
      setDeleteTarget(null)
      toast.success('Support channel deleted')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete support channel.')
    } finally {
      setDeleting(false)
    }
  }

  const handleCopy = (value: string) => {
    void copyToClipboard(value).then((ok) => {
      if (ok) toast.success(`Copied "${value}"`)
      else toast.error('Could not copy to clipboard.')
    })
  }

  const activeFormMeta = PLATFORM_META_MAP[form.platform]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Support Channels"
        subtitle="Manage official WhatsApp, Telegram, Facebook, and Instagram channels shown on the user Support screen."
        mode="live"
        actions={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => void loadChannels()} disabled={loading}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add Channel
            </button>
          </>
        }
      />

      {/* KPI Summary */}
      <div className="sc-kpi-grid">
        <div className="sc-kpi-card">
          <div>
            <div className="sc-kpi-label">Total Channels</div>
            <div className="sc-kpi-value">
              <AnimatedNumber value={stats.total} />
            </div>
          </div>
          <span className="sc-kpi-icon">
            <Headset size={18} />
          </span>
        </div>

        <div className="sc-kpi-card">
          <div>
            <div className="sc-kpi-label">Online Now</div>
            <div className="sc-kpi-value">
              <AnimatedNumber value={stats.online} />
            </div>
          </div>
          <span className="sc-kpi-icon sc-kpi-icon--online">
            <Radio size={18} />
          </span>
        </div>

        <div className="sc-kpi-card">
          <div>
            <div className="sc-kpi-label">Visible on App</div>
            <div className="sc-kpi-value">
              <AnimatedNumber value={stats.visible} />
            </div>
          </div>
          <span className="sc-kpi-icon">
            <Eye size={18} />
          </span>
        </div>

        <div className="sc-kpi-card">
          <div>
            <div className="sc-kpi-label">Hidden</div>
            <div className="sc-kpi-value">
              <AnimatedNumber value={stats.hidden} />
            </div>
          </div>
          <span className="sc-kpi-icon sc-kpi-icon--hidden">
            <EyeOff size={18} />
          </span>
        </div>
      </div>

      {/* Main Card */}
      <section className="card">
        <div className="sc-toolbar">
          <Tabs items={tabOptions} active={platformFilter} onChange={setPlatformFilter} />
          <div className="input-with-icon sc-search">
            <Search size={15} />
            <input
              type="text"
              className="input"
              placeholder="Search nickname, handle, or URL..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="sc-list">
            {[1, 2, 3].map((n) => (
              <div key={n} className="sc-row">
                <div className="skeleton-bar" style={{ width: 44, height: 44, borderRadius: 10 }} />
                <div style={{ flex: 1 }}>
                  <div className="skeleton-bar" style={{ width: '42%', height: 15 }} />
                  <div className="skeleton-bar" style={{ width: '64%', height: 12, marginTop: 8 }} />
                </div>
              </div>
            ))}
          </div>
        ) : visibleChannels.length === 0 ? (
          <div className="sc-empty">
            <p style={{ margin: 0 }}>
              {isFiltered
                ? 'No support channels match the current filter.'
                : 'No support channels configured yet. Add your first official channel.'}
            </p>
            {isFiltered ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setPlatformFilter('ALL')
                  setSearch('')
                }}
              >
                Clear filters
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
                <Plus size={15} /> Add Channel
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="sc-list">
              {visibleChannels.map((item, index) => {
                const meta = PLATFORM_META_MAP[item.platform]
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
                    className={`sc-row ${isDragging ? 'sc-row--dragging' : ''} ${isOver ? 'sc-row--over' : ''} ${!item.isActive ? 'sc-row--hidden' : ''}`}
                  >
                    <span
                      className={`sc-drag-handle ${canReorder ? '' : 'sc-drag-handle--disabled'}`}
                      title={canReorder ? 'Drag to reorder' : 'Show All and clear search to reorder'}
                      aria-hidden="true"
                    >
                      <GripVertical size={16} />
                    </span>

                    <span className="sc-order-pill">{String(index + 1).padStart(2, '0')}</span>

                    <span className="sc-platform-avatar" title={meta.label}>
                      <PlatformGlyph platform={item.platform} size={22} />
                    </span>

                    <div className="sc-row-main">
                      <div className="sc-title-line">
                        <span className="sc-nickname">{item.nickname}</span>
                        <Badge tone="accent">{meta.label}</Badge>
                        <span className={`sc-online-chip ${item.isOnline ? '' : 'sc-online-chip--offline'}`}>
                          <span className={item.isOnline ? 'sc-pulse-dot' : 'sc-offline-dot'} aria-hidden="true" />
                          <span>{item.isOnline ? 'Online now' : 'Offline'}</span>
                        </span>
                        {!item.isActive && <Badge tone="neutral">Hidden</Badge>}
                      </div>

                      <div className="sc-meta-line">
                        <span className="sc-handle-pill">
                          <span className="sc-handle-text">{item.handle}</span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon btn-sm"
                            style={{ width: 20, height: 20, padding: 0 }}
                            aria-label={`Copy ${item.handle}`}
                            title="Copy handle"
                            onClick={() => handleCopy(item.handle)}
                          >
                            <Copy size={12} />
                          </button>
                        </span>

                        <a
                          href={normalizeExternalHref(item.url)}
                          target="_blank"
                          rel="noreferrer"
                          className="sc-url-link"
                          title="Open channel link in new tab"
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.url}</span>
                          <ExternalLink size={12} style={{ flexShrink: 0 }} />
                        </a>
                      </div>
                    </div>

                    <div className="sc-row-controls">
                      <div className="sc-move-btns">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          disabled={!canReorder || index === 0}
                          aria-label={`Move ${item.nickname} up`}
                          title="Move up"
                          onClick={() => moveStep(index, -1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          disabled={!canReorder || index === visibleChannels.length - 1}
                          aria-label={`Move ${item.nickname} down`}
                          title="Move down"
                          onClick={() => moveStep(index, 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>

                      <div className="sc-toggle-group" title="Toggle live Online now indicator">
                        <span className="sc-toggle-label">Online</span>
                        <Switch
                          checked={item.isOnline}
                          disabled={togglingOnlineId === item.id}
                          label={`Online toggle for ${item.nickname}`}
                          onChange={(next) => void handleToggleOnline(item, next)}
                        />
                      </div>

                      <div className="sc-toggle-group" title="Show or hide channel on user app">
                        <span className="sc-toggle-label">Visible</span>
                        <Switch
                          checked={item.isActive}
                          disabled={togglingStatusId === item.id}
                          label={`Visibility toggle for ${item.nickname}`}
                          onChange={(next) => void handleToggleStatus(item, next)}
                        />
                      </div>

                      <div className="sc-action-btns">
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm"
                          onClick={() => openEdit(item)}
                          aria-label={`Edit ${item.nickname}`}
                          title="Edit channel"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon btn-sm text-danger"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.nickname}`}
                          title="Delete channel"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="sc-drag-hint">
              {canReorder
                ? 'Drag rows using the grip handle (or use up/down arrows on mobile) to change display order on /support.'
                : 'Switch filter to "All" and clear search to reorder support channels.'}
            </div>
          </>
        )}
      </section>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? 'Edit Support Channel' : 'Add Support Channel'}
        onClose={() => !saving && setModalOpen(false)}
        footer={
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={() => void handleSave()} disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Channel'}
            </button>
          </>
        }
      >
        <div className="stack-md">
          {/* Strict 4-option platform picker */}
          <div className="field">
            <span className="field-label">
              Platform<span className="field-required">*</span>
            </span>
            <div className="sc-platform-picker" role="radiogroup" aria-label="Select platform">
              {PLATFORM_OPTIONS.map((option) => {
                const selected = form.platform === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`sc-platform-option ${selected ? 'sc-platform-option--selected' : ''}`}
                    onClick={() => setForm({ ...form, platform: option.value })}
                  >
                    <PlatformGlyph platform={option.value} size={22} />
                    <span>{option.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid-2">
            <label className="field">
              <span className="field-label">
                Nickname<span className="field-required">*</span>
              </span>
              <input
                className="input"
                placeholder={activeFormMeta.nicknamePlaceholder}
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
              />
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
              Handle / Number<span className="field-required">*</span>
            </span>
            <input
              className="input mono"
              placeholder={activeFormMeta.handlePlaceholder}
              value={form.handle}
              onChange={(e) => setForm({ ...form, handle: e.target.value })}
            />
          </label>

          <label className="field">
            <span className="field-label">
              Channel URL<span className="field-required">*</span>
            </span>
            <input
              className="input mono"
              placeholder={activeFormMeta.urlPlaceholder}
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
            />
          </label>

          <div className="sc-switch-row">
            <div>
              <div className="field-label">Online now</div>
              <div className="cell-secondary">Shows the live animated green dot next to this channel.</div>
            </div>
            <Switch
              checked={form.isOnline}
              label="Toggle online status"
              onChange={(next) => setForm({ ...form, isOnline: next })}
            />
          </div>

          <div className="sc-switch-row">
            <div>
              <div className="field-label">Visible on user app</div>
              <div className="cell-secondary">Hidden channels stay saved here without appearing on /support.</div>
            </div>
            <Switch
              checked={form.isActive}
              label="Toggle channel visibility"
              onChange={(next) => setForm({ ...form, isActive: next })}
            />
          </div>

          {/* Live Preview */}
          <div className="sc-preview-box">
            <div className="sc-preview-caption">User Card Preview</div>
            <div className="sc-preview-card">
              <span className="sc-platform-avatar">
                <PlatformGlyph platform={form.platform} size={22} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="sc-title-line">
                  <span className="sc-nickname" style={{ fontSize: 13.5 }}>
                    {form.nickname.trim() || activeFormMeta.nicknamePlaceholder}
                  </span>
                  <Badge tone="accent">{activeFormMeta.label}</Badge>
                </div>
                <div className="sc-meta-line" style={{ marginTop: 3 }}>
                  <span className={`sc-online-chip ${form.isOnline ? '' : 'sc-online-chip--offline'}`}>
                    <span className={form.isOnline ? 'sc-pulse-dot' : 'sc-offline-dot'} aria-hidden="true" />
                    <span>{form.isOnline ? 'Online now' : 'Offline'}</span>
                  </span>
                  <span className="mono" style={{ fontSize: 11.5 }}>
                    {form.handle.trim() || activeFormMeta.handlePlaceholder}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete support channel?"
        description={
          deleteTarget
            ? `Permanently remove "${deleteTarget.nickname}" (${PLATFORM_META_MAP[deleteTarget.platform].label})? Users will no longer see it on /support.`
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

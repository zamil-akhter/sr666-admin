import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Copy, ExternalLink, LockOpen, RefreshCw, Search, ShieldAlert, Smartphone, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { DataTable, type TableColumn } from '@/components/ui/DataTable'
import { Drawer } from '@/components/ui/Drawer'
import { ConfirmModal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { UserLink } from '@/components/ui/UserLink'
import { ROUTES } from '@/config/navigation'
import { useAdminData } from '@/context/AdminDataContext'
import { getMockSecurityStatus, MOCK_USER_SESSIONS_TEMPLATE } from '@/data/mockStore'
import { copyToClipboard, formatDateTime, formatPhone, formatUserLabel, shortId } from '@/lib/format'
import { getAdminUsersApi } from '@/services/adminApi'
import { RegisterAs, Role } from '@/types/enums'
import type { AdminUser, UserSecurityStatus, UserSessionItem } from '@/types/models'

type DrawerTab = 'profile' | 'sessions' | 'security'

export function UsersPage() {
  const { recordAudit } = useAdminData()

  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [registerFilter, setRegisterFilter] = useState<RegisterAs | ''>('')
  const [roleFilter, setRoleFilter] = useState<Role | ''>('')
  const [limit, setLimit] = useState(20)

  const [cursorStack, setCursorStack] = useState<(string | null)[]>([null])
  const [nextCursor, setNextCursor] = useState<string | null>(null)
  const [hasNextPage, setHasNextPage] = useState(false)

  // Detail drawer state
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null)
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('profile')
  const [userSessions, setUserSessions] = useState<UserSessionItem[]>([])
  const [securityStatus, setSecurityStatus] = useState<UserSecurityStatus | null>(null)

  // Confirm modals
  const [confirmRole, setConfirmRole] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false)
  const [revokeSessionId, setRevokeSessionId] = useState<string | null>(null)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setCursorStack([null])
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const currentCursor = cursorStack[cursorStack.length - 1] ?? null

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await getAdminUsersApi({
        cursor: currentCursor,
        limit,
        search: debouncedSearch,
        registerAs: registerFilter,
        role: roleFilter,
      })
      setUsers(res.items)
      setNextCursor(res.pagination.nextCursor)
      setHasNextPage(res.pagination.hasNextPage)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load users.'
      setError(msg)
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [currentCursor, limit, debouncedSearch, registerFilter, roleFilter])

  useEffect(() => {
    let cancelled = false
    getAdminUsersApi({
      cursor: currentCursor,
      limit,
      search: debouncedSearch,
      registerAs: registerFilter,
      role: roleFilter,
    })
      .then((res) => {
        if (cancelled) return
        setError(null)
        setUsers(res.items)
        setNextCursor(res.pagination.nextCursor)
        setHasNextPage(res.pagination.hasNextPage)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : 'Failed to load users.'
        setError(msg)
        setUsers([])
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [currentCursor, limit, debouncedSearch, registerFilter, roleFilter])

  const openUser = (user: AdminUser) => {
    setSelectedUser(user)
    setDrawerTab('profile')
    setUserSessions(MOCK_USER_SESSIONS_TEMPLATE.map((s, idx) => ({ ...s, id: `${user.id}_s${idx + 1}`, userId: user.id })))
    setSecurityStatus(getMockSecurityStatus(user.id))
  }

  const copyText = (value: string, label: string) => {
    void copyToClipboard(value).then((ok) => {
      if (ok) toast.success(`${label} copied`)
      else toast.error(`Could not copy ${label}`)
    })
  }

  const columns: TableColumn<AdminUser>[] = [
    {
      key: 'user',
      header: 'User',
      render: (u) => (
        <div>
          <UserLink userId={u.id} label={formatUserLabel(u)} />
          <div className="row-flex cell-secondary">
            <span className="mono">{shortId(u.id)}</span>
            <button
              type="button"
              className="btn btn-ghost btn-icon btn-sm"
              style={{ width: 20, height: 20 }}
              title="Copy user ID"
              onClick={(e) => {
                e.stopPropagation()
                copyText(u.id, 'User ID')
              }}
            >
              <Copy size={12} />
            </button>
          </div>
        </div>
      ),
    },
    {
      key: 'identifier',
      header: 'Phone / Account ID',
      render: (u) => (
        <div>
          <div className="cell-primary">{u.accountId || formatPhone(u.countryCode, u.phoneNumber)}</div>
          <div className="cell-secondary">{u.email || 'No email'}</div>
        </div>
      ),
    },
    {
      key: 'registerAs',
      header: 'Method',
      render: (u) => <Badge tone="neutral">{u.registerAs}</Badge>,
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => <StatusBadge status={u.role} />,
    },
    {
      key: 'verified',
      header: 'Verification',
      render: (u) => (
        <div className="row-flex" style={{ flexWrap: 'wrap' }}>
          <Badge tone={u.isPhoneVerified ? 'success' : 'warning'}>{u.isPhoneVerified ? 'Phone OK' : 'Phone Unverified'}</Badge>
          <Badge tone={u.isEmailVerified ? 'success' : 'neutral'}>{u.isEmailVerified ? 'Email OK' : 'Email —'}</Badge>
        </div>
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (u) => <span className="text-secondary">{formatDateTime(u.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (u) => (
        <div className="row-flex" style={{ justifyContent: 'flex-end' }}>
          <Link
            to={`${ROUTES.USERS}/${encodeURIComponent(u.id)}`}
            className="btn btn-primary btn-sm"
            onClick={(e) => e.stopPropagation()}
          >
            Profile
          </Link>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={(e) => {
              e.stopPropagation()
              openUser(u)
            }}
          >
            Manage
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="stack-lg">
      <PageHeader
        title="Users Directory"
        subtitle="Cursor-paginated list connected directly to GET /admin/users."
        mode="live"
        actions={
          <button type="button" className="btn btn-secondary" onClick={() => void loadUsers()} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        }
      />

      {error && (
        <div className="notice-banner danger">
          <ShieldAlert size={16} />
          <span>{error}</span>
        </div>
      )}

      <section className="card">
        <div className="toolbar">
          <div className="toolbar-group" style={{ flex: 1 }}>
            <div className="input-with-icon toolbar-search">
              <Search size={15} />
              <input
                type="text"
                className="input"
                placeholder="Search accountId, phone, email, nickname..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select toolbar-select"
              value={registerFilter}
              onChange={(e) => {
                setRegisterFilter(e.target.value as RegisterAs | '')
                setCursorStack([null])
              }}
            >
              <option value="">All methods</option>
              <option value={RegisterAs.PHONE}>Phone</option>
              <option value={RegisterAs.ACCOUNT}>Account ID</option>
            </select>

            <select
              className="select toolbar-select"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value as Role | '')
                setCursorStack([null])
              }}
            >
              <option value="">All roles</option>
              <option value={Role.USER}>User</option>
              <option value={Role.ADMIN}>Admin</option>
            </select>
          </div>

          <div className="toolbar-group">
            <select
              className="select"
              style={{ width: 110 }}
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value))
                setCursorStack([null])
              }}
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={users}
          getRowKey={(u) => u.id}
          loading={loading}
          onRowClick={openUser}
          emptyTitle={error ? 'Could not load users' : 'No matching users'}
          emptyDescription={error ? 'Check that sr666-backend is running and your admin token is valid.' : 'Try clearing filters or searching a different keyword.'}
          footer={
            <>
              <span>
                Page <strong>{cursorStack.length}</strong> · Showing {users.length} users
              </span>
              <div className="row-flex">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={cursorStack.length <= 1 || loading}
                  onClick={() => setCursorStack((prev) => prev.slice(0, -1))}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!hasNextPage || !nextCursor || loading}
                  onClick={() => {
                    if (nextCursor) setCursorStack((prev) => [...prev, nextCursor])
                  }}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </>
          }
        />
      </section>

      <Drawer
        open={Boolean(selectedUser)}
        title={selectedUser ? formatUserLabel(selectedUser) : ''}
        subtitle={selectedUser ? `ID: ${selectedUser.id}` : ''}
        onClose={() => setSelectedUser(null)}
      >
        {selectedUser && (
          <div className="stack-md">
            <Tabs<DrawerTab>
              active={drawerTab}
              onChange={setDrawerTab}
              items={[
                { value: 'profile', label: 'Profile' },
                { value: 'sessions', label: 'Sessions', count: userSessions.filter((s) => s.isActive).length },
                { value: 'security', label: 'Security' },
              ]}
            />

            {drawerTab === 'profile' && (
              <div className="stack-md">
                <div className="info-grid">
                  <div className="info-item">
                    <div className="info-label">Account ID</div>
                    <div className="info-value">{selectedUser.accountId || '—'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Phone</div>
                    <div className="info-value">{formatPhone(selectedUser.countryCode, selectedUser.phoneNumber)}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Email</div>
                    <div className="info-value">{selectedUser.email || '—'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Display Name Mode</div>
                    <div className="info-value">{selectedUser.displayNamePreference}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Theme Preference</div>
                    <div className="info-value">{selectedUser.themePreference}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Current Role</div>
                    <div className="info-value">
                      <StatusBadge status={selectedUser.role} />
                    </div>
                  </div>
                </div>

                <div className="notice-banner warning">
                  Role updates, session revocation, unlock & delete actions run in preview mode until matching backend admin endpoints are added.
                </div>

                <div className="row-flex" style={{ flexWrap: 'wrap' }}>
                  <Link to={`${ROUTES.USERS}/${encodeURIComponent(selectedUser.id)}`} className="btn btn-primary">
                    <ExternalLink size={15} /> Open Full Profile
                  </Link>
                  <button type="button" className="btn btn-secondary" onClick={() => setConfirmRole(true)}>
                    Switch role to {selectedUser.role === Role.ADMIN ? 'USER' : 'ADMIN'}
                  </button>
                  <button type="button" className="btn btn-danger-soft" onClick={() => setConfirmDelete(true)}>
                    <Trash2 size={15} /> Delete user
                  </button>
                </div>
              </div>
            )}

            {drawerTab === 'sessions' && (
              <div className="stack-md">
                <div className="row-between">
                  <span className="text-muted" style={{ fontSize: 12.5 }}>
                    Active & revoked device sessions (preview)
                  </span>
                  <button
                    type="button"
                    className="btn btn-danger-soft btn-sm"
                    disabled={userSessions.every((s) => !s.isActive)}
                    onClick={() => setConfirmRevokeAll(true)}
                  >
                    Force logout all
                  </button>
                </div>

                {[...userSessions]
                  .sort((a, b) => {
                    // Always place active sessions above inactive/revoked sessions.
                    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1
                    const aTime = new Date(a.isActive ? a.lastActiveAt : (a.revokedAt ?? a.lastActiveAt)).getTime()
                    const bTime = new Date(b.isActive ? b.lastActiveAt : (b.revokedAt ?? b.lastActiveAt)).getTime()
                    return bTime - aTime
                  })
                  .map((session) => (
                  <div key={session.id} className="info-item stack-sm">
                    <div className="row-between">
                      <div className="row-flex">
                        <Smartphone size={15} />
                        <strong>
                          {session.browserName} · {session.operatingSystem} {session.osVersion}
                        </strong>
                      </div>
                      <StatusBadge status={session.isActive ? 'ACTIVE' : 'CANCELLED'} label={session.isActive ? 'Active' : 'Revoked'} />
                    </div>
                    <div className="cell-secondary">
                      {session.ipAddress} · {session.city}, {session.country}
                    </div>
                    <div className="row-between">
                      <span className="cell-secondary">Last active: {formatDateTime(session.lastActiveAt)}</span>
                      {session.isActive && (
                        <button type="button" className="btn btn-danger-soft btn-sm" onClick={() => setRevokeSessionId(session.id)}>
                          Revoke
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {drawerTab === 'security' && securityStatus && (
              <div className="stack-md">
                <div className="notice-banner">
                  Only security status flags are displayed here. Passwords, TOTP secrets, backup codes, and security answers are never exposed.
                </div>
                <div className="info-grid">
                  <div className="info-item">
                    <div className="info-label">Withdrawal PIN</div>
                    <div className="info-value">
                      <Badge tone={securityStatus.isWithdrawalPasswordSet ? 'success' : 'warning'}>
                        {securityStatus.isWithdrawalPasswordSet ? 'Set' : 'Unset'}
                      </Badge>
                    </div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Google Authenticator</div>
                    <div className="info-value">
                      <Badge tone={securityStatus.totpEnabled ? 'success' : 'neutral'}>
                        {securityStatus.totpEnabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Failed Login Attempts</div>
                    <div className="info-value">{securityStatus.failedLoginAttempts}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Locked Until</div>
                    <div className="info-value">{securityStatus.lockedUntil ? formatDateTime(securityStatus.lockedUntil) : 'Not locked'}</div>
                  </div>
                </div>
                {securityStatus.lockedUntil && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      setSecurityStatus({ ...securityStatus, failedLoginAttempts: 0, lockedUntil: null })
                      recordAudit({
                        action: 'USER_UNLOCKED',
                        targetType: 'UserSecurity',
                        targetId: selectedUser.id,
                        before: { failedLoginAttempts: securityStatus.failedLoginAttempts, lockedUntil: securityStatus.lockedUntil },
                        after: { failedLoginAttempts: 0, lockedUntil: null },
                      })
                      toast.success('Account lock cleared (preview)')
                    }}
                  >
                    <LockOpen size={15} /> Unlock Account
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </Drawer>

      <ConfirmModal
        open={confirmRole && Boolean(selectedUser)}
        title="Change user role?"
        description={
          selectedUser
            ? `Switch ${formatUserLabel(selectedUser)} from ${selectedUser.role} to ${selectedUser.role === Role.ADMIN ? 'USER' : 'ADMIN'}?`
            : ''
        }
        confirmLabel="Update Role"
        reasonLabel="Audit reason"
        reasonRequired
        onCancel={() => setConfirmRole(false)}
        onConfirm={(reason) => {
          if (!selectedUser) return
          const nextRole = selectedUser.role === Role.ADMIN ? Role.USER : Role.ADMIN
          recordAudit({
            action: 'USER_ROLE_CHANGED',
            targetType: 'User',
            targetId: selectedUser.id,
            before: { role: selectedUser.role },
            after: { role: nextRole, reason },
          })
          setSelectedUser({ ...selectedUser, role: nextRole })
          setUsers((prev) => prev.map((u) => (u.id === selectedUser.id ? { ...u, role: nextRole } : u)))
          setConfirmRole(false)
          toast.success(`Role updated to ${nextRole} (preview)`)
        }}
      />

      <ConfirmModal
        open={Boolean(revokeSessionId)}
        title="Force logout this device?"
        description="The user will immediately lose access on this session."
        confirmLabel="Revoke Session"
        tone="danger"
        reasonLabel="Reason"
        onCancel={() => setRevokeSessionId(null)}
        onConfirm={(reason) => {
          setUserSessions((prev) =>
            prev.map((s) => (s.id === revokeSessionId ? { ...s, isActive: false, revokedAt: new Date().toISOString(), revokeReason: reason || 'Admin revoked' } : s)),
          )
          recordAudit({
            action: 'SESSION_REVOKED',
            targetType: 'UserSession',
            targetId: revokeSessionId ?? undefined,
            after: { isActive: false, reason: reason || 'Admin revoked' },
          })
          setRevokeSessionId(null)
          toast.success('Device session revoked (preview)')
        }}
      />

      <ConfirmModal
        open={confirmRevokeAll && Boolean(selectedUser)}
        title="Force logout all devices?"
        description="All active sessions for this user will be immediately invalidated."
        confirmLabel="Revoke All"
        tone="danger"
        reasonLabel="Audit reason"
        reasonRequired
        onCancel={() => setConfirmRevokeAll(false)}
        onConfirm={(reason) => {
          if (!selectedUser) return
          setUserSessions((prev) => prev.map((s) => ({ ...s, isActive: false, revokedAt: new Date().toISOString(), revokeReason: reason })))
          recordAudit({
            action: 'ALL_SESSIONS_REVOKED',
            targetType: 'User',
            targetId: selectedUser.id,
            after: { reason },
          })
          setConfirmRevokeAll(false)
          toast.success('All sessions revoked (preview)')
        }}
      />

      <ConfirmModal
        open={confirmDelete && Boolean(selectedUser)}
        title="Delete user permanently?"
        description="This action cannot be undone. All user access will be removed immediately."
        confirmLabel="Delete User"
        tone="danger"
        confirmTextToType="DELETE"
        reasonLabel="Reason"
        reasonRequired
        onCancel={() => setConfirmDelete(false)}
        onConfirm={(reason) => {
          if (!selectedUser) return
          recordAudit({
            action: 'USER_DELETED',
            targetType: 'User',
            targetId: selectedUser.id,
            before: { accountId: selectedUser.accountId, phoneNumber: selectedUser.phoneNumber },
            after: { deleted: true, reason },
          })
          setUsers((prev) => prev.filter((u) => u.id !== selectedUser.id))
          setSelectedUser(null)
          setConfirmDelete(false)
          toast.success('User removed from preview list')
        }}
      />
    </div>
  )
}

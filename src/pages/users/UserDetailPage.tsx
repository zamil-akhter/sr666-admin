import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Copy,
  Globe2,
  Lock,
  Mail,
  MessageSquareHeart,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { Tabs } from '@/components/ui/Controls'
import { ROUTES } from '@/config/navigation'
import { formatCurrency, formatDateShort, formatDateTime, formatNumber, formatUserLabel } from '@/lib/format'
import { getAdminUserDetailApi, type AdminUserDetailData } from '@/services/adminApi'
import './UserDetailPage.css'

type DetailTab = 'overview' | 'sessions' | 'security' | 'wallet'

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [data, setData] = useState<AdminUserDetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<DetailTab>('overview')

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const res = await getAdminUserDetailApi(id)
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load user details.')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    getAdminUserDetailApi(id)
      .then((res) => {
        if (cancelled) return
        setError(null)
        setData(res)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Failed to load user details.')
        setData(null)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const copyText = (value: string, label: string) => {
    void navigator.clipboard.writeText(value)
    toast.success(`${label} copied`)
  }

  if (loading) {
    return (
      <div className="stack-lg">
        <div className="row-flex">
          <Link to={ROUTES.USERS} className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} /> Back to Users
          </Link>
        </div>
        <div className="card card-body stack-md">
          <div className="skeleton-bar" style={{ height: 64, width: '42%' }} />
          <div className="grid-4">
            <div className="skeleton-bar" style={{ height: 80 }} />
            <div className="skeleton-bar" style={{ height: 80 }} />
            <div className="skeleton-bar" style={{ height: 80 }} />
            <div className="skeleton-bar" style={{ height: 80 }} />
          </div>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="stack-lg">
        <div className="row-flex">
          <Link to={ROUTES.USERS} className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} /> Back to Users
          </Link>
        </div>
        <div className="notice-banner danger">
          <ShieldAlert size={18} />
          <span>{error || 'User record not found.'}</span>
        </div>
      </div>
    )
  }

  const { user, sessions, security, wallet, recentFeedbacks, counts } = data
  const displayName = formatUserLabel(user)
  const initials = displayName.slice(0, 2).toUpperCase()
  const wagerReq = Number(wallet.wageringRequired || 0)
  const wagerDone = Number(wallet.wageringCompleted || 0)
  const wagerPct = wagerReq > 0 ? Math.min(100, Math.round((wagerDone / wagerReq) * 100)) : 0

  return (
    <div className="stack-lg">
      <div className="row-between" style={{ flexWrap: 'wrap' }}>
        <div className="row-flex">
          <Link to={ROUTES.USERS} className="btn btn-secondary btn-sm">
            <ArrowLeft size={15} /> Back to Users
          </Link>
          <Badge tone="success" dot>
            Live API
          </Badge>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void loadDetail()}>
          <RefreshCw size={14} /> Refresh Profile
        </button>
      </div>

      {/* Hero Identity Banner */}
      <section className="ud-hero">
        <div className="ud-hero-left">
          <div className="ud-avatar">
            {user.profilePic ? <img src={user.profilePic} alt={displayName} /> : initials}
          </div>
          <div>
            <h1 className="ud-name">{displayName}</h1>
            <div className="ud-meta-row">
              <span className="ud-hero-pill">{user.role}</span>
              <span className="ud-hero-pill ud-hero-pill--subtle">{user.registerAs}</span>
              <span className="ud-hero-pill ud-hero-pill--subtle">
                <CheckCircle2 size={12} /> {user.isPhoneVerified ? 'Phone Verified' : 'Phone Unverified'}
              </span>
              {user.isEmailVerified && (
                <span className="ud-hero-pill ud-hero-pill--subtle">
                  <Mail size={12} /> Email Verified
                </span>
              )}
            </div>
            <div className="ud-meta-row">
              <span className="ud-id-chip">
                ID: {user.id}
                <button type="button" title="Copy user ID" onClick={() => copyText(user.id, 'User ID')}>
                  <Copy size={12} />
                </button>
              </span>
              {user.accountId && (
                <span className="ud-id-chip">
                  @{user.accountId}
                  <button type="button" title="Copy Account ID" onClick={() => copyText(user.accountId ?? '', 'Account ID')}>
                    <Copy size={12} />
                  </button>
                </span>
              )}
              <span className="ud-id-chip">
                <CalendarDays size={12} /> Joined {formatDateShort(user.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="ud-hero-right">
          <Link to={ROUTES.FEEDBACKS} className="btn btn-lime btn-sm">
            <MessageSquareHeart size={14} /> {counts.totalFeedbacks} Feedbacks
          </Link>
        </div>
      </section>

      {/* Summary KPI Strip */}
      <div className="ud-stat-strip">
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Available Balance</span>
          <span className="ud-mini-val text-success">{formatCurrency(Number(wallet.availableBalance || 0), wallet.currency)}</span>
          <span className="ud-mini-sub">Bonus: {formatCurrency(Number(wallet.bonusBalance || 0), wallet.currency)}</span>
        </div>
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Total Deposited</span>
          <span className="ud-mini-val">{formatCurrency(Number(wallet.totalDeposited || 0), wallet.currency)}</span>
          <span className="ud-mini-sub">{counts.depositsCount} deposit record(s)</span>
        </div>
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Total Withdrawn</span>
          <span className="ud-mini-val">{formatCurrency(Number(wallet.totalWithdrawn || 0), wallet.currency)}</span>
          <span className="ud-mini-sub">{counts.withdrawalsCount} withdrawal record(s)</span>
        </div>
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Active Sessions</span>
          <span className="ud-mini-val">{counts.activeSessions}</span>
          <span className="ud-mini-sub">{counts.totalSessions} total device(s)</span>
        </div>
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Referrals / Bets</span>
          <span className="ud-mini-val">
            {formatNumber(counts.referralsCount)} / {formatNumber(counts.gameBetsCount)}
          </span>
          <span className="ud-mini-sub">{counts.bankAccountsCount} linked bank(s)</span>
        </div>
      </div>

      {/* Tabs Card */}
      <section className="card">
        <div style={{ padding: '0 20px' }}>
          <Tabs<DetailTab>
            active={tab}
            onChange={setTab}
            items={[
              { value: 'overview', label: 'Overview' },
              { value: 'sessions', label: 'Sessions', count: counts.activeSessions },
              { value: 'security', label: 'Security Status' },
              { value: 'wallet', label: 'Wallet & Feedbacks', count: counts.totalFeedbacks },
            ]}
          />
        </div>

        <div className="card-body">
          {tab === 'overview' && (
            <div className="grid-2">
              <div className="stack-md">
                <h2 className="card-title">Profile Information</h2>
                <div className="info-grid">
                  <div className="info-item">
                    <div className="info-label">Nickname</div>
                    <div className="info-value">{user.nickName || '—'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Display Name Mode</div>
                    <div className="info-value">{user.displayNamePreference}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">
                      <Phone size={12} style={{ marginRight: 4 }} /> Phone Number
                    </div>
                    <div className="info-value">{user.phoneNumber ? `${user.countryCode ?? ''}${user.phoneNumber}` : '—'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">
                      <Mail size={12} style={{ marginRight: 4 }} /> Email
                    </div>
                    <div className="info-value">{user.email || '—'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Date of Birth</div>
                    <div className="info-value">{user.dateOfBirth ? formatDateShort(user.dateOfBirth) : 'Not set'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Theme Preference</div>
                    <div className="info-value">
                      {user.themePreference}
                      {user.themePreference === 'SCHEDULED' && user.themeSchedule ? ` (${user.themeSchedule.start}–${user.themeSchedule.end})` : ''}
                    </div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Terms Agreed</div>
                    <div className="info-value">{user.agreedToTerms ? `Yes (${formatDateShort(user.agreedToTermsAt)})` : 'No'}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Last Updated</div>
                    <div className="info-value">{formatDateTime(user.updatedAt)}</div>
                  </div>
                </div>
              </div>

              <div className="stack-md">
                <h2 className="card-title">Linked Social Accounts</h2>
                <div className="ud-social-grid">
                  {(['whatsapp', 'facebook', 'telegram', 'instagram'] as const).map((platform) => {
                    const value = user.socialAccounts?.[platform]
                    return (
                      <div key={platform} className="ud-social-item">
                        <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{platform}</span>
                        <span className={value ? 'cell-primary' : 'text-muted'}>{value || 'Not linked'}</span>
                      </div>
                    )
                  })}
                </div>

                <div className="info-item" style={{ marginTop: 4 }}>
                  <div className="info-label">Account Activity Summary</div>
                  <div className="row-flex" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                    <Badge tone="neutral">{counts.depositsCount} Deposits</Badge>
                    <Badge tone="neutral">{counts.withdrawalsCount} Withdrawals</Badge>
                    <Badge tone="neutral">{counts.bankAccountsCount} Bank Accounts</Badge>
                    <Badge tone="neutral">{counts.gameBetsCount} Game Bets</Badge>
                    <Badge tone="accent">{counts.referralsCount} Referrals</Badge>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'sessions' && (
            <div className="stack-md">
              <p className="text-muted" style={{ fontSize: 13 }}>
                Active sessions are pinned above inactive/revoked sessions.
              </p>
              {sessions.length === 0 ? (
                <div className="empty-state">
                  <Smartphone size={28} />
                  <div className="empty-state-title">No sessions recorded yet</div>
                </div>
              ) : (
                sessions.map((session) => (
                  <div key={session.id} className={`ud-session-card ${session.isActive ? 'ud-session-card--active' : ''}`}>
                    <div className="row-between" style={{ flexWrap: 'wrap' }}>
                      <div className="row-flex">
                        <Smartphone size={16} />
                        <strong>
                          {session.browserName || 'Browser'} {session.browserVersion || ''} · {session.operatingSystem || 'Unknown OS'} {session.osVersion || ''}
                        </strong>
                        <Badge tone="neutral">{session.deviceType}</Badge>
                      </div>
                      <StatusBadge status={session.isActive ? 'ACTIVE' : 'CANCELLED'} label={session.isActive ? 'Active' : 'Inactive / Revoked'} />
                    </div>
                    <div className="row-flex text-secondary" style={{ fontSize: 12.5, flexWrap: 'wrap', gap: 14 }}>
                      <span>
                        <Globe2 size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                        {session.ipAddress || 'Unknown IP'}
                        {session.city || session.country ? ` · ${[session.city, session.state, session.country].filter(Boolean).join(', ')}` : ''}
                      </span>
                      <span>Login: {formatDateTime(session.loginAt)}</span>
                      <span>Last active: {formatDateTime(session.lastActiveAt)}</span>
                      {session.revokedAt && <span className="text-danger">Revoked: {formatDateTime(session.revokedAt)}</span>}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'security' && (
            <div className="stack-md">
              <div className="notice-banner">
                <ShieldCheck size={16} />
                <span>Only security status flags are exposed. Passwords, withdrawal PIN hashes, TOTP secrets, and security answers are never returned by the backend.</span>
              </div>
              <div className="ud-security-grid">
                <div className="info-item">
                  <div className="info-label">Withdrawal Password</div>
                  <div className="info-value">
                    <Badge tone={security.isWithdrawalPasswordSet ? 'success' : 'warning'}>{security.isWithdrawalPasswordSet ? 'Set' : 'Unset'}</Badge>
                  </div>
                </div>
                <div className="info-item">
                  <div className="info-label">Google Authenticator (2FA)</div>
                  <div className="info-value">
                    <Badge tone={security.totpEnabled ? 'success' : 'neutral'}>{security.totpEnabled ? 'Enabled' : 'Disabled'}</Badge>
                  </div>
                </div>
                <div className="info-item">
                  <div className="info-label">Security Question</div>
                  <div className="info-value">
                    <Badge tone={security.hasSecurityQuestion ? 'success' : 'warning'}>{security.hasSecurityQuestion ? 'Configured' : 'Not set'}</Badge>
                  </div>
                </div>
                <div className="info-item">
                  <div className="info-label">Failed Login Attempts</div>
                  <div className="info-value">{security.failedLoginAttempts}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Account Lock</div>
                  <div className="info-value">
                    {security.lockedUntil ? (
                      <Badge tone="danger">
                        <Lock size={11} /> Until {formatDateTime(security.lockedUntil)}
                      </Badge>
                    ) : (
                      <Badge tone="success">Not Locked</Badge>
                    )}
                  </div>
                </div>
                <div className="info-item">
                  <div className="info-label">Third-Party Logins</div>
                  <div className="row-flex" style={{ marginTop: 4 }}>
                    <Badge tone={security.googleLinked ? 'success' : 'neutral'}>Google: {security.googleLinked ? 'Linked' : 'Off'}</Badge>
                    <Badge tone={security.notOnlyWalletLinked ? 'success' : 'neutral'}>Wallet: {security.notOnlyWalletLinked ? 'Linked' : 'Off'}</Badge>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'wallet' && (
            <div className="grid-2">
              <div className="stack-md">
                <div className="row-flex">
                  <Wallet size={17} />
                  <h2 className="card-title">Wallet Breakdown ({wallet.currency})</h2>
                </div>
                <div className="info-grid">
                  <div className="info-item">
                    <div className="info-label">Available Balance</div>
                    <div className="info-value text-success">{formatCurrency(Number(wallet.availableBalance || 0), wallet.currency)}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Bonus Balance</div>
                    <div className="info-value">{formatCurrency(Number(wallet.bonusBalance || 0), wallet.currency)}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Locked Balance</div>
                    <div className="info-value">{formatCurrency(Number(wallet.lockedBalance || 0), wallet.currency)}</div>
                  </div>
                  <div className="info-item">
                    <div className="info-label">Total Bonus Claimed</div>
                    <div className="info-value">{formatCurrency(Number(wallet.totalBonusClaimed || 0), wallet.currency)}</div>
                  </div>
                </div>
                <div className="info-item stack-sm">
                  <div className="row-between">
                    <span className="info-label" style={{ margin: 0 }}>
                      Wagering Progress
                    </span>
                    <strong style={{ fontSize: 12.5 }}>{wagerPct}%</strong>
                  </div>
                  <div className="ud-progress-track">
                    <div className="ud-progress-fill" style={{ width: `${wagerPct}%` }} />
                  </div>
                  <span className="cell-secondary">
                    {formatCurrency(wagerDone, wallet.currency)} / {formatCurrency(wagerReq, wallet.currency)}
                  </span>
                </div>
              </div>

              <div className="stack-md">
                <div className="row-between">
                  <h2 className="card-title">Recent Feedbacks ({counts.totalFeedbacks})</h2>
                  <Link to={ROUTES.FEEDBACKS} className="btn btn-secondary btn-sm">
                    Open Queue
                  </Link>
                </div>
                {recentFeedbacks.length === 0 ? (
                  <p className="text-muted">No feedback submitted by this user yet.</p>
                ) : (
                  recentFeedbacks.map((fb) => (
                    <div key={fb.id} className="ud-feedback-item">
                      <div className="row-between">
                        <Badge tone="neutral">{fb.type.replace(/_/g, ' ')}</Badge>
                        <StatusBadge status={fb.status} />
                      </div>
                      <p style={{ fontSize: 13 }}>{fb.content}</p>
                      <div className="row-between cell-secondary">
                        <span>{formatDateTime(fb.createdAt)}</span>
                        {Number(fb.rewardAmount || 0) > 0 && (
                          <strong className="text-success">
                            Reward {formatCurrency(Number(fb.rewardAmount), wallet.currency)} {fb.isRewardClaimed ? '(Claimed)' : ''}
                          </strong>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

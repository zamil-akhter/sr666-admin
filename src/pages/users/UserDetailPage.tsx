import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileCode2,
  Globe2,
  Lock,
  Mail,
  MessageSquareHeart,
  Monitor,
  Paperclip,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Tablet,
  Wallet,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { ImagePreviewModal } from '@/components/ui/ImagePreviewModal'
import { Modal } from '@/components/ui/Modal'
import { UserLink } from '@/components/ui/UserLink'
import { ROUTES } from '@/config/navigation'
import { buildSocialUrl, copyToClipboard, formatCurrency, formatDateShort, formatDateTime, formatNumber, formatPhone, formatUserLabel } from '@/lib/format'
import { getAdminUserDetailApi, resolveAdminAssetUrl, type AdminUserAuditLogItem, type AdminUserDetailData } from '@/services/adminApi'
import { FeedbackAttachmentKind } from '@/types/enums'
import './UserDetailPage.css'

const SECTION_IDS = ['sec-overview', 'sec-finance', 'sec-ledger', 'sec-sessions', 'sec-security', 'sec-social', 'sec-audit'] as const

type SectionId = (typeof SECTION_IDS)[number]

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [data, setData] = useState<AdminUserDetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [previewSrc, setPreviewSrc] = useState<string | null>(null)
  const [diffLog, setDiffLog] = useState<AdminUserAuditLogItem | null>(null)
  const [loadedAt, setLoadedAt] = useState(0)
  const [activeSection, setActiveSection] = useState<SectionId>('sec-overview')
  const [scrollProgress, setScrollProgress] = useState(0)
  const pillRefs = useRef<Record<string, HTMLAnchorElement | null>>({})

  const loadDetail = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const res = await getAdminUserDetailApi(id)
      setData(res)
      setLoadedAt(Date.now())
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load user details.'
      setError(msg)
      toast.error(msg)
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
        setLoadedAt(Date.now())
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        const msg = err instanceof Error ? err.message : 'Failed to load user details.'
        setError(msg)
        toast.error(msg)
        setData(null)
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const copyText = (value: string, label: string) => {
    void copyToClipboard(value).then((ok) => {
      if (ok) toast.success(`${label} copied`)
      else toast.error(`Could not copy ${label}`)
    })
  }

  useEffect(() => {
    if (!data) return

    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0
      setScrollProgress(pct)

      // Activate the last section when user reaches the very bottom of the page.
      if (docHeight > 0 && scrollTop >= docHeight - 24) {
        setActiveSection(SECTION_IDS[SECTION_IDS.length - 1])
        return
      }

      const threshold = 185
      let current: SectionId = SECTION_IDS[0]
      for (const sectionId of SECTION_IDS) {
        const el = document.getElementById(sectionId)
        if (!el) continue
        if (el.getBoundingClientRect().top <= threshold) {
          current = sectionId
        }
      }
      setActiveSection(current)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', handleScroll)
    }
  }, [data])

  useEffect(() => {
    const activePill = pillRefs.current[activeSection]
    activePill?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [activeSection])

  const jumpToSection = (sectionId: SectionId) => {
    setActiveSection(sectionId)
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  if (loading) {
    return (
      <div className="stack-lg">
        <Link to={ROUTES.USERS} className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
          <ArrowLeft size={15} /> Back to Users
        </Link>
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
        <Link to={ROUTES.USERS} className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
          <ArrowLeft size={15} /> Back to Users
        </Link>
        <div className="card empty-state">
          <ShieldAlert size={28} />
          <div className="empty-state-title">{error || 'User record not found.'}</div>
        </div>
      </div>
    )
  }

  const {
    user,
    sessions,
    security,
    wallet,
    recentFeedbacks,
    deposits,
    withdrawals,
    bankAccounts,
    transactions,
    gameBets,
    referredBy,
    referrals,
    promoClaims,
    favoriteGames,
    readMessages,
    auditLogs,
    otpLogs,
    counts,
  } = data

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

      {/* Hero Identity Card */}
      <section className="ud-hero">
        <div className="ud-hero-left">
          <div className="ud-avatar">{user.profilePic ? <img src={user.profilePic} alt={displayName} /> : initials}</div>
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
          <span className="ud-mini-sub">{counts.depositsCount} deposits</span>
        </div>
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Total Withdrawn</span>
          <span className="ud-mini-val">{formatCurrency(Number(wallet.totalWithdrawn || 0), wallet.currency)}</span>
          <span className="ud-mini-sub">{counts.withdrawalsCount} withdrawals</span>
        </div>
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Active Sessions</span>
          <span className="ud-mini-val">{counts.activeSessions}</span>
          <span className="ud-mini-sub">{counts.totalSessions} total devices</span>
        </div>
        <div className="card ud-mini-stat">
          <span className="ud-mini-label">Referrals / Bets / Tx</span>
          <span className="ud-mini-val">
            {formatNumber(counts.referralsCount)} / {formatNumber(counts.gameBetsCount)} / {formatNumber(counts.transactionsCount)}
          </span>
          <span className="ud-mini-sub">{counts.bankAccountsCount} banks · {counts.promoClaimsCount} claims</span>
        </div>
      </div>

      {/* Quick Jump Navigation Bar with Scroll-Spy Highlight & Progress */}
      <nav className="ud-jump-bar" aria-label="User detail sections">
        <div className="ud-jump-pills">
          {(
            [
              { id: 'sec-overview', label: 'Overview' },
              { id: 'sec-finance', label: 'Finance', count: counts.depositsCount + counts.withdrawalsCount + counts.bankAccountsCount },
              { id: 'sec-ledger', label: 'Ledger & Bets', count: counts.transactionsCount + counts.gameBetsCount + counts.promoClaimsCount },
              { id: 'sec-sessions', label: 'Sessions', count: counts.activeSessions },
              { id: 'sec-security', label: 'Security & OTP' },
              { id: 'sec-social', label: 'Social & Feedback', count: counts.totalFeedbacks + counts.referralsCount },
              { id: 'sec-audit', label: 'Audit Logs', count: counts.auditLogsCount },
            ] as { id: SectionId; label: string; count?: number }[]
          ).map((item) => {
            const isActive = activeSection === item.id
            return (
              <a
                key={item.id}
                ref={(el) => {
                  pillRefs.current[item.id] = el
                }}
                href={`#${item.id}`}
                aria-current={isActive ? 'location' : undefined}
                data-active={isActive}
                className={`ud-jump-pill ${isActive ? 'ud-jump-pill--active' : ''}`}
                onClick={(e) => {
                  e.preventDefault()
                  jumpToSection(item.id)
                }}
              >
                <span>{item.label}</span>
                {item.count !== undefined && <span className="tab-count">{item.count}</span>}
              </a>
            )
          })}
        </div>
        <div className="ud-scroll-track" aria-hidden="true">
          <div className="ud-scroll-fill" style={{ width: `${scrollProgress}%` }} />
        </div>
      </nav>

      {/* Complete Vertically Scrollable Section Cards */}
      <div className="ud-sections-stack">
          {/* OVERVIEW */}
          <div id="sec-overview" className={`ud-section stack-lg ${activeSection === 'sec-overview' ? 'ud-section--active' : ''}`}>
              <div className="ud-section-head">
                <h2 className="card-title">Overview</h2>
                <Badge tone="neutral">Profile & Social</Badge>
              </div>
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
                    <div className="info-value">{formatPhone(user.countryCode, user.phoneNumber)}</div>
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
                    const label = platform.charAt(0).toUpperCase() + platform.slice(1)
                    return (
                      <div key={platform} className="ud-social-item">
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
                          <div className={value ? 'cell-primary truncate' : 'text-muted'}>{value || 'Not linked'}</div>
                        </div>
                        {value && (
                          <div className="ud-social-actions">
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon btn-sm"
                              title={`Copy ${label}`}
                              aria-label={`Copy ${label}`}
                              onClick={() => copyText(value, label)}
                            >
                              <Copy size={13} />
                            </button>
                            <a
                              href={buildSocialUrl(platform, value)}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-secondary btn-icon btn-sm"
                              title={`Open ${label}`}
                              aria-label={`Open ${label}`}
                            >
                              <ExternalLink size={13} />
                            </a>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {referredBy && (
                  <div className="info-item">
                    <div className="info-label">Referred By</div>
                    <div className="row-between">
                      <UserLink userId={referredBy.userId} label={referredBy.userLabel} />
                      <span className="mono cell-secondary">Code: {referredBy.inviteCodeUsed} · Tier {referredBy.tierLevel}</span>
                    </div>
                  </div>
                )}

                <div className="info-item">
                  <div className="info-label">Complete Record Counts</div>
                  <div className="row-flex" style={{ flexWrap: 'wrap', marginTop: 6 }}>
                    <Badge tone="neutral">{counts.depositsCount} Deposits</Badge>
                    <Badge tone="neutral">{counts.withdrawalsCount} Withdrawals</Badge>
                    <Badge tone="neutral">{counts.bankAccountsCount} Banks</Badge>
                    <Badge tone="neutral">{counts.transactionsCount} Transactions</Badge>
                    <Badge tone="neutral">{counts.gameBetsCount} Bets</Badge>
                    <Badge tone="neutral">{counts.promoClaimsCount} Promo Claims</Badge>
                    <Badge tone="neutral">{counts.favoriteGamesCount} Favorites</Badge>
                    <Badge tone="neutral">{counts.readMessagesCount} Read Msgs</Badge>
                    <Badge tone="accent">{counts.referralsCount} Referrals</Badge>
                  </div>
                </div>
              </div>
              </div>
          </div>

          {/* FINANCE: Wallet + Deposits + Withdrawals + Bank Accounts */}
              <div id="sec-finance" className={`ud-section stack-lg ${activeSection === 'sec-finance' ? 'ud-section--active' : ''}`}>
                <div className="ud-section-head">
                  <h2 className="card-title">Finance</h2>
                  <Badge tone="accent">{counts.depositsCount + counts.withdrawalsCount + counts.bankAccountsCount} records</Badge>
                </div>
              <div className="grid-2">
                <div className="stack-sm">
                  <div className="row-flex">
                    <Wallet size={16} />
                    <h2 className="card-title">Wallet Breakdown ({wallet.currency})</h2>
                  </div>
                  <div className="info-grid">
                    <div className="info-item">
                      <div className="info-label">Available</div>
                      <div className="info-value text-success">{formatCurrency(Number(wallet.availableBalance || 0), wallet.currency)}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">Bonus</div>
                      <div className="info-value">{formatCurrency(Number(wallet.bonusBalance || 0), wallet.currency)}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">Locked</div>
                      <div className="info-value">{formatCurrency(Number(wallet.lockedBalance || 0), wallet.currency)}</div>
                    </div>
                    <div className="info-item">
                      <div className="info-label">Total Bonus Claimed</div>
                      <div className="info-value">{formatCurrency(Number(wallet.totalBonusClaimed || 0), wallet.currency)}</div>
                    </div>
                  </div>
                </div>
                <div className="info-item stack-sm" style={{ alignSelf: 'end' }}>
                  <div className="row-between">
                    <span className="info-label" style={{ margin: 0 }}>Wagering Progress</span>
                    <strong>{wagerPct}%</strong>
                  </div>
                  <div className="ud-progress-track">
                    <div className="ud-progress-fill" style={{ width: `${wagerPct}%` }} />
                  </div>
                  <span className="cell-secondary">
                    {formatCurrency(wagerDone, wallet.currency)} / {formatCurrency(wagerReq, wallet.currency)}
                  </span>
                </div>
              </div>

              <div className="stack-sm">
                <h2 className="card-title">Deposits ({deposits.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Order No</th><th>Amount</th><th>Bonus</th><th>Method</th><th>Proof</th><th>Status</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                      {deposits.length === 0 ? (
                        <tr><td colSpan={7} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No deposits yet.</td></tr>
                      ) : deposits.map((d) => (
                        <tr key={d.id}>
                          <td className="mono">{d.orderNo}</td>
                          <td>{formatCurrency(Number(d.amount), wallet.currency)}</td>
                          <td className="text-success">{Number(d.bonusAmount) > 0 ? `+${formatCurrency(Number(d.bonusAmount), wallet.currency)}` : '—'}</td>
                          <td><Badge tone="neutral">{d.paymentMethod}</Badge></td>
                          <td>
                            {d.proofImageUrl ? (
                              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPreviewSrc(resolveAdminAssetUrl(d.proofImageUrl!))}>
                                <Eye size={13} /> Proof
                              </button>
                            ) : '—'}
                          </td>
                          <td>
                            <StatusBadge status={d.status} />
                            {d.rejectionReason && <div className="cell-secondary text-danger">{d.rejectionReason}</div>}
                          </td>
                          <td className="text-secondary">{formatDateTime(d.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="stack-sm">
                <h2 className="card-title">Withdrawals ({withdrawals.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Order No</th><th>Requested</th><th>Fee</th><th>Net</th><th>Payout Ref</th><th>Status</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                      {withdrawals.length === 0 ? (
                        <tr><td colSpan={7} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No withdrawals yet.</td></tr>
                      ) : withdrawals.map((w) => (
                        <tr key={w.id}>
                          <td className="mono">{w.orderNo}</td>
                          <td>{formatCurrency(Number(w.amount), wallet.currency)}</td>
                          <td>{formatCurrency(Number(w.fee), wallet.currency)}</td>
                          <td><strong>{formatCurrency(Number(w.netAmount), wallet.currency)}</strong></td>
                          <td className="mono">{w.payoutRef || '—'}</td>
                          <td>
                            <StatusBadge status={w.status} />
                            {w.rejectionReason && <div className="cell-secondary text-danger">{w.rejectionReason}</div>}
                          </td>
                          <td className="text-secondary">{formatDateTime(w.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="stack-sm">
                <h2 className="card-title">Linked Bank Accounts ({bankAccounts.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Method</th><th>Account Title</th><th>Number</th><th>Bank / Branch</th><th>Default</th><th>Verified</th></tr>
                    </thead>
                    <tbody>
                      {bankAccounts.length === 0 ? (
                        <tr><td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No bank accounts linked.</td></tr>
                      ) : bankAccounts.map((b) => (
                        <tr key={b.id}>
                          <td><Badge tone="neutral">{b.methodType}</Badge></td>
                          <td className="cell-primary">{b.accountTitle}</td>
                          <td className="mono">{b.accountNumber}</td>
                          <td>{[b.bankName, b.ifscOrBranchCode].filter(Boolean).join(' · ') || '—'}</td>
                          <td>{b.isDefault ? <Badge tone="accent">Default</Badge> : '—'}</td>
                          <td><Badge tone={b.isVerified ? 'success' : 'warning'}>{b.isVerified ? 'Verified' : 'Pending'}</Badge></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              </div>

              {/* LEDGER & BETS */}
              <div id="sec-ledger" className={`ud-section stack-lg ${activeSection === 'sec-ledger' ? 'ud-section--active' : ''}`}>
                <div className="ud-section-head">
                  <h2 className="card-title">Ledger & Bets</h2>
                  <Badge tone="neutral">{counts.transactionsCount + counts.gameBetsCount + counts.promoClaimsCount} records</Badge>
                </div>
              <div className="stack-sm">
                <h2 className="card-title">Transactions Ledger ({transactions.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Reference</th><th>Type</th><th>Dir</th><th>Amount</th><th>Before → After</th><th>Status</th><th>Remark</th><th>Time</th></tr>
                    </thead>
                    <tbody>
                      {transactions.length === 0 ? (
                        <tr><td colSpan={8} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No transactions yet.</td></tr>
                      ) : transactions.map((t) => (
                        <tr key={t.id}>
                          <td className="mono">{t.referenceId}</td>
                          <td><Badge tone="neutral">{t.type}</Badge></td>
                          <td><StatusBadge status={t.direction} /></td>
                          <td className={t.direction === 'CREDIT' ? 'text-success' : 'text-danger'}>
                            <strong>{t.direction === 'CREDIT' ? '+' : '-'}{formatCurrency(Number(t.amount), wallet.currency)}</strong>
                          </td>
                          <td className="text-secondary">{formatCurrency(Number(t.balanceBefore), wallet.currency)} → {formatCurrency(Number(t.balanceAfter), wallet.currency)}</td>
                          <td><StatusBadge status={t.status} /></td>
                          <td className="text-secondary">{t.remark || '—'}</td>
                          <td className="text-secondary">{formatDateTime(t.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="stack-sm">
                <h2 className="card-title">Game Bets ({gameBets.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Round</th><th>Game</th><th>Bet</th><th>Win</th><th>Net</th><th>Status</th><th>Date</th></tr>
                    </thead>
                    <tbody>
                      {gameBets.length === 0 ? (
                        <tr><td colSpan={7} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No game bets yet.</td></tr>
                      ) : gameBets.map((g) => (
                        <tr key={g.id}>
                          <td className="mono">{g.roundId}</td>
                          <td className="cell-primary">{g.gameTitle}</td>
                          <td>{formatCurrency(Number(g.betAmount), wallet.currency)}</td>
                          <td>{formatCurrency(Number(g.winAmount), wallet.currency)}</td>
                          <td className={Number(g.netProfit) >= 0 ? 'text-success' : 'text-danger'}>{formatCurrency(Number(g.netProfit), wallet.currency)}</td>
                          <td><StatusBadge status={g.status} /></td>
                          <td className="text-secondary">{formatDateTime(g.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="stack-sm">
                <h2 className="card-title">Promo Claims ({promoClaims.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Promotion</th><th>Amount</th><th>Status</th><th>Claimed At</th></tr>
                    </thead>
                    <tbody>
                      {promoClaims.length === 0 ? (
                        <tr><td colSpan={4} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No promo claims yet.</td></tr>
                      ) : promoClaims.map((pc) => (
                        <tr key={pc.id}>
                          <td className="cell-primary">{pc.promotionTitle}</td>
                          <td>{formatCurrency(Number(pc.amount), wallet.currency)}</td>
                          <td><StatusBadge status={pc.status} /></td>
                          <td className="text-secondary">{formatDateTime(pc.claimedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              </div>

          {/* SESSIONS (Full Device Metadata) */}
          <div id="sec-sessions" className={`ud-section stack-md ${activeSection === 'sec-sessions' ? 'ud-section--active' : ''}`}>
            <div className="ud-section-head">
              <h2 className="card-title">Sessions</h2>
              <Badge tone="accent">{counts.activeSessions} active / {counts.totalSessions} total</Badge>
            </div>
            <p className="text-muted" style={{ fontSize: 13 }}>
              Active sessions are pinned above inactive/revoked sessions with full lifecycle, network, and device fingerprint details.
            </p>
            {sessions.length === 0 ? (
              <div className="empty-state">
                <Smartphone size={28} />
                <div className="empty-state-title">No sessions recorded yet</div>
              </div>
            ) : (
              sessions.map((s) => {
                const DeviceIcon = s.deviceType === 'DESKTOP' ? Monitor : s.deviceType === 'TABLET' ? Tablet : Smartphone
                const locationText = [s.city, s.state, s.region, s.country].filter(Boolean).join(', ')
                const coordsText = s.latitude != null && s.longitude != null ? `${s.latitude}, ${s.longitude}` : ''
                const browserLabel = [s.browserName || 'Unknown Browser', s.browserVersion].filter(Boolean).join(' ')
                const osLabel = [s.operatingSystem || 'Unknown OS', s.osVersion].filter(Boolean).join(' ')
                const hardwareLabel = [s.deviceBrand, s.deviceModel].filter(Boolean).join(' ')
                const clientLabel = [s.clientName, s.clientVersion ? `v${s.clientVersion}` : ''].filter(Boolean).join(' ')

                return (
                  <div key={s.id} className={`ud-session-card ${s.isActive ? 'ud-session-card--active' : ''}`}>
                    <div className="ud-session-head">
                      <div className="row-flex" style={{ alignItems: 'flex-start', gap: 12 }}>
                        <div className="ud-session-icon">
                          <DeviceIcon size={19} />
                        </div>
                        <div className="stack-sm" style={{ gap: 6 }}>
                          <div className="ud-session-title">
                            {browserLabel} · {osLabel}
                          </div>
                          <div className="row-flex" style={{ flexWrap: 'wrap', gap: 6 }}>
                            <Badge tone="neutral">{s.deviceType}</Badge>
                            {hardwareLabel && <Badge tone="info">{hardwareLabel}</Badge>}
                            {clientLabel && <Badge tone="accent">{clientLabel}</Badge>}
                            {s.countryCode && <Badge tone="neutral">{s.countryCode}</Badge>}
                          </div>
                        </div>
                      </div>
                      <div className="stack-sm" style={{ alignItems: 'flex-end', gap: 6 }}>
                        <StatusBadge status={s.isActive ? 'ACTIVE' : 'CANCELLED'} label={s.isActive ? 'Active' : 'Inactive / Revoked'} />
                        <button type="button" className="ud-session-copy-btn mono" onClick={() => copyText(s.id, 'Session ID')}>
                          ID: {s.id.slice(-8)} <Copy size={11} />
                        </button>
                      </div>
                    </div>

                    <div className="ud-session-panels">
                      {/* Panel 1: Timeline & Lifecycle */}
                      <div className="ud-session-panel">
                        <div className="ud-session-panel-title">
                          <Clock size={12} /> Timeline & Lifecycle
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Login At</span>
                          <span className="ud-session-v">{formatDateTime(s.loginAt)}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Last Active</span>
                          <span className="ud-session-v">{formatDateTime(s.lastActiveAt)}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Expires At</span>
                          <span className="ud-session-v">{formatDateTime(s.expiresAt)}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Revoked At</span>
                          <span className={`ud-session-v ${s.revokedAt ? 'text-danger' : ''}`}>
                            {s.revokedAt ? formatDateTime(s.revokedAt) : '—'}
                          </span>
                        </div>
                        {s.revokeReason && (
                          <div className="ud-session-kv">
                            <span className="ud-session-k">Reason</span>
                            <span className="ud-session-v text-danger">{s.revokeReason}</span>
                          </div>
                        )}
                      </div>

                      {/* Panel 2: Network & Location */}
                      <div className="ud-session-panel">
                        <div className="ud-session-panel-title">
                          <Globe2 size={12} /> Network & Location
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">IP Address</span>
                          <span className="ud-session-v mono">
                            {s.ipAddress ? (
                              <button type="button" className="ud-session-copy-btn mono" onClick={() => copyText(s.ipAddress!, 'IP Address')}>
                                {s.ipAddress} <Copy size={11} />
                              </button>
                            ) : (
                              '—'
                            )}
                          </span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Location</span>
                          <span className="ud-session-v">{locationText || 'Unknown'}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Coordinates</span>
                          <span className="ud-session-v mono">{coordsText || '—'}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Connection</span>
                          <span className="ud-session-v">{s.connectionType || '—'}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Timezone</span>
                          <span className="ud-session-v">{s.timezone || '—'}</span>
                        </div>
                      </div>

                      {/* Panel 3: Device & Browser Fingerprint */}
                      <div className="ud-session-panel">
                        <div className="ud-session-panel-title">
                          <DeviceIcon size={12} /> Device & Browser
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Brand / Model</span>
                          <span className="ud-session-v">{hardwareLabel || 'Unknown'}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Browser Engine</span>
                          <span className="ud-session-v">{s.browserEngine || '—'}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Screen</span>
                          <span className="ud-session-v mono">{s.screenResolution || '—'}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Language</span>
                          <span className="ud-session-v">{s.language || '—'}</span>
                        </div>
                        <div className="ud-session-kv">
                          <span className="ud-session-k">Device ID</span>
                          <span className="ud-session-v mono">
                            {s.deviceId ? (
                              <button type="button" className="ud-session-copy-btn mono" onClick={() => copyText(s.deviceId!, 'Device ID')}>
                                {s.deviceId.slice(0, 12)}… <Copy size={11} />
                              </button>
                            ) : (
                              '—'
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {s.userAgent && (
                      <div className="ud-ua-box">
                        <span>
                          <strong style={{ color: 'var(--text-muted)', marginRight: 6 }}>UA:</strong>
                          {s.userAgent}
                        </span>
                        <button type="button" className="ud-session-copy-btn" title="Copy User-Agent" onClick={() => copyText(s.userAgent!, 'User-Agent')}>
                          <Copy size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </div>

          {/* SECURITY & OTP */}
          <div id="sec-security" className={`ud-section stack-lg ${activeSection === 'sec-security' ? 'ud-section--active' : ''}`}>
            <div className="ud-section-head">
              <h2 className="card-title">Security & OTP</h2>
              <Badge tone="neutral">Safe Status Flags</Badge>
            </div>
            <div className="notice-banner">
                <ShieldCheck size={16} />
                <span>Password/PIN hashes, TOTP secrets, backup codes, refresh tokens, security answers, and raw OTP codes stay masked for safety.</span>
              </div>
              <div className="ud-security-grid">
                <div className="info-item">
                  <div className="info-label">Withdrawal Password</div>
                  <div className="info-value"><Badge tone={security.isWithdrawalPasswordSet ? 'success' : 'warning'}>{security.isWithdrawalPasswordSet ? 'Set' : 'Unset'}</Badge></div>
                </div>
                <div className="info-item">
                  <div className="info-label">Google Authenticator (2FA)</div>
                  <div className="info-value"><Badge tone={security.totpEnabled ? 'success' : 'neutral'}>{security.totpEnabled ? 'Enabled' : 'Disabled'}</Badge></div>
                </div>
                <div className="info-item">
                  <div className="info-label">Security Question</div>
                  <div className="info-value">{security.securityQuestionText || (security.hasSecurityQuestion ? 'Configured' : 'Not set')}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Password Changed At</div>
                  <div className="info-value">{formatDateTime(security.passwordChangedAt)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Withdrawal PIN Changed At</div>
                  <div className="info-value">{formatDateTime(security.withdrawalPasswordChangedAt)}</div>
                </div>
                <div className="info-item">
                  <div className="info-label">Failed Attempts / Lock</div>
                  <div className="info-value">
                    {security.failedLoginAttempts} attempts ·{' '}
                    {security.lockedUntil ? (
                      <Badge tone="danger"><Lock size={11} /> Locked until {formatDateTime(security.lockedUntil)}</Badge>
                    ) : (
                      <Badge tone="success">Unlocked</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="stack-sm">
                <h2 className="card-title">OTP Verification Logs ({otpLogs.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Target</th><th>Channel</th><th>Purpose</th><th>Attempts</th><th>Status</th><th>IP</th><th>Expires</th></tr>
                    </thead>
                    <tbody>
                      {otpLogs.length === 0 ? (
                        <tr><td colSpan={7} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No OTP records found for this user.</td></tr>
                      ) : otpLogs.map((otp) => (
                        <tr key={otp.id}>
                          <td className="mono">{otp.target}</td>
                          <td><Badge tone="neutral">{otp.channel}</Badge></td>
                          <td><Badge tone="info">{otp.purpose}</Badge></td>
                          <td>{otp.attempts}</td>
                          <td><StatusBadge status={otp.verifiedAt ? 'VERIFIED' : new Date(otp.expiresAt).getTime() < loadedAt ? 'EXPIRED' : 'PENDING'} /></td>
                          <td className="mono text-secondary">{otp.ipAddress || '—'}</td>
                          <td className="text-secondary">{formatDateTime(otp.expiresAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          {/* SOCIAL, REFERRALS, FAVORITES, MESSAGES & FEEDBACKS */}
          <div id="sec-social" className={`ud-section stack-lg ${activeSection === 'sec-social' ? 'ud-section--active' : ''}`}>
            <div className="ud-section-head">
              <h2 className="card-title">Social & Feedback</h2>
              <Badge tone="neutral">{counts.totalFeedbacks + counts.referralsCount} records</Badge>
            </div>
            <div className="stack-sm">
                <h2 className="card-title">Referrals Invited ({referrals.length})</h2>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Invitee</th><th>Code</th><th>Tier</th><th>Subordinate Deposit</th><th>Subordinate Bet</th><th>Commission</th><th>Joined</th></tr>
                    </thead>
                    <tbody>
                      {referrals.length === 0 ? (
                        <tr><td colSpan={7} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No invited users yet.</td></tr>
                      ) : referrals.map((r) => (
                        <tr key={r.id}>
                          <td><UserLink userId={r.userId} label={r.userLabel} /></td>
                          <td className="mono">{r.inviteCodeUsed}</td>
                          <td><Badge tone="info">Tier {r.tierLevel}</Badge></td>
                          <td>{formatCurrency(Number(r.totalSubordinateDeposit), wallet.currency)}</td>
                          <td>{formatCurrency(Number(r.totalSubordinateBet), wallet.currency)}</td>
                          <td className="text-success"><strong>{formatCurrency(Number(r.commissionEarned), wallet.currency)}</strong></td>
                          <td className="text-secondary">{formatDateShort(r.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="grid-2">
                <div className="stack-sm">
                  <h2 className="card-title">Favorite Games ({favoriteGames.length})</h2>
                  {favoriteGames.length === 0 ? (
                    <p className="text-muted">No favorite games yet.</p>
                  ) : (
                    <div className="row-flex" style={{ flexWrap: 'wrap' }}>
                      {favoriteGames.map((fg) => (
                        <Badge key={fg.id} tone="neutral">
                          {fg.title} {fg.provider ? `· ${fg.provider}` : ''}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="stack-sm">
                  <h2 className="card-title">Read Messages ({readMessages.length})</h2>
                  {readMessages.length === 0 ? (
                    <p className="text-muted">No read message records yet.</p>
                  ) : (
                    readMessages.slice(0, 6).map((rm) => (
                      <div key={rm.id} className="ud-social-item">
                        <span className="cell-primary truncate">{rm.title}</span>
                        <span className="cell-secondary">{formatDateShort(rm.readAt)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="stack-sm">
                <div className="row-between">
                  <h2 className="card-title">Feedback Submissions ({counts.totalFeedbacks})</h2>
                  <Link to={ROUTES.FEEDBACKS} className="btn btn-secondary btn-sm">Open Queue</Link>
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
                      {fb.attachments.length > 0 && (
                        <div className="ud-feedback-thumbs">
                          {fb.attachments.map((att) => {
                            const url = resolveAdminAssetUrl(att.url)
                            return att.kind === FeedbackAttachmentKind.IMAGE ? (
                              <button
                                key={att.url}
                                type="button"
                                className="ud-feedback-thumb"
                                title={`Preview ${att.name}`}
                                onClick={() => setPreviewSrc(url)}
                              >
                                <img src={url} alt={att.name} />
                              </button>
                            ) : (
                              <a key={att.url} href={url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                                <Paperclip size={12} /> MP4 · {att.name}
                              </a>
                            )
                          })}
                        </div>
                      )}
                      {fb.adminNote && <div className="cell-secondary"><strong>Team note:</strong> {fb.adminNote}</div>}
                      <div className="row-between cell-secondary">
                        <span>{formatDateTime(fb.createdAt)}</span>
                        {Number(fb.rewardAmount || 0) > 0 && (
                          <strong className="text-success">Reward {formatCurrency(Number(fb.rewardAmount), wallet.currency)} {fb.isRewardClaimed ? '(Claimed)' : ''}</strong>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

          {/* AUDIT LOGS */}
          <div id="sec-audit" className={`ud-section stack-sm ${activeSection === 'sec-audit' ? 'ud-section--active' : ''}`}>
            <div className="ud-section-head">
              <h2 className="card-title">Audit Logs</h2>
              <Badge tone="neutral">{counts.auditLogsCount} records</Badge>
            </div>
            <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr><th>Action</th><th>Actor Role</th><th>Target Type</th><th>IP</th><th>Time</th><th /></tr>
                  </thead>
                  <tbody>
                    {auditLogs.length === 0 ? (
                      <tr><td colSpan={6} className="text-muted" style={{ textAlign: 'center', padding: 20 }}>No audit logs for this user yet.</td></tr>
                    ) : auditLogs.map((al) => (
                      <tr key={al.id}>
                        <td><Badge tone="accent">{al.action}</Badge></td>
                        <td>{al.actorRole}</td>
                        <td>{al.targetType || '—'}</td>
                        <td className="mono text-secondary">{al.ipAddress || '—'}</td>
                        <td className="text-secondary">{formatDateTime(al.createdAt)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDiffLog(al)}>
                            <FileCode2 size={13} /> Diff
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
      </div>

      <ImagePreviewModal open={Boolean(previewSrc)} src={previewSrc} title="Attachment Preview" onClose={() => setPreviewSrc(null)} />

      <Modal open={Boolean(diffLog)} title="Audit Snapshot" subtitle={diffLog?.action} size="lg" onClose={() => setDiffLog(null)}>
        {diffLog && (
          <div className="grid-2">
            <div>
              <div className="field-label" style={{ marginBottom: 6 }}>Before</div>
              <pre className="code-diff">{JSON.stringify(diffLog.before ?? null, null, 2)}</pre>
            </div>
            <div>
              <div className="field-label" style={{ marginBottom: 6 }}>After</div>
              <pre className="code-diff">{JSON.stringify(diffLog.after ?? null, null, 2)}</pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, MessageSquareHeart, TrendingUp, Users } from 'lucide-react'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { DeferredSection } from '@/components/ui/DeferredSection'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/Badge'
import { UserLink } from '@/components/ui/UserLink'
import { ROUTES } from '@/config/navigation'
import { useTheme } from '@/context/ThemeContext'
import { useAdminData } from '@/context/AdminDataContext'
import { DASHBOARD_TREND_DATA } from '@/data/mockStore'
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/format'
import { DepositStatus, FeedbackStatus, WithdrawalStatus } from '@/types/enums'

export function DashboardPage() {
  const { theme } = useTheme()
  const { badgeCounts, deposits, withdrawals, feedbacks, games } = useAdminData()
  const isDark = theme === 'dark'
  const primaryChart = 'var(--chart-primary)'
  const secondaryChart = 'var(--chart-secondary)'
  const barColor = 'var(--chart-bar)'

  const pendingDeposits = deposits.filter((d) => d.status === DepositStatus.PENDING)
  const pendingWithdrawals = withdrawals.filter(
    (w) => w.status === WithdrawalStatus.PENDING || w.status === WithdrawalStatus.UNDER_REVIEW,
  )
  const pendingFeedbacks = feedbacks.filter((f) => f.status === FeedbackStatus.PENDING)
  const topGames = [...games].sort((a, b) => b.playCount - a.playCount).slice(0, 5)

  return (
    <div className="stack-lg">
      <PageHeader
        title="Overview Dashboard"
        subtitle="Platform health, pending review queues, and 7-day cashflow snapshot."
        mode="preview"
        actions={
          <Link to={ROUTES.USERS} className="btn btn-primary">
            <Users size={16} /> View Live Users
          </Link>
        }
      />

      <div className="grid-4">
        <div className="card kpi-card kpi-card--featured">
          <div className="kpi-top">
            <span className="kpi-label">7-Day Deposits</span>
            <span className="kpi-icon">
              <TrendingUp size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={463000} formatter={(v) => formatCurrency(Math.round(v))} />
          </div>
          <div className="kpi-meta">+18.4% vs previous week</div>
        </div>

        <Link to={ROUTES.DEPOSITS} className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Pending Deposits</span>
            <span className="kpi-icon warning">
              <ArrowDownToLine size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={badgeCounts.pendingDeposits} />
          </div>
          <div className="kpi-meta">Requires proof verification</div>
        </Link>

        <Link to={ROUTES.WITHDRAWALS} className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Pending Withdrawals</span>
            <span className="kpi-icon danger">
              <ArrowUpFromLine size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={badgeCounts.pendingWithdrawals} />
          </div>
          <div className="kpi-meta">Awaiting approval or payout ref</div>
        </Link>

        <Link to={ROUTES.FEEDBACKS} className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Open Feedbacks</span>
            <span className="kpi-icon info">
              <MessageSquareHeart size={17} />
            </span>
          </div>
          <div className="kpi-value">
            <AnimatedNumber value={badgeCounts.pendingFeedbacks} />
          </div>
          <div className="kpi-meta">Pending reward evaluation</div>
        </Link>
      </div>

      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Deposits vs Withdrawals</h2>
              <p className="card-subtitle">Daily cashflow volume (last 7 days)</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DASHBOARD_TREND_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="deposits" stroke={primaryChart} fill={primaryChart} fillOpacity={isDark ? 0.2 : 0.14} strokeWidth={2.5} />
                <Area type="monotone" dataKey="withdrawals" stroke={secondaryChart} fill={secondaryChart} fillOpacity={isDark ? 0.14 : 0.34} strokeWidth={2.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">New User Registrations</h2>
              <p className="card-subtitle">Daily signups trend (last 7 days)</p>
            </div>
          </div>
          <div className="card-body" style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DASHBOARD_TREND_DATA}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="users" fill={barColor} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <DeferredSection minHeight={320} rootMargin="240px 0px">
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Needs Attention</h2>
              <p className="card-subtitle">Oldest pending items across money & feedback queues</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Queue</th>
                  <th>User / Ref</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {pendingDeposits.slice(0, 2).map((d) => (
                  <tr key={d.id}>
                    <td className="cell-primary">Deposit</td>
                    <td>
                      <UserLink userId={d.userId} label={d.userLabel} />
                      <div className="cell-secondary">{d.orderNo}</div>
                    </td>
                    <td>{formatCurrency(d.amount)}</td>
                    <td>
                      <StatusBadge status={d.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={ROUTES.DEPOSITS} className="btn btn-ghost btn-sm">
                        Review <ArrowRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
                {pendingWithdrawals.slice(0, 2).map((w) => (
                  <tr key={w.id}>
                    <td className="cell-primary">Withdrawal</td>
                    <td>
                      <UserLink userId={w.userId} label={w.userLabel} />
                      <div className="cell-secondary">{w.orderNo}</div>
                    </td>
                    <td>{formatCurrency(w.netAmount)}</td>
                    <td>
                      <StatusBadge status={w.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={ROUTES.WITHDRAWALS} className="btn btn-ghost btn-sm">
                        Review <ArrowRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
                {pendingFeedbacks.slice(0, 1).map((f) => (
                  <tr key={f.id}>
                    <td className="cell-primary">Feedback</td>
                    <td>
                      <UserLink userId={f.userId} label={f.userLabel} />
                      <div className="cell-secondary">{formatDateTime(f.createdAt)}</div>
                    </td>
                    <td>—</td>
                    <td>
                      <StatusBadge status={f.status} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={ROUTES.FEEDBACKS} className="btn btn-ghost btn-sm">
                        Open <ArrowRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
                {pendingDeposits.length === 0 && pendingWithdrawals.length === 0 && pendingFeedbacks.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 28 }} className="text-muted">
                      All review queues are clear.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Top Played Games</h2>
              <p className="card-subtitle">Ranked by total play count</p>
            </div>
            <Link to={ROUTES.GAMES} className="btn btn-secondary btn-sm">
              Manage
            </Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Provider</th>
                  <th>RTP</th>
                  <th style={{ textAlign: 'right' }}>Plays</th>
                </tr>
              </thead>
              <tbody>
                {topGames.map((g) => (
                  <tr key={g.id}>
                    <td>
                      <div className="row-flex">
                        <img src={g.thumbnailUrl} alt={g.title} className="thumb" loading="lazy" decoding="async" />
                        <div>
                          <div className="cell-primary">{g.title}</div>
                          <div className="cell-secondary mono">{g.gameCode}</div>
                        </div>
                      </div>
                    </td>
                    <td>{g.provider}</td>
                    <td>{g.rtpPercent ? `${g.rtpPercent}%` : '—'}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatNumber(g.playCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
      </DeferredSection>
    </div>
  )
}

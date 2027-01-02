import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, Clock, Download, Globe2, MapPin, ShieldCheck, Smartphone, UserPlus, Users } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { PageHeader } from '@/components/ui/PageHeader'
import { ROUTES } from '@/config/navigation'
import {
  CITY_STATS,
  COUNTRY_STATS,
  DEVICE_BREAKDOWN,
  GROWTH_SERIES,
  HOURLY_SIGNUPS,
  OS_BREAKDOWN,
  REGISTRATION_METHODS,
  RETENTION_COHORTS,
  THEME_PREFERENCES,
  VERIFICATION_FUNNEL,
  WEEKDAY_ACTIVITY,
  type AnalyticsRange,
} from '@/data/userAnalyticsData'
import { exportToCsv, formatNumber } from '@/lib/format'
import './UserAnalyticsPage.css'

const TOOLTIP_STYLE = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  fontSize: 12,
  color: 'var(--text)',
}

function getCohortClass(value: number | null): string {
  if (value === null) return ''
  if (value >= 65) return 'ua-cohort-cell ua-cohort-cell--high'
  if (value >= 45) return 'ua-cohort-cell ua-cohort-cell--mid'
  return 'ua-cohort-cell ua-cohort-cell--low'
}

export function UserAnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>('7d')
  const [countryFilter, setCountryFilter] = useState<string>('ALL')

  const series = GROWTH_SERIES[range]
  const periodNewUsers = useMemo(() => series.reduce((sum, point) => sum + point.newUsers, 0), [series])
  const peakHour = useMemo(() => HOURLY_SIGNUPS.reduce((best, cur) => (cur.signups > best.signups ? cur : best), HOURLY_SIGNUPS[0]), [])
  const topCountry = COUNTRY_STATS[0]
  const totalUsers = series[series.length - 1]?.cumulative ?? 1904

  const visibleCities = useMemo(
    () => (countryFilter === 'ALL' ? CITY_STATS : CITY_STATS.filter((c) => c.code === countryFilter)),
    [countryFilter],
  )

  const handleExport = () => {
    exportToCsv(
      `sr666-user-analytics-${range}.csv`,
      ['Period', 'NewUsers', 'ActiveUsers', 'CumulativeUsers'],
      series.map((p) => [p.label, p.newUsers, p.activeUsers, p.cumulative]),
    )
  }

  return (
    <div className="stack-lg">
      <PageHeader
        title="User Analytics"
        subtitle="Complete user growth, geographic distribution, peak arrival hours, onboarding funnel & retention insights."
        mode="preview"
        actions={
          <>
            <div className="ua-range-toggle" role="group" aria-label="Growth timeframe">
              {(['7d', '30d', '90d'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  className="ua-range-btn"
                  data-active={range === item}
                  onClick={() => setRange(item)}
                >
                  {item.toUpperCase()}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-secondary" onClick={handleExport}>
              <Download size={15} /> Export CSV
            </button>
            <Link to={ROUTES.USERS} className="btn btn-primary">
              <Users size={15} /> Live Users
            </Link>
          </>
        }
      />

      {/* Executive KPI Row */}
      <div className="grid-4">
        <div className="card kpi-card kpi-card--featured">
          <div className="kpi-top">
            <span className="kpi-label">Total Registered Users</span>
            <span className="kpi-icon">
              <Users size={17} />
            </span>
          </div>
          <div className="kpi-value">{formatNumber(totalUsers)}</div>
          <div className="kpi-meta">+21.6% vs prior {range.toUpperCase()}</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">New Signups ({range.toUpperCase()})</span>
            <span className="kpi-icon">
              <UserPlus size={17} />
            </span>
          </div>
          <div className="kpi-value">{formatNumber(periodNewUsers)}</div>
          <div className="kpi-meta">Peak arrival at {peakHour.hour} ({peakHour.signups} users/hr)</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active User Rate</span>
            <span className="kpi-icon info">
              <Activity size={17} />
            </span>
          </div>
          <div className="kpi-value">65.4%</div>
          <div className="kpi-meta">Top region: {topCountry.country} ({topCountry.share}%)</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Phone Verification Rate</span>
            <span className="kpi-icon">
              <ShieldCheck size={17} />
            </span>
          </div>
          <div className="kpi-value">74.2%</div>
          <div className="kpi-meta">1,412 of 1,904 accounts verified</div>
        </div>
      </div>

      {/* Quick Insight Highlight Strip */}
      <div className="ua-insight-banner">
        <div className="row-flex">
          <Clock size={16} />
          <span>
            <strong>Peak Signup Window:</strong> Most users join between <strong>18:00 – 23:00</strong>, especially on <strong>Saturday & Sunday</strong>.
          </span>
        </div>
        <Badge tone="accent">
          {CITY_STATS[0].city} & {CITY_STATS[1].city} drive 33.7% of all users
        </Badge>
      </div>

      {/* Growth & Cumulative Graph */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">User Growth & Cumulative Trend</h2>
            <p className="card-subtitle">New signups (bars) vs total active & cumulative users ({range.toUpperCase()})</p>
          </div>
          <Badge tone="neutral">{range.toUpperCase()} view</Badge>
        </div>
        <div className="card-body ua-chart-box">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
              <YAxis yAxisId="left" stroke="var(--text-muted)" fontSize={12} />
              <YAxis yAxisId="right" orientation="right" stroke="var(--text-muted)" fontSize={12} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar yAxisId="left" dataKey="newUsers" name="New Users" fill="var(--chart-bar)" radius={[7, 7, 0, 0]} />
              <Line yAxisId="left" type="monotone" dataKey="activeUsers" name="Active Users" stroke="var(--brand-highlight)" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line yAxisId="right" type="monotone" dataKey="cumulative" name="Total Cumulative" stroke="var(--text-muted)" strokeDasharray="4 4" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Countries & Cities Geography */}
      <div className="ua-split-layout">
        <section className="card">
          <div className="card-header">
            <div className="row-flex">
              <Globe2 size={17} />
              <div>
                <h2 className="card-title">Users by Country</h2>
                <p className="card-subtitle">Geographic reach & active engagement share</p>
              </div>
            </div>
          </div>
          <div className="card-body stack-md">
            <div className="ua-chart-box-sm">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={COUNTRY_STATS} layout="vertical" margin={{ left: 16, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis type="category" dataKey="country" stroke="var(--text-muted)" fontSize={12} width={92} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="users" name="Users" fill="var(--chart-primary)" radius={[0, 7, 7, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Country</th>
                    <th>Users</th>
                    <th>Share</th>
                    <th>Active Rate</th>
                    <th style={{ textAlign: 'right' }}>Growth</th>
                  </tr>
                </thead>
                <tbody>
                  {COUNTRY_STATS.map((c) => (
                    <tr key={c.code}>
                      <td>
                        <div className="row-flex">
                          <span className="ua-country-code">{c.code}</span>
                          <span className="cell-primary">{c.country}</span>
                        </div>
                      </td>
                      <td>{formatNumber(c.users)}</td>
                      <td>{c.share}%</td>
                      <td>{c.activeRate}%</td>
                      <td style={{ textAlign: 'right' }}>
                        <span className="ua-growth-pill">+{c.growthPct}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div className="row-flex">
              <MapPin size={17} />
              <div>
                <h2 className="card-title">Top Cities</h2>
                <p className="card-subtitle">Where your users come from</p>
              </div>
            </div>
            <select
              className="select ua-city-filter"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              aria-label="Filter cities by country"
            >
              <option value="ALL">All countries</option>
              {COUNTRY_STATS.filter((c) => c.code !== 'GL').map((c) => (
                <option key={c.code} value={c.code}>
                  {c.country}
                </option>
              ))}
            </select>
          </div>
          <div className="card-body ua-rank-list">
            {visibleCities.map((city) => (
              <div key={`${city.code}-${city.city}`} className="ua-rank-item">
                <div className="ua-rank-top">
                  <div className="row-flex">
                    <span className="ua-country-code">{city.code}</span>
                    <span className="cell-primary">{city.city}</span>
                    <span className="text-muted" style={{ fontSize: 12 }}>
                      {city.country}
                    </span>
                  </div>
                  <div className="row-flex">
                    <strong>{formatNumber(city.users)}</strong>
                    <span className="ua-growth-pill">+{city.growthPct}%</span>
                  </div>
                </div>
                <div className="ua-meter-track">
                  <div className="ua-meter-fill" style={{ width: `${Math.min(100, city.share * 4.5)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* When Users Arrive: Hourly & Weekday */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">When Users Join (Hourly Pattern)</h2>
              <p className="card-subtitle">Average signups by hour of day (local timezone)</p>
            </div>
            <Badge tone="success">Peak {peakHour.hour}</Badge>
          </div>
          <div className="card-body ua-chart-box-sm">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={HOURLY_SIGNUPS}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="hour" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="signups" name="Signups" stroke="var(--chart-primary)" fill="var(--brand-highlight)" fillOpacity={0.32} strokeWidth={2.4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Activity by Day of Week</h2>
              <p className="card-subtitle">New signups vs returning active users</p>
            </div>
          </div>
          <div className="card-body ua-chart-box-sm">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={WEEKDAY_ACTIVITY}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="active" name="Active Users" fill="var(--chart-primary)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="signups" name="New Signups" fill="var(--brand-highlight)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Onboarding Funnel & Signup Method */}
      <div className="ua-split-layout">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Onboarding & Verification Funnel</h2>
              <p className="card-subtitle">Conversion from registration to first deposit</p>
            </div>
          </div>
          <div className="card-body stack-md">
            {VERIFICATION_FUNNEL.map((stage, idx) => (
              <div key={stage.step} className="ua-funnel-row">
                <span className="cell-primary" style={{ fontSize: 13 }}>
                  {idx + 1}. {stage.step}
                </span>
                <div className="ua-meter-track" style={{ height: 12 }}>
                  <div
                    className={`ua-meter-fill ${idx === 0 || idx === VERIFICATION_FUNNEL.length - 1 ? 'ua-meter-fill--highlight' : ''}`}
                    style={{ width: `${stage.percent}%` }}
                  />
                </div>
                <div style={{ textAlign: 'right', fontSize: 13 }}>
                  <strong>{formatNumber(stage.count)}</strong>{' '}
                  <span className="text-muted">({stage.percent}%)</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Registration Method Split</h2>
              <p className="card-subtitle">Phone number vs Account ID signups</p>
            </div>
          </div>
          <div className="card-body ua-donut-wrap">
            <div style={{ width: '100%', height: 185 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={REGISTRATION_METHODS}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={4}
                  >
                    <Cell fill="var(--brand-primary)" />
                    <Cell fill="var(--brand-highlight)" />
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="ua-legend-list">
              {REGISTRATION_METHODS.map((item, idx) => (
                <div key={item.name} className="ua-legend-item">
                  <div className="row-flex">
                    <span
                      className="ua-legend-dot"
                      style={{ background: idx === 0 ? 'var(--brand-primary)' : 'var(--brand-highlight)' }}
                    />
                    <span className="cell-primary">{item.name}</span>
                  </div>
                  <span>
                    <strong>{formatNumber(item.value)}</strong> <span className="text-muted">({item.share}%)</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* Devices, OS & Preferences */}
      <div className="grid-3">
        {[
          { title: 'Device Breakdown', subtitle: 'How users access the platform', items: DEVICE_BREAKDOWN, icon: <Smartphone size={16} /> },
          { title: 'Operating System', subtitle: 'Detected from user_sessions', items: OS_BREAKDOWN, icon: <Activity size={16} /> },
          { title: 'Theme Preferences', subtitle: 'User display mode choices', items: THEME_PREFERENCES, icon: <Users size={16} /> },
        ].map((card) => (
          <section key={card.title} className="card">
            <div className="card-header">
              <div className="row-flex">
                {card.icon}
                <div>
                  <h2 className="card-title">{card.title}</h2>
                  <p className="card-subtitle">{card.subtitle}</p>
                </div>
              </div>
            </div>
            <div className="card-body ua-rank-list">
              {card.items.map((item) => (
                <div key={item.name} className="ua-rank-item">
                  <div className="ua-rank-top">
                    <span className="text-secondary">{item.name}</span>
                    <span>
                      <strong>{item.share}%</strong> <span className="text-muted">({formatNumber(item.value)})</span>
                    </span>
                  </div>
                  <div className="ua-meter-track">
                    <div className="ua-meter-fill" style={{ width: `${item.share}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Cohort Retention Matrix */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Weekly Cohort Retention</h2>
            <p className="card-subtitle">Percentage of newly registered users returning on Day 1, 3, 7, 14 & 30</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Cohort Week</th>
                <th>Size</th>
                <th style={{ textAlign: 'center' }}>Day 1</th>
                <th style={{ textAlign: 'center' }}>Day 3</th>
                <th style={{ textAlign: 'center' }}>Day 7</th>
                <th style={{ textAlign: 'center' }}>Day 14</th>
                <th style={{ textAlign: 'center' }}>Day 30</th>
              </tr>
            </thead>
            <tbody>
              {RETENTION_COHORTS.map((row) => (
                <tr key={row.cohort}>
                  <td className="cell-primary">{row.cohort}</td>
                  <td>{formatNumber(row.users)}</td>
                  {[row.d1, row.d3, row.d7, row.d14, row.d30].map((val, i) => (
                    <td key={`${row.cohort}-${i}`} style={{ textAlign: 'center' }}>
                      {val === null ? (
                        <span className="text-muted">—</span>
                      ) : (
                        <span className={getCohortClass(val)}>{val}%</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

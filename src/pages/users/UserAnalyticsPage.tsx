import { useCallback, useEffect, useState } from 'react'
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
import { Activity, Clock, Download, Globe2, MapPin, RefreshCw, ShieldCheck, Smartphone, UserPlus, Users } from 'lucide-react'
import { toast } from 'react-toastify'
import { AnimatedBar } from '@/components/ui/AnimatedBar'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { Badge } from '@/components/ui/Badge'
import { DeferredSection } from '@/components/ui/DeferredSection'
import { PageHeader } from '@/components/ui/PageHeader'
import { ROUTES } from '@/config/navigation'
import { exportToCsv } from '@/lib/format'
import {
  getUserAnalyticsActivityApi,
  getUserAnalyticsGeographyApi,
  getUserAnalyticsOverviewApi,
  type AnalyticsRange,
  type UserAnalyticsActivityData,
  type UserAnalyticsGeographyData,
  type UserAnalyticsOverviewData,
} from '@/services/adminApi'
import './UserAnalyticsPage.css'

const TOOLTIP_STYLE = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  fontSize: 12,
  color: 'var(--text)',
}

const DEVICE_LABELS: Record<string, string> = {
  MOBILE: 'Mobile',
  DESKTOP: 'Desktop',
  TABLET: 'Tablet',
  BOT: 'Bot',
  UNKNOWN: 'Unknown',
}

function formatDeviceLabel(raw: string): string {
  const upper = raw.trim().toUpperCase()
  if (DEVICE_LABELS[upper]) return DEVICE_LABELS[upper]
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase()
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

  // Progressive section flags: overview loads immediately (above the fold),
  // geography & activity pre-fetch ahead of viewport as the user scrolls.
  const [geoRequested, setGeoRequested] = useState(false)
  const [activityRequested, setActivityRequested] = useState(false)

  const [overview, setOverview] = useState<UserAnalyticsOverviewData | null>(null)
  const [geography, setGeography] = useState<UserAnalyticsGeographyData | null>(null)
  const [activity, setActivity] = useState<UserAnalyticsActivityData | null>(null)
  const [loading, setLoading] = useState(true)
  const [geoLoading, setGeoLoading] = useState(false)
  const [activityLoading, setActivityLoading] = useState(false)

  const handleGeoVisible = useCallback(() => {
    setGeoRequested(true)
  }, [])

  const handleActivityVisible = useCallback(() => {
    setActivityRequested(true)
  }, [])

  const refreshLoaded = useCallback(
    async (selectedRange: AnalyticsRange, selectedCountry: string) => {
      setLoading(true)
      try {
        const tasks: Promise<void>[] = [
          getUserAnalyticsOverviewApi(selectedRange).then((ov) => setOverview(ov)),
        ]
        if (geoRequested) {
          setGeoLoading(true)
          tasks.push(
            getUserAnalyticsGeographyApi(selectedCountry)
              .then((geo) => setGeography(geo))
              .finally(() => setGeoLoading(false)),
          )
        }
        if (activityRequested) {
          setActivityLoading(true)
          tasks.push(
            getUserAnalyticsActivityApi(selectedRange)
              .then((act) => setActivity(act))
              .finally(() => setActivityLoading(false)),
          )
        }
        await Promise.all(tasks)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load user analytics.')
      } finally {
        setLoading(false)
      }
    },
    [geoRequested, activityRequested],
  )

  // Priority 1: Above-the-fold overview data loads immediately.
  useEffect(() => {
    let cancelled = false
    getUserAnalyticsOverviewApi(range)
      .then((ov) => {
        if (cancelled) return
        setOverview(ov)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load user analytics.')
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [range])

  // Priority 2: Geography loads only when approaching viewport.
  useEffect(() => {
    if (!geoRequested) return
    let cancelled = false
    const raf = window.requestAnimationFrame(() => setGeoLoading(true))
    getUserAnalyticsGeographyApi(countryFilter)
      .then((geo) => {
        if (cancelled) return
        setGeography(geo)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load geography analytics.')
      })
      .finally(() => {
        if (!cancelled) setGeoLoading(false)
      })
    return () => {
      cancelled = true
      window.cancelAnimationFrame(raf)
    }
  }, [geoRequested, countryFilter])

  // Priority 3: Activity / devices / cohorts load only when approaching viewport.
  useEffect(() => {
    if (!activityRequested) return
    let cancelled = false
    const raf = window.requestAnimationFrame(() => setActivityLoading(true))
    getUserAnalyticsActivityApi(range)
      .then((act) => {
        if (cancelled) return
        setActivity(act)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        toast.error(err instanceof Error ? err.message : 'Failed to load activity analytics.')
      })
      .finally(() => {
        if (!cancelled) setActivityLoading(false)
      })
    return () => {
      cancelled = true
      window.cancelAnimationFrame(raf)
    }
  }, [activityRequested, range])

  const series = overview?.growthSeries ?? []
  const countries = geography?.countries ?? []
  const cities = geography?.cities ?? []
  const hourlySignups = activity?.hourlySignups ?? []
  const weekdayActivity = activity?.weekdayActivity ?? []
  const peakHour = activity?.peakHour
  const topCountry = countries[0]
  const topCity = cities[0]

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
        subtitle="Live growth, geographic distribution, arrival hours, onboarding funnel & cohort retention."
        mode="live"
        actions={
          <>
            <div className="ua-range-toggle" role="group" aria-label="Growth timeframe">
              {(['7d', '30d', '90d'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  className="ua-range-btn"
                  data-active={range === item}
                  onClick={() => {
                    if (range === item) return
                    setRange(item)
                    setLoading(true)
                  }}
                >
                  {item.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void refreshLoaded(range, countryFilter)}
              disabled={loading}
            >
              <RefreshCw size={15} /> Refresh
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleExport} disabled={series.length === 0}>
              <Download size={15} /> Export CSV
            </button>
            <Link to={ROUTES.USERS} className="btn btn-primary">
              <Users size={15} /> Live Users
            </Link>
          </>
        }
      />

      {/* Above-the-fold Priority 1: Executive KPI Row */}
      <div className="grid-4">
        <div className="card kpi-card kpi-card--featured">
          <div className="kpi-top">
            <span className="kpi-label">Total Registered Users</span>
            <span className="kpi-icon">
              <Users size={17} />
            </span>
          </div>
          <div className="kpi-value">
            {overview ? <AnimatedNumber value={overview.summary.totalUsers} /> : '—'}
          </div>
          <div className="kpi-meta">
            {overview ? `${overview.summary.growthPct >= 0 ? '+' : ''}${overview.summary.growthPct}% vs prior ${range.toUpperCase()}` : 'Loading...'}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">New Signups ({range.toUpperCase()})</span>
            <span className="kpi-icon">
              <UserPlus size={17} />
            </span>
          </div>
          <div className="kpi-value">
            {overview ? <AnimatedNumber value={overview.summary.newUsersInRange} /> : '—'}
          </div>
          <div className="kpi-meta">
            {peakHour ? (
              <>
                Peak arrival at {peakHour.hour} (<AnimatedNumber value={peakHour.signups} /> users)
              </>
            ) : (
              'Scroll below for peak hours'
            )}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Active User Rate</span>
            <span className="kpi-icon info">
              <Activity size={17} />
            </span>
          </div>
          <div className="kpi-value">
            {overview ? (
              <AnimatedNumber
                value={overview.summary.activeUserRate}
                decimals={Number.isInteger(overview.summary.activeUserRate) ? 0 : 1}
                suffix="%"
              />
            ) : (
              '—'
            )}
          </div>
          <div className="kpi-meta">
            {topCountry ? (
              <>
                Top region: {topCountry.country} (<AnimatedNumber value={topCountry.share} decimals={Number.isInteger(topCountry.share) ? 0 : 1} suffix="%" />)
              </>
            ) : (
              <>
                <AnimatedNumber value={overview?.summary.activeUsersInRange ?? 0} /> active users
              </>
            )}
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Phone Verification Rate</span>
            <span className="kpi-icon">
              <ShieldCheck size={17} />
            </span>
          </div>
          <div className="kpi-value">
            {overview ? (
              <AnimatedNumber
                value={overview.summary.phoneVerificationRate}
                decimals={Number.isInteger(overview.summary.phoneVerificationRate) ? 0 : 1}
                suffix="%"
              />
            ) : (
              '—'
            )}
          </div>
          <div className="kpi-meta">
            {overview ? (
              <>
                <AnimatedNumber value={overview.summary.phoneVerifiedCount} /> of <AnimatedNumber value={overview.summary.totalUsers} /> verified
              </>
            ) : (
              'Loading...'
            )}
          </div>
        </div>
      </div>

      {/* Above-the-fold Priority 1: Quick Insight Highlight Strip */}
      <div className="ua-insight-banner">
        <div className="row-flex">
          <Clock size={16} />
          <span>
            <strong>Peak Signup Window:</strong>{' '}
            {peakHour ? (
              <>
                Most users joined around <strong>{peakHour.hour} UTC</strong> ({peakHour.signups} signups in {range.toUpperCase()}).
              </>
            ) : (
              'Scroll down to load live arrival-hour patterns and regional rankings.'
            )}
          </span>
        </div>
        {topCity && (
          <Badge tone="accent">
            Top city: {topCity.city} ({topCity.share}%)
          </Badge>
        )}
      </div>

      {/* Above-the-fold Priority 1: Growth & Cumulative Graph */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">User Growth & Cumulative Trend</h2>
            <p className="card-subtitle">New signups (bars) vs active & cumulative users ({range.toUpperCase()})</p>
          </div>
          <Badge tone="neutral">{loading ? 'Refreshing...' : `${range.toUpperCase()} live`}</Badge>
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

      {/* Priority 2 (Deferred): Countries & Cities Geography */}
      <DeferredSection minHeight={380} rootMargin="320px 0px" onVisible={handleGeoVisible}>
        <div className="ua-split-layout">
          <section className="card">
            <div className="card-header">
              <div className="row-flex">
                <Globe2 size={17} />
                <div>
                  <h2 className="card-title">Users by Country</h2>
                  <p className="card-subtitle">
                    {geoLoading ? 'Loading session geo metadata...' : `Unique users from latest session geo metadata (${geography?.totalTrackedUsers ?? 0} tracked)`}
                  </p>
                </div>
              </div>
            </div>
            <div className="card-body stack-md">
              <div className="ua-chart-box-sm">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={countries} layout="vertical" margin={{ left: 16, right: 16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" stroke="var(--text-muted)" fontSize={12} />
                    <YAxis type="category" dataKey="country" stroke="var(--text-muted)" fontSize={12} width={96} />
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
                      <th style={{ textAlign: 'right' }}>Active Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {countries.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: 20 }} className="text-muted">
                          {geoLoading ? 'Loading country stats...' : 'No session geography data yet.'}
                        </td>
                      </tr>
                    ) : (
                      countries.map((c) => (
                        <tr key={c.code}>
                          <td>
                            <div className="row-flex">
                              <span className="ua-country-code">{c.code}</span>
                              <span className="cell-primary">{c.country}</span>
                            </div>
                          </td>
                          <td>
                            <AnimatedNumber value={c.users} />
                          </td>
                          <td>
                            <AnimatedNumber value={c.share} decimals={Number.isInteger(c.share) ? 0 : 1} suffix="%" />
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <span className="ua-growth-pill">
                              <AnimatedNumber value={c.activeRate} decimals={Number.isInteger(c.activeRate) ? 0 : 1} suffix="%" />
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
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
                  <p className="card-subtitle">{geoLoading ? 'Filtering cities...' : 'Where your users come from'}</p>
                </div>
              </div>
              <select
                className="select ua-city-filter"
                value={countryFilter}
                onChange={(e) => {
                  setCountryFilter(e.target.value)
                  setGeoLoading(true)
                }}
                aria-label="Filter cities by country"
              >
                <option value="ALL">All countries</option>
                {countries.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.country}
                  </option>
                ))}
              </select>
            </div>
            <div className="card-body ua-rank-list">
              {cities.length === 0 ? (
                <p className="text-muted" style={{ textAlign: 'center', padding: 24 }}>
                  {geoLoading ? 'Loading city records...' : 'No city records found for this filter.'}
                </p>
              ) : (
                cities.map((city) => (
                  <div key={`${city.code}-${city.city}`} className="ua-rank-item">
                    <div className="ua-rank-top">
                      <div className="row-flex" style={{ minWidth: 0 }}>
                        <span className="ua-country-code">{city.code}</span>
                        <span className="ua-rank-label cell-primary">{city.city}</span>
                        <span className="text-muted" style={{ fontSize: 12 }}>
                          {city.country}
                        </span>
                      </div>
                      <div className="row-flex ua-rank-value">
                        <strong>
                          <AnimatedNumber value={city.users} />
                        </strong>
                        <span className="ua-growth-pill">
                          <AnimatedNumber value={city.share} decimals={Number.isInteger(city.share) ? 0 : 1} suffix="%" />
                        </span>
                      </div>
                    </div>
                    <div className="ua-meter-track">
                      <AnimatedBar percent={city.share} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </DeferredSection>

      {/* Priority 3 (Deferred): Hourly & Weekday Activity */}
      <DeferredSection minHeight={310} rootMargin="320px 0px" onVisible={handleActivityVisible}>
        <div className="grid-2">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">When Users Join (Hourly Pattern)</h2>
                <p className="card-subtitle">
                  {activityLoading ? 'Loading hourly signup pattern...' : 'Signups grouped into 2-hour UTC buckets'}
                </p>
              </div>
              {peakHour && <Badge tone="success">Peak {peakHour.hour}</Badge>}
            </div>
            <div className="card-body ua-chart-box-sm">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlySignups}>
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
                <BarChart data={weekdayActivity}>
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
      </DeferredSection>

      {/* Priority 4 (Deferred): Onboarding Funnel & Signup Method */}
      <DeferredSection minHeight={300} rootMargin="280px 0px">
        <div className="ua-split-layout">
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Onboarding & Verification Funnel</h2>
                <p className="card-subtitle">Real-time conversion from registration to approved deposit</p>
              </div>
            </div>
            <div className="card-body stack-md">
              {(overview?.funnel ?? []).map((stage, idx, arr) => (
                <div key={stage.step} className="ua-funnel-row">
                  <span className="cell-primary" style={{ fontSize: 13 }}>
                    {idx + 1}. {stage.step}
                  </span>
                  <div className="ua-meter-track" style={{ height: 12 }}>
                    <AnimatedBar
                      percent={stage.percent}
                      className={`ua-meter-fill ${idx === 0 || idx === arr.length - 1 ? 'ua-meter-fill--highlight' : ''}`}
                    />
                  </div>
                  <div style={{ textAlign: 'right', fontSize: 13 }}>
                    <strong>
                      <AnimatedNumber value={stage.count} />
                    </strong>{' '}
                    <span className="text-muted">
                      (<AnimatedNumber value={stage.percent} decimals={Number.isInteger(stage.percent) ? 0 : 1} suffix="%" />)
                    </span>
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
                      data={overview?.registrationMethods ?? []}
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
                {(overview?.registrationMethods ?? []).map((item, idx) => (
                  <div key={item.name} className="ua-legend-item">
                    <div className="row-flex">
                      <span
                        className="ua-legend-dot"
                        style={{ background: idx === 0 ? 'var(--brand-primary)' : 'var(--brand-highlight)' }}
                      />
                      <span className="cell-primary">{item.name}</span>
                    </div>
                    <span>
                      <strong>
                        <AnimatedNumber value={item.value} />
                      </strong>{' '}
                      <span className="text-muted">
                        (<AnimatedNumber value={item.share} decimals={Number.isInteger(item.share) ? 0 : 1} suffix="%" />)
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </DeferredSection>

      {/* Priority 4 (Deferred): Devices, OS & Preferences */}
      <DeferredSection minHeight={240} rootMargin="280px 0px" onVisible={handleActivityVisible}>
        <div className="grid-3">
          {[
            {
              title: 'Device Breakdown',
              subtitle: 'Detected from user_sessions',
              items: (activity?.devices ?? []).map((d) => ({ ...d, name: formatDeviceLabel(d.name) })),
              icon: <Smartphone size={16} />,
            },
            { title: 'Operating System', subtitle: 'Client OS distribution', items: activity?.operatingSystems ?? [], icon: <Activity size={16} /> },
            { title: 'Theme Preferences', subtitle: 'User display mode choices', items: overview?.themePreferences ?? [], icon: <Users size={16} /> },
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
                {card.items.length === 0 ? (
                  <p className="text-muted">{activityLoading ? 'Loading...' : 'No data yet.'}</p>
                ) : (
                  card.items.map((item) => (
                    <div key={item.name} className="ua-rank-item">
                      <div className="ua-rank-top">
                        <span className="ua-rank-label text-secondary" title={item.name}>
                          {item.name}
                        </span>
                        <span className="ua-rank-value">
                          <strong>
                            <AnimatedNumber value={item.share} decimals={Number.isInteger(item.share) ? 0 : 1} suffix="%" />
                          </strong>{' '}
                          <span className="text-muted">
                            (<AnimatedNumber value={item.value} />)
                          </span>
                        </span>
                      </div>
                      <div className="ua-meter-track">
                        <AnimatedBar percent={item.share} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      </DeferredSection>

      {/* Priority 5 (Deferred): Cohort Retention Matrix */}
      <DeferredSection minHeight={260} rootMargin="280px 0px" onVisible={handleActivityVisible}>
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
                {(activity?.retentionCohorts ?? []).map((row) => (
                  <tr key={row.cohort}>
                    <td className="cell-primary">{row.cohort}</td>
                    <td>
                      <AnimatedNumber value={row.users} />
                    </td>
                    {[row.d1, row.d3, row.d7, row.d14, row.d30].map((val, i) => (
                      <td key={`${row.cohort}-${i}`} style={{ textAlign: 'center' }}>
                        {val === null ? (
                          <span className="text-muted">—</span>
                        ) : (
                          <span className={getCohortClass(val)}>
                            <AnimatedNumber value={val} decimals={Number.isInteger(val) ? 0 : 1} suffix="%" />
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </DeferredSection>
    </div>
  )
}

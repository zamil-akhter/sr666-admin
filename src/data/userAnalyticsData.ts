export type AnalyticsRange = '7d' | '30d' | '90d'

export interface GrowthPoint {
  label: string
  newUsers: number
  activeUsers: number
  cumulative: number
}

export interface CountryStat {
  country: string
  code: string
  users: number
  share: number
  activeRate: number
  growthPct: number
}

export interface CityStat {
  city: string
  country: string
  code: string
  users: number
  share: number
  growthPct: number
}

export interface HourlySignupStat {
  hour: string
  signups: number
}

export interface WeekdayStat {
  day: string
  signups: number
  active: number
}

export interface SegmentStat {
  name: string
  value: number
  share: number
}

export interface FunnelStep {
  step: string
  count: number
  percent: number
}

export interface RetentionRow {
  cohort: string
  users: number
  d1: number
  d3: number
  d7: number | null
  d14: number | null
  d30: number | null
}

export const GROWTH_SERIES: Record<AnalyticsRange, GrowthPoint[]> = {
  '7d': [
    { label: 'Dec 26', newUsers: 24, activeUsers: 192, cumulative: 1620 },
    { label: 'Dec 27', newUsers: 31, activeUsers: 214, cumulative: 1651 },
    { label: 'Dec 28', newUsers: 44, activeUsers: 248, cumulative: 1695 },
    { label: 'Dec 29', newUsers: 38, activeUsers: 236, cumulative: 1733 },
    { label: 'Dec 30', newUsers: 52, activeUsers: 279, cumulative: 1785 },
    { label: 'Dec 31', newUsers: 61, activeUsers: 304, cumulative: 1846 },
    { label: 'Jan 01', newUsers: 58, activeUsers: 318, cumulative: 1904 },
  ],
  '30d': [
    { label: 'Wk 1', newUsers: 148, activeUsers: 612, cumulative: 1210 },
    { label: 'Wk 2', newUsers: 184, activeUsers: 734, cumulative: 1394 },
    { label: 'Wk 3', newUsers: 212, activeUsers: 841, cumulative: 1606 },
    { label: 'Wk 4', newUsers: 298, activeUsers: 1024, cumulative: 1904 },
  ],
  '90d': [
    { label: 'Oct', newUsers: 420, activeUsers: 980, cumulative: 810 },
    { label: 'Nov', newUsers: 642, activeUsers: 1310, cumulative: 1452 },
    { label: 'Dec', newUsers: 842, activeUsers: 1580, cumulative: 1904 },
  ],
}

export const COUNTRY_STATS: CountryStat[] = [
  { country: 'Pakistan', code: 'PK', users: 986, share: 51.8, activeRate: 68, growthPct: 24.5 },
  { country: 'India', code: 'IN', users: 514, share: 27.0, activeRate: 64, growthPct: 19.2 },
  { country: 'UAE', code: 'AE', users: 168, share: 8.8, activeRate: 71, growthPct: 14.8 },
  { country: 'Saudi Arabia', code: 'SA', users: 109, share: 5.7, activeRate: 59, growthPct: 11.4 },
  { country: 'Bangladesh', code: 'BD', users: 74, share: 3.9, activeRate: 53, growthPct: 9.6 },
  { country: 'Others', code: 'GL', users: 53, share: 2.8, activeRate: 48, growthPct: 4.1 },
]

export const CITY_STATS: CityStat[] = [
  { city: 'Lahore', country: 'Pakistan', code: 'PK', users: 342, share: 18.0, growthPct: 26.2 },
  { city: 'Karachi', country: 'Pakistan', code: 'PK', users: 298, share: 15.7, growthPct: 21.8 },
  { city: 'Gurgaon', country: 'India', code: 'IN', users: 184, share: 9.7, growthPct: 28.4 },
  { city: 'Islamabad', country: 'Pakistan', code: 'PK', users: 162, share: 8.5, growthPct: 17.5 },
  { city: 'Delhi NCR', country: 'India', code: 'IN', users: 148, share: 7.8, growthPct: 15.3 },
  { city: 'Mumbai', country: 'India', code: 'IN', users: 112, share: 5.9, growthPct: 12.1 },
  { city: 'Dubai', country: 'UAE', code: 'AE', users: 108, share: 5.7, growthPct: 16.9 },
  { city: 'Riyadh', country: 'Saudi Arabia', code: 'SA', users: 76, share: 4.0, growthPct: 10.2 },
]

export const HOURLY_SIGNUPS: HourlySignupStat[] = [
  { hour: '00h', signups: 18 },
  { hour: '02h', signups: 9 },
  { hour: '04h', signups: 6 },
  { hour: '06h', signups: 11 },
  { hour: '08h', signups: 19 },
  { hour: '10h', signups: 34 },
  { hour: '12h', signups: 42 },
  { hour: '14h', signups: 39 },
  { hour: '16h', signups: 48 },
  { hour: '18h', signups: 64 },
  { hour: '20h', signups: 82 },
  { hour: '22h', signups: 68 },
]

export const WEEKDAY_ACTIVITY: WeekdayStat[] = [
  { day: 'Mon', signups: 38, active: 224 },
  { day: 'Tue', signups: 41, active: 238 },
  { day: 'Wed', signups: 46, active: 256 },
  { day: 'Thu', signups: 49, active: 268 },
  { day: 'Fri', signups: 61, active: 312 },
  { day: 'Sat', signups: 74, active: 356 },
  { day: 'Sun', signups: 69, active: 341 },
]

export const REGISTRATION_METHODS: SegmentStat[] = [
  { name: 'Mobile Phone', value: 1218, share: 64 },
  { name: 'Account ID', value: 686, share: 36 },
]

export const DEVICE_BREAKDOWN: SegmentStat[] = [
  { name: 'Android Mobile', value: 1142, share: 60 },
  { name: 'Desktop Web', value: 476, share: 25 },
  { name: 'iOS Safari', value: 228, share: 12 },
  { name: 'Tablet / Other', value: 58, share: 3 },
]

export const OS_BREAKDOWN: SegmentStat[] = [
  { name: 'Android', value: 1142, share: 60 },
  { name: 'Windows', value: 381, share: 20 },
  { name: 'iOS', value: 228, share: 12 },
  { name: 'macOS / Linux', value: 153, share: 8 },
]

export const THEME_PREFERENCES: SegmentStat[] = [
  { name: 'Dark Mode', value: 933, share: 49 },
  { name: 'Light Mode', value: 628, share: 33 },
  { name: 'System Auto', value: 248, share: 13 },
  { name: 'Scheduled', value: 95, share: 5 },
]

export const VERIFICATION_FUNNEL: FunnelStep[] = [
  { step: 'Registered Accounts', count: 1904, percent: 100 },
  { step: 'Phone Verified', count: 1412, percent: 74.2 },
  { step: 'Profile Completed', count: 1168, percent: 61.3 },
  { step: 'Withdrawal PIN Set', count: 846, percent: 44.4 },
  { step: 'First Deposit Completed', count: 692, percent: 36.3 },
]

export const RETENTION_COHORTS: RetentionRow[] = [
  { cohort: 'Dec 01 – Dec 07', users: 148, d1: 68, d3: 54, d7: 44, d14: 34, d30: 26 },
  { cohort: 'Dec 08 – Dec 14', users: 184, d1: 71, d3: 57, d7: 46, d14: 36, d30: null },
  { cohort: 'Dec 15 – Dec 21', users: 212, d1: 74, d3: 61, d7: 49, d14: null, d30: null },
  { cohort: 'Dec 22 – Dec 28', users: 298, d1: 77, d3: 63, d7: null, d14: null, d30: null },
]

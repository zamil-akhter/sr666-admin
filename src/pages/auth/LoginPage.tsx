import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, Phone, ShieldCheck, UserRound } from 'lucide-react'
import { toast } from 'react-toastify'
import { ROUTES } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'
import { RegisterAs } from '@/types/enums'
import './LoginPage.css'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [loginAs, setLoginAs] = useState<RegisterAs>(RegisterAs.ACCOUNT)
  const [accountId, setAccountId] = useState('')
  const [countryCode, setCountryCode] = useState('+92')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!password) {
      toast.error('Please enter your password.')
      return
    }
    if (loginAs === RegisterAs.ACCOUNT && accountId.trim().length < 3) {
      toast.error('Account ID must be at least 3 characters.')
      return
    }
    if (loginAs === RegisterAs.PHONE && !/^\d{7,15}$/.test(phoneNumber.trim())) {
      toast.error('Phone number must contain 7 to 15 digits.')
      return
    }

    setSubmitting(true)
    try {
      await login(
        loginAs === RegisterAs.PHONE
          ? { loginAs, countryCode: countryCode.trim(), phoneNumber: phoneNumber.trim(), password }
          : { loginAs, accountId: accountId.trim(), password },
      )
      navigate(ROUTES.DASHBOARD, { replace: true })
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div>
          <span className="login-hero-badge">
            <ShieldCheck size={14} /> SR666 Operations Console
          </span>
          <h1 className="login-hero-title">Manage users, payouts, games & live support from one place.</h1>
          <p className="login-hero-desc">
            Role-protected admin dashboard connected to <code>POST /admin/login</code> and cursor-paginated user APIs, with complete audit-ready workflows across all 25 backend schemas.
          </p>

          <div className="login-stats">
            <div className="login-stat">
              <div className="login-stat-val">25</div>
              <div className="login-stat-label">Platform schemas</div>
            </div>
            <div className="login-stat">
              <div className="login-stat-val">6</div>
              <div className="login-stat-label">Operational phases</div>
            </div>
            <div className="login-stat">
              <div className="login-stat-val">RBAC</div>
              <div className="login-stat-label">Admin JWT guard</div>
            </div>
          </div>
        </div>

        <p style={{ fontSize: 12.5, color: 'var(--hero-text-muted)' }}>Only accounts with role ADMIN can authenticate into this console.</p>
      </section>

      <section className="login-panel">
        <div className="card login-card">
          <div className="row-flex" style={{ marginBottom: 18 }}>
            <div className="brand-mark">SR666</div>
            <div>
              <h2 style={{ fontSize: 20, fontWeight: 700 }}>Admin Sign In</h2>
              <p className="cell-secondary">Authenticate with your administrator account</p>
            </div>
          </div>

          <div className="login-mode-toggle" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className="login-mode-btn"
              data-active={loginAs === RegisterAs.ACCOUNT}
              onClick={() => setLoginAs(RegisterAs.ACCOUNT)}
            >
              Account ID
            </button>
            <button
              type="button"
              className="login-mode-btn"
              data-active={loginAs === RegisterAs.PHONE}
              onClick={() => setLoginAs(RegisterAs.PHONE)}
            >
              Phone Number
            </button>
          </div>

          <form className="stack-md" onSubmit={handleSubmit}>
            {loginAs === RegisterAs.ACCOUNT ? (
              <label className="field">
                <span className="field-label">Account ID</span>
                <div className="input-with-icon">
                  <UserRound size={16} />
                  <input
                    type="text"
                    className="input"
                    placeholder="Enter admin account ID"
                    autoComplete="username"
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                  />
                </div>
              </label>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '96px 1fr', gap: 10 }}>
                <label className="field">
                  <span className="field-label">Code</span>
                  <input
                    type="text"
                    className="input"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    placeholder="+92"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Phone Number</span>
                  <div className="input-with-icon">
                    <Phone size={15} />
                    <input
                      type="tel"
                      className="input"
                      placeholder="3001234567"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </label>
              </div>
            )}

            <label className="field">
              <span className="field-label">Password</span>
              <div className="input-with-icon" style={{ position: 'relative' }}>
                <Lock size={15} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{ paddingRight: 38 }}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            <button type="submit" className="btn btn-primary" style={{ height: 40, marginTop: 4 }} disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in to Admin Console'}
            </button>
          </form>
        </div>
      </section>
    </div>
  )
}

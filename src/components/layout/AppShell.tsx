import { useEffect, useState, type ComponentType } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  CircleHelp,
  ClipboardList,
  Dices,
  FolderKanban,
  Gamepad2,
  Gift,
  Globe,
  Headset,
  Image,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareHeart,
  Moon,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  ReceiptText,
  ShieldQuestion,
  Sun,
  TicketCheck,
  Users,
  Wallet,
} from 'lucide-react'
import { STORAGE_KEYS } from '@/config/env'
import { NAV_GROUPS, ROUTES } from '@/config/navigation'
import { useAdminData } from '@/context/AdminDataContext'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { formatUserLabel } from '@/lib/format'
import { ConfirmModal } from '@/components/ui/Modal'
import './AppShell.css'

const ICON_MAP: Record<string, ComponentType<{ size?: number }>> = {
  LayoutDashboard,
  BarChart3,
  Users,
  ArrowDownToLine,
  ArrowUpFromLine,
  Landmark,
  Wallet,
  ReceiptText,
  Dices,
  MessageSquareHeart,
  FolderKanban,
  Gamepad2,
  Gift,
  TicketCheck,
  Percent,
  Network,
  Image,
  Megaphone,
  CircleHelp,
  Headset,
  Globe,
  ShieldQuestion,
  ClipboardList,
  KeyRound,
}

export function AppShell() {
  const { admin, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { badgeCounts } = useAdminData()
  const location = useLocation()

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEYS.SIDEBAR_COLLAPSED) === 'true')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)

  useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [mobileOpen])

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev
      localStorage.setItem(STORAGE_KEYS.SIDEBAR_COLLAPSED, String(next))
      return next
    })
  }

  const currentNav = NAV_GROUPS.flatMap((g) => g.items).find((i) => location.pathname.startsWith(i.path))
  const displayName = admin ? formatUserLabel(admin) : 'Admin'
  const initials = displayName.slice(0, 2).toUpperCase()

  return (
    <div className="shell">
      <div className="sidebar-backdrop" data-open={mobileOpen} onClick={() => setMobileOpen(false)} />

      <aside className="sidebar" data-collapsed={collapsed} data-mobile-open={mobileOpen}>
        <Link
          to={ROUTES.DASHBOARD}
          className="sidebar-brand"
          title="Go to Dashboard"
          aria-label="Go to Dashboard"
          onClick={() => setMobileOpen(false)}
        >
          <div className="brand-mark">SR666</div>
          <div className="brand-copy">
            <div className="brand-title">SR666 Admin</div>
            <div className="brand-sub">Operations Console</div>
          </div>
        </Link>

        <nav className="sidebar-nav" aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="nav-group-title">{group.title}</div>
              <div className="nav-list">
                {group.items.map((item) => {
                  const Icon = ICON_MAP[item.icon] ?? LayoutDashboard
                  const count = item.badgeKey ? badgeCounts[item.badgeKey] : 0
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon size={17} />
                      <span className="nav-link-label">{item.label}</span>
                      {item.live && <span className="nav-live-dot" title="Connected to live backend API" />}
                      {count > 0 && <span className="nav-badge">{count}</span>}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      <div className="shell-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              title="Open menu"
            >
              <Menu size={19} />
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-icon desktop-collapse-btn"
              onClick={toggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
            <span className="topbar-breadcrumb text-muted">
              <span className="topbar-breadcrumb-root">
                Admin <span style={{ margin: '0 4px' }}>/</span>{' '}
              </span>
              <strong className="topbar-breadcrumb-current">{currentNav?.label ?? 'Console'}</strong>
            </span>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect()
                toggleTheme({
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                })
              }}
              aria-label="Toggle light or dark theme"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="admin-chip">
              <div className="admin-avatar">{initials}</div>
              <div className="admin-chip-text">
                <div className="admin-chip-name">{displayName}</div>
                <div className="admin-chip-role">{admin?.role ?? 'ADMIN'}</div>
              </div>
            </div>

            <button type="button" className="btn btn-ghost btn-icon" onClick={() => setLogoutOpen(true)} aria-label="Sign out" title="Sign out">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="shell-content">
          <Outlet />
        </main>
      </div>

      <ConfirmModal
        open={logoutOpen}
        title="Sign out of SR666 Admin?"
        description="You will need your administrator credentials to sign back in."
        confirmLabel="Sign out"
        tone="danger"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false)
          logout()
        }}
      />
    </div>
  )
}

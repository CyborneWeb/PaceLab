import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { LogOut, Menu, RefreshCw, X } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/dashboard', label: 'Performance' },
  { to: '/zones', label: 'Zones' },
  { to: '/map-art', label: 'Route Art' },
]

export function Layout() {
  const { theme, toggleTheme } = useTheme()
  const {
    isConfigured,
    isConnected,
    athlete,
    isLoadingRuns,
    syncError,
    connectWithStrava,
    refreshRuns,
    disconnectStrava,
  } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const athleteName = athlete ? `${athlete.firstname} ${athlete.lastname}`.trim() : 'Athlete'

  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      <header className="sticky top-0 z-40 border-b border-rule bg-surface">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="h-16 flex items-center justify-between gap-6">
            <div className="flex items-center gap-10">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-baseline gap-3"
              >
                <span className="font-editorial font-medium text-[26px] tracking-[-0.03em] leading-none">
                  PaceLab<span className="text-accent">.</span>
                </span>
                <span className="hidden sm:inline metric-num text-[11px] text-faint">
                  {isConnected ? 'Strava connected' : 'Sample mode'}
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
                {navItems.map(({ to, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `text-sm py-1 border-b transition-colors duration-150 ${
                        isActive
                          ? 'border-accent text-ink font-medium'
                          : 'border-transparent text-muted hover:text-ink'
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} paper`}
                className="h-9 px-3 border border-rule text-xs font-mono text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer"
              >
                {theme === 'dark' ? 'Light' : 'Dark'}
              </button>

              {isConnected ? (
                <div className="hidden sm:flex items-center gap-2">
                  <span className="inline-flex items-center gap-2 px-3 h-9 border border-rule text-xs font-mono">
                    <span className="h-1.5 w-1.5 bg-accent" />
                    <span className="max-w-[140px] truncate">{athleteName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void refreshRuns()}
                    disabled={isLoadingRuns}
                    title="Sync Strava activities"
                    aria-label="Sync Strava activities"
                    className="h-9 w-9 flex items-center justify-center border border-rule text-muted hover:border-ink hover:text-ink transition-colors duration-150 cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingRuns ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void disconnectStrava()}
                    title="Disconnect Strava"
                    aria-label="Disconnect Strava"
                    className="h-9 w-9 flex items-center justify-center border border-rule text-muted hover:border-accent hover:text-accent transition-colors duration-150 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={connectWithStrava}
                  disabled={!isConfigured}
                  className="hidden sm:inline-flex items-center h-9 px-4 bg-accent hover:bg-accent-hover text-surface text-xs font-medium tracking-[0.02em] transition-colors duration-150 cursor-pointer disabled:opacity-40"
                >
                  Connect Strava
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="md:hidden h-9 w-9 flex items-center justify-center border border-rule text-ink cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-rule bg-surface px-5 py-5 space-y-4">
            <div className="divide-y divide-rule border-b border-rule">
              {navItems.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `block py-3 text-sm transition-colors duration-150 ${
                      isActive ? 'text-accent font-medium' : 'text-muted'
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </div>
            {isConnected ? (
              <div className="flex items-center justify-between pt-1 text-xs font-mono">
                <span>{athleteName}</span>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => void refreshRuns()}
                    className="underline underline-offset-4 cursor-pointer"
                  >
                    {isLoadingRuns ? 'Syncing' : 'Sync'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false)
                      void disconnectStrava()
                    }}
                    className="text-accent underline underline-offset-4 cursor-pointer"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  connectWithStrava()
                }}
                disabled={!isConfigured}
                className="w-full py-2.5 bg-accent hover:bg-accent-hover text-surface text-xs font-medium transition-colors duration-150 cursor-pointer disabled:opacity-40"
              >
                Connect Strava
              </button>
            )}
          </div>
        )}
      </header>

      {syncError && (
        <div className="border-b border-accent bg-surface">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-2.5 text-xs font-mono text-accent">
            Sync error: {syncError}
          </div>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-rule mt-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 grid md:grid-cols-12 gap-6 items-baseline text-xs">
          <div className="md:col-span-6 space-y-1.5">
            <div className="flex items-baseline gap-3">
              <span className="font-editorial font-medium text-lg tracking-[-0.02em]">
                PaceLab<span className="text-accent">.</span>
              </span>
              <span className="metric-num text-faint">
                &copy; {new Date().getFullYear()} &middot; Independent Strava API v3 tool
              </span>
            </div>
            <p className="text-muted max-w-md leading-relaxed">
              Not affiliated with or endorsed by Strava, Inc. Requests read-only activity access
              only when you choose to connect.
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="md:col-span-6 flex flex-wrap md:justify-end gap-x-6 gap-y-2 text-muted"
          >
            <Link to="/dashboard" className="hover:text-ink transition-colors duration-150">
              Performance
            </Link>
            <Link to="/zones" className="hover:text-ink transition-colors duration-150">
              Zones
            </Link>
            <Link to="/map-art" className="hover:text-ink transition-colors duration-150">
              Route Art
            </Link>
            <Link to="/privacy" className="hover:text-ink transition-colors duration-150">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-ink transition-colors duration-150">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Flame,
  Link2,
  LogOut,
  Map,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/zones', label: 'Zone Training', icon: Flame },
  { to: '/map-art', label: 'Map Art', icon: Map },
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
  const athleteInitials = athlete
    ? `${athlete.firstname?.[0] ?? ''}${athlete.lastname?.[0] ?? ''}`.toUpperCase() || 'PL'
    : 'PL'

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-surface-950 dark:text-slate-100">
      {/* Top Status Banner */}
      <div className="bg-slate-900 dark:bg-surface-900 border-b border-slate-800/80 text-slate-300 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-2 w-2 rounded-full ${
                isConnected ? 'bg-emerald-500' : 'bg-brand-500 animate-pulse'
              }`}
            />
            {isConnected ? (
              <span>
                <strong className="text-white font-semibold">Connected to Strava:</strong>{' '}
                Showing live telemetry for {athleteName}.
              </span>
            ) : (
              <span>
                <strong className="text-white font-semibold">Interactive Preview Mode:</strong>{' '}
                Viewing sample running datasets. Connect Strava anytime to sync your real runs.
              </span>
            )}
          </div>
          <Link
            to="/privacy"
            className="text-brand-400 hover:text-brand-300 underline underline-offset-2 font-medium"
          >
            Data &amp; Privacy Standards
          </Link>
        </div>
      </div>

      {/* Sync Error Notice */}
      {syncError && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3">
            <span>{syncError}</span>
          </div>
        </div>
      )}

      {/* Main Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-surface-950/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Brand Logo */}
            <Link
              to="/"
              className="flex items-center gap-2.5 group focus:outline-none"
              onClick={() => setMobileMenuOpen(false)}
            >
              <div className="h-9 w-9 rounded-xl bg-slate-950 dark:bg-surface-850 border border-slate-800 flex items-center justify-center shadow-sm group-hover:border-brand-500/60 transition-colors">
                <Activity className="h-5 w-5 text-brand-500" strokeWidth={2.5} />
              </div>
              <div className="flex flex-col leading-none">
                <span className="font-display font-extrabold text-lg tracking-tight text-slate-900 dark:text-white">
                  Pace<span className="text-brand-500">Lab</span>
                </span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 dark:text-slate-400">
                  Run Telemetry
                </span>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1" aria-label="Primary">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-brand-500/12 text-brand-600 dark:text-brand-400'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-850 hover:text-slate-900 dark:hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-850 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {isConnected ? (
                <div className="hidden sm:flex items-center gap-2">
                  <div className="inline-flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-slate-900 dark:text-white">
                    {athlete?.profileMedium ? (
                      <img
                        src={athlete.profileMedium}
                        alt={athleteName}
                        className="h-6 w-6 rounded-md object-cover"
                      />
                    ) : (
                      <span className="h-6 w-6 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-mono font-bold flex items-center justify-center text-[11px]">
                        {athleteInitials}
                      </span>
                    )}
                    <span className="max-w-[120px] truncate">{athleteName}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void refreshRuns()}
                    disabled={isLoadingRuns}
                    title="Sync latest Strava activities"
                    aria-label="Sync latest Strava activities"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-850 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-4 w-4 ${isLoadingRuns ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void disconnectStrava()}
                    title="Disconnect Strava"
                    aria-label="Disconnect Strava"
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-rose-500 hover:border-rose-500/40 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={connectWithStrava}
                  disabled={!isConfigured}
                  className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white shadow-sm shadow-brand-500/20 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Link2 className="h-4 w-4" />
                  Connect with Strava
                </button>
              )}

              {/* Mobile menu toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="md:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-850 transition-colors cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 px-4 py-4 space-y-2">
            {navItems.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-brand-500/12 text-brand-600 dark:text-brand-400'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-surface-850'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              {isConnected ? (
                <>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                    <span>Signed in as {athleteName}</span>
                    <button
                      type="button"
                      onClick={() => void refreshRuns()}
                      className="text-brand-500 font-semibold"
                    >
                      {isLoadingRuns ? 'Syncing...' : 'Sync Runs'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false)
                      void disconnectStrava()
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-rose-500/30 bg-rose-500/10 text-rose-500"
                  >
                    <LogOut className="h-4 w-4" />
                    Disconnect Strava
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    connectWithStrava()
                  }}
                  disabled={!isConfigured}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-brand-500 hover:bg-brand-600 text-white disabled:opacity-50"
                >
                  <Link2 className="h-4 w-4" />
                  Connect with Strava
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-surface-900/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="md:col-span-2 space-y-3">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-slate-950 dark:bg-surface-850 border border-slate-800 flex items-center justify-center">
                  <Activity className="h-4 w-4 text-brand-500" strokeWidth={2.5} />
                </div>
                <span className="font-display font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                  Pace<span className="text-brand-500">Lab</span>
                </span>
              </Link>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
                Athletic telemetry for everyday runners and marathoners. Analyze pace efficiency,
                structure heart rate zone training, and snap custom GPS art shapes onto real city streets.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-500">
                PaceLab is an independent application designed to integrate with Strava via the
                official Strava API. Not affiliated with or endorsed by Strava, Inc.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-3">
                Modules
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/dashboard"
                    className="text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-colors"
                  >
                    Analytics Dashboard
                  </Link>
                </li>
                <li>
                  <Link
                    to="/zones"
                    className="text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-colors"
                  >
                    HR &amp; Pace Zones
                  </Link>
                </li>
                <li>
                  <Link
                    to="/map-art"
                    className="text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-colors"
                  >
                    GPS Map Art Studio
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-3">
                Legal &amp; API Compliance
              </h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <Link
                    to="/privacy"
                    className="text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-colors"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-colors"
                  >
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>&copy; {new Date().getFullYear()} PaceLab. All rights reserved.</span>
            <span className="font-mono">Compatible with Strava API v3</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

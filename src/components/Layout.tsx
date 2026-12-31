import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Flame,
  Lock,
  Map,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
  { to: '/zones', label: 'Zone Training', icon: Flame },
  { to: '/map-art', label: 'Map Art', icon: Map },
]

export function Layout() {
  const { theme, toggleTheme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showConnectNotice, setShowConnectNotice] = useState(false)

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-surface-950 dark:text-slate-100">
      {/* Top Preview Mode Banner */}
      <div className="bg-slate-900 dark:bg-surface-900 border-b border-slate-800/80 text-slate-300 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-brand-500 animate-pulse" />
            <span>
              <strong className="text-white font-semibold">Interactive Preview Mode:</strong>{' '}
              Exploring sample running datasets while Strava OAuth integration is being configured.
            </span>
          </div>
          <Link
            to="/privacy"
            className="text-brand-400 hover:text-brand-300 underline underline-offset-2 font-medium"
          >
            Data &amp; Privacy Standards
          </Link>
        </div>
      </div>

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
                  Stride<span className="text-brand-500">Lab</span>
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

              <div className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={() => setShowConnectNotice((prev) => !prev)}
                  aria-expanded={showConnectNotice}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold border border-brand-500/35 bg-brand-500/10 text-brand-600 dark:text-brand-400 hover:bg-brand-500/15 transition-colors cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  Connect with Strava
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-brand-500/20 text-brand-700 dark:text-brand-300">
                    Soon
                  </span>
                </button>

                {showConnectNotice && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900 p-4 shadow-xl z-50">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Strava OAuth Pending
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowConnectNotice(false)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                        aria-label="Close notice"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Direct Strava sync will activate once API credentials are registered. Until
                      then, explore all interactive previews powered by sample athlete telemetry.
                    </p>
                  </div>
                )}
              </div>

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
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                disabled
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-brand-500/30 bg-brand-500/10 text-brand-600 dark:text-brand-400 opacity-80 cursor-not-allowed"
              >
                <Lock className="h-3.5 w-3.5" />
                Connect with Strava (Coming Soon)
              </button>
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
                  Stride<span className="text-brand-500">Lab</span>
                </span>
              </Link>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md leading-relaxed">
                Athletic telemetry for everyday runners and marathoners. Analyze pace efficiency,
                structure heart rate zone training, and transform GPS routes into minimalist art.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-500">
                StrideLab is an independent application designed to integrate with Strava via the
                official Strava API. Not affiliated with or endorsed by Strava, Inc.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold mb-3">
                Preview Modules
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
            <span>&copy; {new Date().getFullYear()} StrideLab. All rights reserved.</span>
            <span className="font-mono">Compatible with Strava API v3</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

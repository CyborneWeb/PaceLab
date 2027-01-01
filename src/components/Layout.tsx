import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import {
  Activity,
  BarChart3,
  HeartPulse,
  Link2,
  LogOut,
  Map,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  Timer,
  Trophy,
  X,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'
import { EASE_OUT_EXPO, SPRING_SNAPPY } from './MotionPrimitives'

const navItems = [
  { to: '/dashboard', label: 'Performance', icon: BarChart3 },
  { to: '/best-efforts', label: 'Best Efforts', icon: Timer },
  { to: '/zones', label: 'Zones', icon: HeartPulse },
  { to: '/map-art', label: 'Route Art', icon: Map },
  { to: '/recap', label: 'Recap', icon: Trophy },
]

export function Layout() {
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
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
      <header className="sticky top-0 z-40 border-b border-rule bg-surface/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between gap-4">
            {/* Brand + Spring-Gliding Nav */}
            <div className="flex items-center gap-6">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 group"
              >
                <span className="h-8 w-8 rounded-[9px] bg-ink text-surface flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                  <Activity className="h-4 w-4 text-accent" strokeWidth={2.4} />
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="font-semibold text-[18px] tracking-[-0.03em] leading-none">
                    PaceLab
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1.5 metric-num text-[10px] px-2 py-0.5 rounded-full bg-subtle text-muted">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isConnected ? 'bg-emerald-500' : 'bg-accent'
                      }`}
                    />
                    {isConnected ? 'Live' : 'Sample'}
                  </span>
                </div>
              </Link>

              <nav
                className="hidden md:flex items-center gap-1 p-1 rounded-[10px] bg-subtle/75 border border-rule"
                aria-label="Primary"
              >
                {navItems.map(({ to, label, icon: Icon }) => {
                  const isActive =
                    location.pathname === to ||
                    (to === '/dashboard' && location.pathname.startsWith('/activity/'))
                  return (
                    <NavLink
                      key={to}
                      to={to}
                      className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-xs font-medium transition-colors ${
                        isActive ? 'text-ink' : 'text-muted hover:text-ink'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="pacelab-nav-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-[7px] bg-elevated border border-rule shadow-xs"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <Icon
                          className={`h-3.5 w-3.5 ${isActive ? 'text-accent' : 'opacity-70'}`}
                          strokeWidth={1.9}
                        />
                        {label}
                      </span>
                    </NavLink>
                  )
                })}
              </nav>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="h-9 w-9 rounded-[9px] border border-rule bg-elevated flex items-center justify-center text-muted hover:text-ink hover:border-rule-strong transition-colors cursor-pointer"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={theme}
                    initial={{ rotate: -25, opacity: 0, scale: 0.8 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 25, opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.16 }}
                  >
                    {theme === 'dark' ? (
                      <Sun className="h-4 w-4" strokeWidth={1.8} />
                    ) : (
                      <Moon className="h-4 w-4" strokeWidth={1.8} />
                    )}
                  </motion.span>
                </AnimatePresence>
              </motion.button>

              {isConnected ? (
                <div className="hidden sm:flex items-center gap-1.5">
                  <div className="inline-flex items-center gap-2 pl-2 pr-3 h-9 rounded-[9px] border border-rule bg-elevated text-xs font-medium">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="max-w-[130px] truncate">{athleteName}</span>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => void refreshRuns()}
                    disabled={isLoadingRuns}
                    title="Sync Strava activities"
                    aria-label="Sync Strava activities"
                    className="h-9 w-9 rounded-[9px] border border-rule bg-elevated flex items-center justify-center text-muted hover:text-ink hover:border-rule-strong transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingRuns ? 'animate-spin' : ''}`} />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => void disconnectStrava()}
                    title="Disconnect Strava"
                    aria-label="Disconnect Strava"
                    className="h-9 w-9 rounded-[9px] border border-rule bg-elevated flex items-center justify-center text-muted hover:text-accent hover:border-accent/40 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </motion.button>
                </div>
              ) : (
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={connectWithStrava}
                  disabled={!isConfigured}
                  className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-[9px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
                >
                  <Link2 className="h-3.5 w-3.5" strokeWidth={2} />
                  Connect Strava
                </motion.button>
              )}

              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="md:hidden h-9 w-9 rounded-[9px] border border-rule bg-elevated flex items-center justify-center text-ink cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </motion.button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="md:hidden overflow-hidden border-t border-rule bg-elevated"
            >
              <div className="px-4 py-4 space-y-2">
                {navItems.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-3 py-2.5 rounded-[9px] text-sm font-medium transition-colors ${
                        isActive ? 'bg-subtle text-ink' : 'text-muted hover:text-ink'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 text-accent" strokeWidth={1.8} />
                    {label}
                  </NavLink>
                ))}
                <div className="pt-2 border-t border-rule">
                  {isConnected ? (
                    <div className="flex items-center justify-between px-1 py-1 text-xs">
                      <span className="font-medium">{athleteName}</span>
                      <div className="flex gap-3 font-mono">
                        <button
                          type="button"
                          onClick={() => void refreshRuns()}
                          className="text-ink underline cursor-pointer"
                        >
                          {isLoadingRuns ? 'Syncing' : 'Sync'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false)
                            void disconnectStrava()
                          }}
                          className="text-accent underline cursor-pointer"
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
                      className="w-full py-2.5 rounded-[9px] bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Connect Strava
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {syncError && (
        <div className="border-b border-accent/30 bg-accent/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 text-xs font-mono text-accent">
            Sync error: {syncError}
          </div>
        </div>
      )}

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-rule mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="font-semibold text-sm tracking-[-0.02em]">PaceLab</span>
              <span className="metric-num text-faint">
                &copy; {new Date().getFullYear()} &middot; Independent Strava API v3 App
              </span>
            </div>
            <p className="text-muted">
              Not affiliated with or endorsed by Strava, Inc. Read-only activity authorization.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap gap-5 text-muted font-medium">
            <Link to="/dashboard" className="hover:text-ink transition-colors">
              Performance
            </Link>
            <Link to="/best-efforts" className="hover:text-ink transition-colors">
              Best Efforts
            </Link>
            <Link to="/zones" className="hover:text-ink transition-colors">
              Zones
            </Link>
            <Link to="/map-art" className="hover:text-ink transition-colors">
              Route Art
            </Link>
            <Link to="/recap" className="hover:text-ink transition-colors">
              Recap
            </Link>
            <Link to="/privacy" className="hover:text-ink transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-ink transition-colors">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

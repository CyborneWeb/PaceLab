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
import { useLanguage } from '../context/LanguageContext'
import { useAuth } from '../context/AuthContext'
import { EASE_OUT_EXPO, SPRING_SNAPPY } from './MotionPrimitives'

export function Layout() {
  const { theme, toggleTheme } = useTheme()
  const { lang, setLang, bi } = useLanguage()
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

  const navItems = [
    { to: '/dashboard', label: bi('Performance', 'Analitika'), icon: BarChart3 },
    { to: '/best-efforts', label: bi('Best Efforts', 'Rekordi'), icon: Timer },
    { to: '/zones', label: bi('Zones', 'Cone'), icon: HeartPulse },
    { to: '/map-art', label: bi('Route Art', 'Risanje poti'), icon: Map },
    { to: '/recap', label: bi('Recap', 'Pregled'), icon: Trophy },
  ]

  const athleteName = athlete ? `${athlete.firstname} ${athlete.lastname}`.trim() : bi('Athlete', 'Športnik')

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
                    {isConnected ? bi('Live', 'V živo') : bi('Sample', 'Vzorec')}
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
              {/* EN / SL Language Switcher */}
              <div
                role="group"
                aria-label={bi('Language selector', 'Izbira jezika')}
                className="inline-flex items-center p-0.5 h-9 rounded-[9px] border border-rule bg-elevated metric-num text-[11px] font-semibold"
              >
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`px-2 h-full rounded-[7px] transition-colors cursor-pointer ${
                    lang === 'en' ? 'bg-ink text-surface' : 'text-muted hover:text-ink'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('sl')}
                  aria-pressed={lang === 'sl'}
                  className={`px-2 h-full rounded-[7px] transition-colors cursor-pointer ${
                    lang === 'sl' ? 'bg-ink text-surface' : 'text-muted hover:text-ink'
                  }`}
                >
                  SL
                </button>
              </div>

              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === 'dark'
                    ? bi('Switch to light mode', 'Preklopi na svetli način')
                    : bi('Switch to dark mode', 'Preklopi na temni način')
                }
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
                    title={bi('Sync Strava activities', 'Sinhroniziraj aktivnosti Strava')}
                    aria-label={bi('Sync Strava activities', 'Sinhroniziraj aktivnosti Strava')}
                    className="h-9 w-9 rounded-[9px] border border-rule bg-elevated flex items-center justify-center text-muted hover:text-ink hover:border-rule-strong transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingRuns ? 'animate-spin' : ''}`} />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => void disconnectStrava()}
                    title={bi('Disconnect Strava', 'Odklopi Stravo')}
                    aria-label={bi('Disconnect Strava', 'Odklopi Stravo')}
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
                  {bi('Connect Strava', 'Poveži Stravo')}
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
                          {isLoadingRuns ? bi('Syncing', 'Sinhroniziram') : bi('Sync', 'Osveži')}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false)
                            void disconnectStrava()
                          }}
                          className="text-accent underline cursor-pointer"
                        >
                          {bi('Disconnect', 'Odklopi')}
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
                      {bi('Connect Strava', 'Poveži Stravo')}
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
            {bi('Sync error', 'Napaka sinhronizacije')}: {syncError}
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
                &copy; {new Date().getFullYear()} &middot;{' '}
                {bi('Independent Strava API v3 App', 'Neodvisna aplikacija za Strava API v3')}
              </span>
            </div>
            <p className="text-muted">
              {bi(
                'Not affiliated with or endorsed by Strava, Inc. Read-only activity authorization.',
                'Ni povezana s Strava, Inc. niti z njene strani potrjena. Izključno bralni dostop do aktivnosti.',
              )}
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap gap-5 text-muted font-medium">
            <Link to="/dashboard" className="hover:text-ink transition-colors">
              {bi('Performance', 'Analitika')}
            </Link>
            <Link to="/best-efforts" className="hover:text-ink transition-colors">
              {bi('Best Efforts', 'Rekordi')}
            </Link>
            <Link to="/zones" className="hover:text-ink transition-colors">
              {bi('Zones', 'Cone')}
            </Link>
            <Link to="/map-art" className="hover:text-ink transition-colors">
              {bi('Route Art', 'Risanje poti')}
            </Link>
            <Link to="/recap" className="hover:text-ink transition-colors">
              {bi('Recap', 'Pregled')}
            </Link>
            <Link to="/privacy" className="hover:text-ink transition-colors">
              {bi('Privacy', 'Zasebnost')}
            </Link>
            <Link to="/terms" className="hover:text-ink transition-colors">
              {bi('Terms', 'Pogoji')}
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

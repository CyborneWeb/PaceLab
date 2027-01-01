import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { LogOut, Menu, Moon, RefreshCw, Sun, X } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { to: '/dashboard', index: '01', label: 'Performance' },
  { to: '/zones', index: '02', label: 'Zones' },
  { to: '/map-art', index: '03', label: 'Route Art' },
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
    <div className="min-h-screen flex flex-col bg-paper-100 text-[#141413] dark:bg-carbon-950 dark:text-[#F1EFEA]">
      {/* Architectural Top Bar */}
      <header className="sticky top-0 z-40 border-b border-paper-300 dark:border-carbon-800 bg-paper-100/95 dark:bg-carbon-950/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-14 flex items-center justify-between gap-4">
            {/* Wordmark */}
            <div className="flex items-center gap-6">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-baseline gap-2 group"
              >
                <span className="font-condensed font-extrabold text-2xl tracking-[0.04em] uppercase leading-none">
                  PACE<span className="text-track-500">LAB</span>
                </span>
                <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-[0.14em] text-[#6B6860] dark:text-[#8E8B82]">
                  {isConnected ? 'LIVE / STRAVA' : 'PREVIEW'}
                </span>
              </Link>

              {/* Desktop Numbered Navigation */}
              <nav
                className="hidden md:flex items-center border-l border-paper-300 dark:border-carbon-800 pl-6 gap-6"
                aria-label="Primary"
              >
                {navItems.map(({ to, index, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `inline-flex items-baseline gap-1.5 text-xs font-mono uppercase tracking-[0.1em] py-1 border-b-2 transition-colors ${
                        isActive
                          ? 'border-track-500 text-[#141413] dark:text-white font-semibold'
                          : 'border-transparent text-[#5C5A54] dark:text-[#9C9990] hover:text-[#141413] dark:hover:text-white'
                      }`
                    }
                  >
                    <span className="text-[10px] opacity-55">{index}</span>
                    {label}
                  </NavLink>
                ))}
              </nav>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="h-8 w-8 flex items-center justify-center border border-paper-300 dark:border-carbon-800 text-[#5C5A54] dark:text-[#9C9990] hover:border-[#141413] dark:hover:border-[#F1EFEA] hover:text-[#141413] dark:hover:text-white transition-colors cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>

              {isConnected ? (
                <div className="hidden sm:flex items-center gap-2">
                  <span className="inline-flex items-center gap-2 px-2.5 h-8 border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 text-xs font-mono">
                    <span className="h-1.5 w-1.5 bg-[#1C7C54]" />
                    <span className="max-w-[130px] truncate">{athleteName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void refreshRuns()}
                    disabled={isLoadingRuns}
                    title="Sync Strava activities"
                    aria-label="Sync Strava activities"
                    className="h-8 w-8 flex items-center justify-center border border-paper-300 dark:border-carbon-800 hover:border-[#141413] dark:hover:border-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingRuns ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void disconnectStrava()}
                    title="Disconnect Strava"
                    aria-label="Disconnect Strava"
                    className="h-8 w-8 flex items-center justify-center border border-paper-300 dark:border-carbon-800 hover:border-track-500 hover:text-track-500 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={connectWithStrava}
                  disabled={!isConfigured}
                  className="hidden sm:inline-flex items-center h-8 px-3.5 bg-track-500 hover:bg-track-600 text-white text-xs font-mono uppercase tracking-[0.08em] font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  Connect Strava
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label="Toggle navigation menu"
                className="md:hidden h-8 w-8 flex items-center justify-center border border-paper-300 dark:border-carbon-800 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 px-4 py-4 space-y-3">
            <div className="space-y-1">
              {navItems.map(({ to, index, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-baseline gap-3 py-2 text-xs font-mono uppercase tracking-[0.1em] border-b border-paper-200 dark:border-carbon-800 ${
                      isActive ? 'text-track-500 font-semibold' : 'text-[#5C5A54] dark:text-[#9C9990]'
                    }`
                  }
                >
                  <span className="opacity-50">{index}</span>
                  {label}
                </NavLink>
              ))}
            </div>
            {isConnected ? (
              <div className="flex items-center justify-between pt-1 text-xs font-mono">
                <span>{athleteName}</span>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => void refreshRuns()}
                    className="underline cursor-pointer"
                  >
                    {isLoadingRuns ? 'Syncing' : 'Sync'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false)
                      void disconnectStrava()
                    }}
                    className="text-track-500 underline cursor-pointer"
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
                className="w-full py-2.5 bg-track-500 text-white text-xs font-mono uppercase tracking-[0.1em]"
              >
                Connect Strava
              </button>
            )}
          </div>
        )}
      </header>

      {/* Inline Sync Error Strip */}
      {syncError && (
        <div className="border-b border-track-500/40 bg-track-500/10 text-xs font-mono">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 text-track-600 dark:text-track-400">
            SYNC NOTICE // {syncError}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Minimal Editorial Footer */}
      <footer className="border-t border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900/50 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <div className="flex items-baseline gap-3">
              <span className="font-condensed font-extrabold text-lg tracking-[0.05em] uppercase">
                PACE<span className="text-track-500">LAB</span>
              </span>
              <span className="font-mono text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
                &copy; {new Date().getFullYear()} &middot; Independent Strava API v3 Companion
              </span>
            </div>
            <p className="text-[11px] text-[#6B6860] dark:text-[#8E8B82]">
              Not affiliated with or endorsed by Strava, Inc. Read-only activity authorization.
            </p>
          </div>

          <div className="flex items-center gap-5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#5C5A54] dark:text-[#9C9990]">
            <Link to="/dashboard" className="hover:text-[#141413] dark:hover:text-white">
              Performance
            </Link>
            <Link to="/zones" className="hover:text-[#141413] dark:hover:text-white">
              Zones
            </Link>
            <Link to="/map-art" className="hover:text-[#141413] dark:hover:text-white">
              Route Art
            </Link>
            <Link to="/privacy" className="hover:text-[#141413] dark:hover:text-white">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-[#141413] dark:hover:text-white">
              Terms
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

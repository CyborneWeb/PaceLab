import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ThemeProvider } from './context/ThemeContext'
import { LanguageProvider } from './context/LanguageContext'
import { AuthProvider } from './context/AuthContext'
import { Layout } from './components/Layout'
import { LandingPage } from './pages/LandingPage'
import { DashboardPage } from './pages/DashboardPage'
import { ActivityDetailPage } from './pages/ActivityDetailPage'
import { ZonesPage } from './pages/ZonesPage'
import { MapArtPage } from './pages/MapArtPage'
import { RecapPage } from './pages/RecapPage'
import { BestEffortsPage } from './pages/BestEffortsPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { TermsPage } from './pages/TermsPage'
import { StravaCallbackPage } from './pages/StravaCallbackPage'

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/activity/:activityId" element={<ActivityDetailPage />} />
                <Route path="/zones" element={<ZonesPage />} />
                <Route path="/map-art" element={<MapArtPage />} />
                <Route path="/best-efforts" element={<BestEffortsPage />} />
                <Route path="/recap" element={<RecapPage />} />
                <Route path="/auth/strava/callback" element={<StravaCallbackPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}

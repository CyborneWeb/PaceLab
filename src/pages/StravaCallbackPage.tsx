import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function StravaCallbackPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { completeOAuthCallback, connectWithStrava } = useAuth()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    const errorParam = searchParams.get('error')
    const code = searchParams.get('code')
    const state = searchParams.get('state')

    if (errorParam) {
      setStatus('error')
      setErrorMessage(
        errorParam === 'access_denied'
          ? 'Strava authorization was canceled. No account data was accessed.'
          : `Strava returned an authorization error: ${errorParam}`,
      )
      return
    }

    if (!code) {
      setStatus('error')
      setErrorMessage('Missing authorization code in callback URL.')
      return
    }

    completeOAuthCallback(code, state)
      .then(() => {
        setStatus('success')
        setTimeout(() => navigate('/dashboard', { replace: true }), 800)
      })
      .catch((err) => {
        setStatus('error')
        setErrorMessage(
          err instanceof Error ? err.message : 'Unable to complete Strava authentication.',
        )
      })
  }, [searchParams, completeOAuthCallback, navigate])

  return (
    <div className="max-w-lg mx-auto px-4 py-20">
      <div className="border border-paper-300 dark:border-carbon-800 bg-paper-50 dark:bg-carbon-900 p-8 space-y-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-track-500">
          OAuth 2.0 // Strava Handshake
        </p>

        {status === 'loading' && (
          <>
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 text-track-500 animate-spin" />
              <h1 className="font-condensed font-bold uppercase text-2xl">
                Connecting Strava Account
              </h1>
            </div>
            <p className="text-sm text-[#5C5A54] dark:text-[#9C9990]">
              Exchanging authorization token server-side and loading up to 1 year of activities.
            </p>
          </>
        )}

        {status === 'success' && (
          <>
            <h1 className="font-condensed font-bold uppercase text-2xl text-[#1C7C54]">
              Connected to Strava
            </h1>
            <p className="text-sm text-[#5C5A54] dark:text-[#9C9990]">
              Redirecting to your PaceLab performance ledger...
            </p>
          </>
        )}

        {status === 'error' && (
          <>
            <h1 className="font-condensed font-bold uppercase text-2xl">
              Authorization Incomplete
            </h1>
            <p className="text-sm text-[#5C5A54] dark:text-[#9C9990] leading-relaxed">
              {errorMessage}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={connectWithStrava}
                className="px-4 py-2 bg-track-500 hover:bg-track-600 text-white font-mono text-xs uppercase tracking-[0.1em] cursor-pointer"
              >
                Retry Login
              </button>
              <Link
                to="/dashboard"
                className="px-4 py-2 border border-paper-300 dark:border-carbon-700 font-mono text-xs uppercase tracking-[0.1em] hover:border-[#141413] dark:hover:border-white"
              >
                Back to Dashboard
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

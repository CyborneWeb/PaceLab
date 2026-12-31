import { ShieldCheck, Trash2, KeyRound, EyeOff } from 'lucide-react'

export function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-brand-500 font-semibold">
          <ShieldCheck className="h-4 w-4" />
          Privacy &amp; Data Protection
        </span>
        <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 31, 2026 &middot; Preview Release
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900">
          <EyeOff className="h-5 w-5 text-brand-500 mb-2" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Zero Data Resale</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Your running telemetry, GPS traces, and heart rate data are never sold or shared with
            advertisers or third-party data brokers.
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900">
          <KeyRound className="h-5 w-5 text-brand-500 mb-2" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Least-Privilege OAuth</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            StrideLab requests read-only Strava activity permissions strictly required to render
            analytics, zone distributions, and personal map art.
          </p>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-900">
          <Trash2 className="h-5 w-5 text-brand-500 mb-2" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Instant Revocation</h2>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Disconnecting your Strava account immediately revokes access and purges cached activity
            data from StrideLab servers.
          </p>
        </div>
      </div>

      <article className="space-y-8 text-sm leading-7 text-slate-700 dark:text-slate-300">
        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            1. Overview &amp; Current Preview Status
          </h2>
          <p>
            StrideLab is currently operating in an interactive preview mode powered exclusively by
            synthetic mock running data. No personal accounts, OAuth tokens, or live athlete
            activities are collected in this preview release. Once Strava API integration is enabled,
            this policy governs how athlete data is accessed, processed, and protected.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            2. Information Accessed via the Strava API
          </h2>
          <p>
            When you explicitly authorize StrideLab through Strava OAuth 2.0, we request only the
            minimum scopes necessary (`read`, `activity:read`, or optionally `activity:read_all` if
            you choose to analyze private runs):
          </p>
          <ul className="list-disc pl-5 mt-2 space-y-1.5">
            <li>Basic athlete profile identifiers (display name, avatar, measurement preference).</li>
            <li>Activity summaries (distance, moving time, pace, elevation gain, sport type).</li>
            <li>Heart rate, cadence, split, and GPS polyline/coordinate streams for runs you select.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            3. How We Use Your Running Data
          </h2>
          <p>
            Your Strava data is used solely to deliver features directly to you inside StrideLab:
            computing pace and aerobic efficiency trends, calculating heart rate and pace training
            zones, and rendering downloadable GPS map art posters. Your data is never displayed to
            other users, never used to train third-party AI/ML models, and never aggregated into
            public datasets.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            4. Storage, Security &amp; Retention
          </h2>
          <p>
            OAuth client secrets and refresh tokens are handled exclusively in secured backend
            services and are never exposed to browser clients. Cached activity summaries are stored
            only for performance while your account remains connected and are refreshed or purged in
            full compliance with the Strava API Agreement and webhook deauthorization events.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
            5. Your Controls &amp; Data Deletion
          </h2>
          <p>
            You may revoke StrideLab&apos;s access at any time from your Strava account settings
            (&ldquo;My Apps&rdquo;) or within StrideLab&apos;s account controls. Upon revocation or
            deletion request, all stored tokens and cached activity data associated with your
            athlete ID are permanently deleted within 48 hours.
          </p>
        </section>
      </article>
    </div>
  )
}

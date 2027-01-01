export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <header className="pb-8 border-b border-paper-300 dark:border-carbon-800">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-track-500">
          Policy // Data Protection
        </p>
        <h1 className="mt-2 font-condensed font-extrabold uppercase text-4xl sm:text-5xl tracking-[0.01em]">
          Privacy Policy
        </h1>
        <p className="mt-2 font-mono text-xs text-[#6B6860] dark:text-[#8E8B82]">
          Last updated: January 1, 2027
        </p>
      </header>

      <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-paper-300 dark:divide-carbon-800 border-b border-paper-300 dark:border-carbon-800 my-8">
        <div className="py-4 sm:pr-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-track-500">01</p>
          <h2 className="mt-1 text-sm font-semibold">Zero Data Resale</h2>
          <p className="mt-1 text-xs text-[#5C5A54] dark:text-[#9C9990] leading-relaxed">
            Activity telemetry, heart rate logs, and GPS traces are never sold or shared with
            advertisers or third-party brokers.
          </p>
        </div>
        <div className="py-4 sm:px-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-track-500">02</p>
          <h2 className="mt-1 text-sm font-semibold">Read-Only OAuth</h2>
          <p className="mt-1 text-xs text-[#5C5A54] dark:text-[#9C9990] leading-relaxed">
            PaceLab requests read-only Strava activity permissions strictly required for analytics
            and zone calculations.
          </p>
        </div>
        <div className="py-4 sm:pl-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-track-500">03</p>
          <h2 className="mt-1 text-sm font-semibold">Instant Revocation</h2>
          <p className="mt-1 text-xs text-[#5C5A54] dark:text-[#9C9990] leading-relaxed">
            Disconnecting immediately calls Strava deauthorization and wipes your local session
            tokens.
          </p>
        </div>
      </div>

      <article className="space-y-8 text-sm leading-7 text-[#3E3D38] dark:text-[#B8B5AD]">
        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            1. Overview
          </h2>
          <p>
            PaceLab works in interactive preview mode using sample data until you choose to connect
            your Strava account. When connected, this policy governs how your athlete data is
            accessed, processed, and protected.
          </p>
        </section>

        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            2. Information Accessed via the Strava API
          </h2>
          <p>
            When you authorize PaceLab through Strava OAuth 2.0, we request minimal read scopes (
            <code className="font-mono text-xs">read</code>,{' '}
            <code className="font-mono text-xs">activity:read_all</code>):
          </p>
          <ul className="list-disc pl-5 mt-2 space-y-1.5">
            <li>Basic athlete profile identifiers (display name, avatar, measurement preference).</li>
            <li>Activity summaries across your logged sports (distance, time, pace, heart rate, elevation).</li>
            <li>Summary GPS polylines used for visual route previews.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            3. How We Use Your Data
          </h2>
          <p>
            Your Strava data is used exclusively to render your personal dashboards inside PaceLab:
            isolating running performance trends, summing multi-sport heart rate zone load, and
            supporting GPX route planning. Your data is never displayed to other users, never used
            to train AI/ML models, and never aggregated into external datasets.
          </p>
        </section>

        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            4. Storage, Security &amp; Deletion
          </h2>
          <p>
            OAuth client secrets are stored strictly on server-side token exchange handlers and are
            never exposed to browser clients. You may disconnect PaceLab at any time inside the
            navigation bar or from Strava&apos;s &ldquo;My Apps&rdquo; settings to immediately
            revoke access and clear stored session data.
          </p>
        </section>
      </article>
    </div>
  )
}

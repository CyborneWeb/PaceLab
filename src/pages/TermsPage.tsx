export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16">
      <header className="pb-8 border-b border-rule mb-10">
        <h1 className="font-editorial font-normal text-4xl sm:text-5xl tracking-[-0.03em] leading-[1.02]">
          Terms of Service
        </h1>
        <p className="mt-3 metric-num text-xs text-faint">Last updated: January 1, 2027</p>
      </header>

      <article className="space-y-9 text-[15px] leading-[1.75] text-muted">
        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            1. Acceptance of terms
          </h2>
          <p>
            By accessing or using PaceLab, you agree to these Terms of Service. PaceLab is provided
            as a personal running analytics, multi-sport zone training, and GPS route art tool.
          </p>
        </section>

        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            2. Strava integration &amp; third-party services
          </h2>
          <p>
            PaceLab is an independent application and is not affiliated with, sponsored by, or
            endorsed by Strava, Inc. Data imported from Strava remains subject to Strava&apos;s
            Terms of Service and Privacy Policy. Street routing and map tiles in the Route Art
            Studio are provided via OpenStreetMap contributors.
          </p>
        </section>

        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            3. Athletic &amp; route safety disclaimer
          </h2>
          <p>
            Heart rate zones, pace targets, and aerobic metrics are for informational purposes only
            and are not medical advice. Always verify GPX routes generated in Route Art Studio for
            local road safety, lighting, traffic rules, and trail conditions before running them.
          </p>
        </section>

        <section>
          <h2 className="font-editorial text-2xl tracking-[-0.02em] text-ink mb-2.5">
            4. Ownership &amp; availability
          </h2>
          <p>
            You retain full ownership of your activity data and exported GPX files. PaceLab is
            provided &ldquo;as is&rdquo; without warranties of uninterrupted availability.
          </p>
        </section>
      </article>
    </div>
  )
}

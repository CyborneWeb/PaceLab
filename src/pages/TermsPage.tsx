export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <header className="pb-8 border-b border-paper-300 dark:border-carbon-800 mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-track-500">
          Legal // Terms &amp; Conditions
        </p>
        <h1 className="mt-2 font-condensed font-extrabold uppercase text-4xl sm:text-5xl tracking-[0.01em]">
          Terms of Service
        </h1>
        <p className="mt-2 font-mono text-xs text-[#6B6860] dark:text-[#8E8B82]">
          Last updated: January 1, 2027
        </p>
      </header>

      <article className="space-y-8 text-sm leading-7 text-[#3E3D38] dark:text-[#B8B5AD]">
        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            1. Acceptance of Terms
          </h2>
          <p>
            By accessing or using PaceLab, you agree to these Terms of Service. PaceLab is provided
            as a personal running analytics, multi-sport zone training, and GPS route art tool.
          </p>
        </section>

        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            2. Strava Integration &amp; Third-Party Services
          </h2>
          <p>
            PaceLab is an independent application and is not affiliated with, sponsored by, or
            endorsed by Strava, Inc. Data imported from Strava remains subject to Strava&apos;s
            Terms of Service and Privacy Policy. Street routing and map tiles in the Route Art
            Studio are provided via OpenStreetMap contributors.
          </p>
        </section>

        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            3. Athletic &amp; Route Safety Disclaimer
          </h2>
          <p>
            Heart rate zones, pace targets, and aerobic metrics are for informational purposes only
            and are not medical advice. Always verify GPX routes generated in Route Art Studio for
            local road safety, lighting, traffic rules, and trail conditions before running them.
          </p>
        </section>

        <section>
          <h2 className="font-condensed font-bold uppercase text-xl tracking-[0.02em] text-[#141413] dark:text-[#F1EFEA] mb-2">
            4. Ownership &amp; Availability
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

import { PageShell } from '../components/MotionPrimitives'
import { useLanguage } from '../context/LanguageContext'

export function PrivacyPage() {
  const { bi } = useLanguage()

  return (
    <PageShell className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <header className="space-y-2">
        <p className="metric-num text-xs text-accent font-medium">
          {bi('Privacy & Data Standards', 'Zasebnost in varstvo podatkov')}
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.035em]">
          {bi('Privacy Policy', 'Politika zasebnosti')}
        </h1>
        <p className="metric-num text-xs text-faint">
          {bi('Last updated: January 1, 2027', 'Zadnja posodobitev: 1. januar 2027')}
        </p>
      </header>

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="app-card p-5 space-y-1.5">
          <p className="metric-num text-[11px] text-accent font-semibold">01</p>
          <h2 className="text-sm font-bold">{bi('Zero Data Resale', 'Brez prodaje podatkov')}</h2>
          <p className="text-xs text-muted leading-relaxed">
            {bi(
              'Activity telemetry, heart-rate logs, and GPS traces are never sold or shared with advertisers or brokers.',
              'Telemetrija aktivnosti, zapisi srčnega utripa in GPS sledi se nikoli ne prodajajo ali delijo z oglaševalci.',
            )}
          </p>
        </div>
        <div className="app-card p-5 space-y-1.5">
          <p className="metric-num text-[11px] text-accent font-semibold">02</p>
          <h2 className="text-sm font-bold">{bi('Read-Only OAuth', 'Samo bralni OAuth')}</h2>
          <p className="text-xs text-muted leading-relaxed">
            {bi(
              'PaceLab requests minimal read-only Strava activity permissions strictly required for analytics and zones.',
              'PaceLab zahteva le minimalna bralna dovoljenja Strave, potrebna za analitiko, rekorde in cone.',
            )}
          </p>
        </div>
        <div className="app-card p-5 space-y-1.5">
          <p className="metric-num text-[11px] text-accent font-semibold">03</p>
          <h2 className="text-sm font-bold">{bi('Instant Revocation', 'Takojšen preklic')}</h2>
          <p className="text-xs text-muted leading-relaxed">
            {bi(
              'Disconnecting immediately invokes Strava deauthorization and wipes stored session tokens.',
              'Odklop takoj sproži preklic pooblastila na Stravi in izbriše shranjene žetone seje.',
            )}
          </p>
        </div>
      </div>

      <article className="app-card p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-muted">
        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">{bi('1. Overview', '1. Pregled')}</h2>
          <p>
            {bi(
              'PaceLab operates in interactive sample mode until you connect your Strava account. When connected, this policy governs how your athlete data is accessed, processed, and protected.',
              'PaceLab deluje v interaktivnem vzorčnem načinu, dokler ne povežete svojega računa Strava. Po povezavi ta politika določa, kako dostopamo do vaših podatkov, jih obdelujemo in varujemo.',
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">
            {bi('2. Information Accessed via Strava API', '2. Podatki, pridobljeni prek Strava API')}
          </h2>
          <p>
            {bi(
              'When you authorize PaceLab through Strava OAuth 2.0, we request minimal read scopes (',
              'Ko pooblastite PaceLab prek Strava OAuth 2.0, zahtevamo minimalna bralna dovoljenja (',
            )}
            <code className="metric-num text-xs text-ink">read</code>,{' '}
            <code className="metric-num text-xs text-ink">activity:read_all</code>):
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              {bi(
                'Basic athlete profile identifiers (display name, avatar, measurement preference).',
                'Osnovni podatki profila športnika (prikazno ime, profilna slika, merske enote).',
              )}
            </li>
            <li>
              {bi(
                'Activity summaries across your sports (distance, time, pace, heart rate, elevation).',
                'Povzetki aktivnosti vseh vaših športov (razdalja, čas, tempo, srčni utrip, višinska razlika).',
              )}
            </li>
            <li>
              {bi(
                'Summary GPS polylines and splits used for maps, analytics, and local share cards.',
                'GPS sledi, vmesni časi in osebni rekordi za zemljevide, analitiko in lokalne kartice za deljenje.',
              )}
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">
            {bi('3. Local-First Processing & Photos', '3. Lokalna obdelava in fotografije')}
          </h2>
          <p>
            {bi(
              "Photos uploaded inside the Share Studio stay strictly in your browser's memory and are never uploaded to any external server. Your Strava data is never shown to other users or used to train AI/ML models.",
              'Fotografije, naložene v studiu za deljenje, ostanejo izključno v pomnilniku vašega brskalnika in se nikoli ne pošljejo na zunanje strežnike. Vaši podatki Strava niso nikoli prikazani drugim uporabnikom ali uporabljeni za učenje modelov UI.',
            )}
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-base font-bold text-ink">
            {bi('4. Security & Revocation', '4. Varnost in preklic dostopa')}
          </h2>
          <p>
            {bi(
              'OAuth client secrets remain strictly server-side. You can revoke PaceLab at any time from the top navigation bar or Strava’s “My Apps” settings.',
              'OAuth skrivni ključi ostajajo izključno na strežniku. Dostop za PaceLab lahko kadarkoli prekličete v zgornji vrstici ali v nastavitvah »My Apps« na Stravi.',
            )}
          </p>
        </section>
      </article>
    </PageShell>
  )
}

# StrideLab

**StrideLab** is a running performance analytics, heart rate & pace zone training, and custom GPS map art web application built with React, Vite, TypeScript, and Tailwind CSS.

Currently running in **Interactive Preview Mode** with synthetic sample datasets, StrideLab is wired and ready for official Strava API v3 OAuth integration.

---

## Features

- **Run Performance Analytics (`/dashboard`)**: Rolling 8-week mileage progression, workout type filtering, weighted average pace, aerobic efficiency metrics, and per-kilometer split inspection.
- **Heart Rate & Pace Zone Training (`/zones`)**: Interactive Max HR and Lactate Threshold pace calibrators that compute live 5-zone targets alongside 80/20 polarized intensity balance.
- **GPS Map Art Studio (`/map-art`)**: Minimalist route poster generator with 5 curated palettes, line-weight & layout controls, topographic grid overlay, elevation sparkline, and client-side vector `.svg` download.
- **API Compliance Pages (`/privacy`, `/terms`)**: Transparent data-handling, read-only OAuth scope, and revocation disclosures.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 (light/dark athletic-minimalist theme)
- **Routing & Icons:** `react-router-dom`, `lucide-react`
- **Hosting:** Firebase Hosting (`stridelab-a40dc`)

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variable template
cp .env.example .env.local

# 3. Start the Vite dev server
npm run dev

# 4. Run a production build
npm run build
```

---

## Folder Structure

```text
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   └── Layout.tsx          # Responsive navbar, theme toggle, preview banner, footer
│   ├── context/
│   │   └── ThemeContext.tsx    # Dark / light theme state
│   ├── data/
│   │   └── mockRuns.ts         # Realistic mock runs, splits, zones, SVG route paths
│   ├── pages/
│   │   ├── LandingPage.tsx     # Hero, Strava readiness overview, feature cards
│   │   ├── DashboardPage.tsx   # Run analytics & per-km split inspector
│   │   ├── ZonesPage.tsx       # HR & pace zone calibrator + intensity distribution
│   │   ├── MapArtPage.tsx      # Interactive GPS map art poster studio + SVG export
│   │   ├── PrivacyPage.tsx     # Privacy & Strava data handling policy
│   │   └── TermsPage.tsx       # Terms of service
│   ├── services/
│   │   └── stravaService.ts    # Typed Strava API v3 OAuth & activity fetch stubs
│   ├── App.tsx                 # Route definitions
│   ├── index.css               # Tailwind v4 theme tokens & base styles
│   └── main.tsx
├── .env.example                # Strava API environment variable template
├── .firebaserc                 # Firebase project alias (stridelab-a40dc)
└── firebase.json               # Firebase Hosting SPA config targeting dist/
```

---

## Connecting Strava API Keys (Next Steps)

Once your app is registered in the [Strava API Portal](https://www.strava.com/settings/api) using your live Firebase Hosting URL:

1. **Configure client environment variables** in `.env.local` (and your CI/hosting build environment):
   ```env
   VITE_STRAVA_CLIENT_ID=<your_strava_client_id>
   VITE_STRAVA_REDIRECT_URI=https://stridelab-a40dc.web.app/auth/strava/callback
   ```
2. **Store the client secret strictly on the backend** (e.g., Firebase Cloud Functions with Secret Manager):
   ```env
   STRAVA_CLIENT_SECRET=<your_strava_client_secret>
   ```
   > Never prefix `STRAVA_CLIENT_SECRET` with `VITE_` or expose it in frontend code.
3. **Implement backend token exchange & proxy endpoints**:
   - `POST /api/strava/token`: Exchange the OAuth `code` with `https://www.strava.com/oauth/token` using `STRAVA_CLIENT_SECRET`.
   - `POST /api/strava/refresh`: Refresh expired access tokens server-side.
   - `GET /api/strava/activities` & `/api/strava/activities/:id/streams`: Fetch live athlete runs and GPS/HR streams.
4. **Wire `src/services/stravaService.ts`**:
   - Complete the marked `TODO` functions to call your backend endpoints.
   - Add an `/auth/strava/callback` route and enable the "Connect with Strava" button in `src/components/Layout.tsx`.
5. **Deploy updates**:
   ```bash
   npm run build
   npx firebase-tools deploy --only hosting
   ```

# PaceLab

**PaceLab** is a running performance analytics, heart rate & pace zone training, and custom GPS map art web application built with React, Vite, TypeScript, and Tailwind CSS.

Currently running in **Interactive Preview Mode** with synthetic sample datasets, PaceLab is wired and ready for official Strava API v3 OAuth integration.

---

## Features

- **Run Performance Analytics & Multi-Sport Feed (`/dashboard`)**: Keeps running mileage, weighted pace, aerobic efficiency, and 8-week volume progression strictly **runs-only**, while displaying all sports synced from your Strava account (Run, Ride, Swim, Hike, Strength, Winter, etc.).
- **Multi-Sport Heart Rate & Pace Zone Training (`/zones`)**: Accounts for **all sports** from Strava in total HR zone-based training load (with sport contribution breakdowns and scope filters), while pace target bands stay calibrated for running.
- **GPS Route Art Studio (`/map-art`)**: Place preset shapes or freehand drawings onto any real city map (Leaflet + OpenStreetMap), automatically snap them onto the closest runnable streets via foot routing, view shape match score & distance, and export a GPX 1.1 file for your watch.
- **API Compliance Pages (`/privacy`, `/terms`)**: Transparent data-handling, read-only OAuth scope, and revocation disclosures.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 (light/dark athletic-minimalist theme)
- **Routing & Icons:** `react-router-dom`, `lucide-react`
- **Hosting:** Firebase Hosting (`https://pacelab.web.app`)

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
├── .firebaserc                 # Firebase project configuration
└── firebase.json               # Firebase Hosting SPA config (site: pacelab, public: dist/)
```

---

## Connecting Strava API Keys (Local & Production)

### Local Development (Works Immediately)
1. Copy `.env.example` to `.env.local` (gitignored) and set:
   ```env
   VITE_STRAVA_CLIENT_ID=<your_strava_client_id>
   STRAVA_CLIENT_SECRET=<your_strava_client_secret>
   ```
   > Never prefix `STRAVA_CLIENT_SECRET` with `VITE_` — it stays strictly inside Vite's Node dev server middleware (`/api/strava/token` and `/api/strava/refresh`).
2. Run `npm run dev` and click **Connect with Strava** at `http://localhost:5173`.

### Production (`https://pacelab.web.app`)
Production OAuth token exchange uses the Cloud Function in `functions/src/index.ts` (requires Firebase Blaze plan for Secret Manager + Cloud Functions):
1. Upgrade `stridelab-a40dc` to Blaze in the Firebase Console (includes 2M free invocations/month).
2. Store the secret in Firebase Secret Manager and deploy the function:
   ```bash
   cd functions && npm install && cd ..
   npx firebase-tools functions:secrets:set STRAVA_CLIENT_SECRET
   npx firebase-tools deploy --only functions
   ```
3. Add the rewrite `{ "source": "/api/strava/**", "function": "stravaAuth" }` above `** -> /index.html` in `firebase.json` and deploy hosting:
   ```bash
   npm run build
   npx firebase-tools deploy --only hosting
   ```

import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token'

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      try {
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(payload))
}

/**
 * Local dev-only middleware that keeps STRAVA_CLIENT_SECRET strictly on the Node
 * dev server (never bundled into client JS) while handling OAuth token exchange
 * and refresh at `/api/strava/token` and `/api/strava/refresh`.
 */
function stravaDevAuthPlugin(): Plugin {
  return {
    name: 'pacelab-strava-dev-auth',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '')

      server.middlewares.use(async (req, res, next) => {
        if (
          req.method !== 'POST' ||
          (req.url !== '/api/strava/token' && req.url !== '/api/strava/refresh')
        ) {
          next()
          return
        }

        const clientId = env.VITE_STRAVA_CLIENT_ID
        const clientSecret = env.STRAVA_CLIENT_SECRET

        if (!clientId || !clientSecret) {
          sendJson(res, 500, {
            error:
              'Missing VITE_STRAVA_CLIENT_ID or STRAVA_CLIENT_SECRET in .env.local on the dev server.',
          })
          return
        }

        try {
          const body = await readJsonBody(req)
          const params = new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
          })

          if (req.url === '/api/strava/token') {
            if (typeof body.code !== 'string' || !body.code.trim()) {
              sendJson(res, 400, { error: 'Missing authorization code.' })
              return
            }
            params.set('grant_type', 'authorization_code')
            params.set('code', body.code)
          } else {
            if (typeof body.refreshToken !== 'string' || !body.refreshToken.trim()) {
              sendJson(res, 400, { error: 'Missing refreshToken.' })
              return
            }
            params.set('grant_type', 'refresh_token')
            params.set('refresh_token', body.refreshToken)
          }

          const stravaRes = await fetch(STRAVA_TOKEN_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: params.toString(),
          })

          const data = await stravaRes.json()
          sendJson(res, stravaRes.status, data)
        } catch (err) {
          sendJson(res, 502, {
            error: err instanceof Error ? err.message : 'Strava token request failed.',
          })
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), stravaDevAuthPlugin()],
})

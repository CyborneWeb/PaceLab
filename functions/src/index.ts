import { onRequest } from 'firebase-functions/v2/https'
import { defineSecret, defineString } from 'firebase-functions/params'

const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token'

const stravaClientId = defineString('STRAVA_CLIENT_ID', { default: '316685' })
const stravaClientSecret = defineSecret('STRAVA_CLIENT_SECRET')

/**
 * Production Strava OAuth token exchange & refresh handler for PaceLab.
 *
 * Requires Firebase Blaze plan + Secret Manager:
 *   firebase functions:secrets:set STRAVA_CLIENT_SECRET
 *   firebase deploy --only functions
 *
 * Then add this rewrite BEFORE the `** -> /index.html` rewrite in firebase.json:
 *   { "source": "/api/strava/**", "function": "stravaAuth" }
 */
export const stravaAuth = onRequest(
  {
    region: 'europe-west1',
    cors: ['https://pacelab.web.app', 'http://localhost:5173'],
    secrets: [stravaClientSecret],
  },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method not allowed' })
      return
    }

    const isTokenExchange = req.path.endsWith('/token')
    const isRefresh = req.path.endsWith('/refresh')

    if (!isTokenExchange && !isRefresh) {
      res.status(404).json({ error: 'Unknown Strava auth endpoint' })
      return
    }

    const params = new URLSearchParams({
      client_id: stravaClientId.value(),
      client_secret: stravaClientSecret.value(),
    })

    if (isTokenExchange) {
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : ''
      if (!code) {
        res.status(400).json({ error: 'Missing authorization code.' })
        return
      }
      params.set('grant_type', 'authorization_code')
      params.set('code', code)
    } else {
      const refreshToken =
        typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : ''
      if (!refreshToken) {
        res.status(400).json({ error: 'Missing refreshToken.' })
        return
      }
      params.set('grant_type', 'refresh_token')
      params.set('refresh_token', refreshToken)
    }

    try {
      const stravaRes = await fetch(STRAVA_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      })

      const data = await stravaRes.json()
      res.status(stravaRes.status).json(data)
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Strava token exchange failed.',
      })
    }
  },
)

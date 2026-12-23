// Build the standalone Worker by appending this file to profile.mjs (without its import).
import { analyze } from './profile.mjs'
const clientOrigin = 'https://hehehehehee-dev.github.io'
const running = new Map()
const counts = new Map()
let windowStart = 0,
  requests = 0
export default {
  async fetch(req) {
    const url = new URL(req.url)
    const headers = {
      'Access-Control-Allow-Origin': clientOrigin,
      Vary: 'Origin',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    }
    const reply = (body, status = 200) =>
      Response.json(body, { status, headers })
    if (req.method === 'GET' && url.pathname === '/')
      return reply({
        service: 'PlyReprise game import',
        source: 'Chess.com public games',
        site: clientOrigin + '/PlyReprise/',
      })
    const origin = req.headers.get('Origin')
    if (origin && origin !== clientOrigin)
      return reply({ error: 'Origin not allowed.' }, 403)
    if (req.method === 'OPTIONS')
      return new Response(null, { status: 204, headers })
    if (req.method !== 'GET') return reply({ error: 'GET only.' }, 405)
    const id = /^\/player\/([a-z0-9_-]{1,40})$/.exec(url.pathname)?.[1]
    if (!id || url.search) return reply({ error: 'Invalid player path.' }, 400)
    if (Date.now() - windowStart >= 60000) {
      counts.clear()
      windowStart = Date.now()
      requests = 0
    }
    const key = req.headers.get('CF-Connecting-IP') || 'anonymous'
    const n = counts.get(key) || 0
    if (n >= 12 || requests >= 90 || running.size >= 5)
      return reply({ error: 'Too many requests. Try again in a minute.' }, 429)
    counts.set(key, n + 1)
    requests++
    try {
      if (!running.has(id))
        running.set(
          id,
          analyze(id).finally(() => running.delete(id)),
        )
      return reply(await running.get(id))
    } catch (e) {
      if (e.message === 'Player not found.')
        return reply({ error: e.message }, 404)
      if (e.message.startsWith('No standard games'))
        return reply({ error: e.message }, 422)
      return reply(
        {
          error:
            'Chess.com is temporarily unavailable. Please try again or import PGN.',
        },
        502,
      )
    }
  },
}

const clientOrigin = 'https://hehehehehee-dev.github.io'
let pending = 0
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
        service: 'MirroChess game import',
        source: 'Chess.com public games',
        site: clientOrigin + '/MirroChess/',
      })
    const origin = req.headers.get('Origin')
    if (origin && origin !== clientOrigin)
      return reply({ error: 'Origin not allowed.' }, 403)
    if (req.method === 'OPTIONS')
      return new Response(null, { status: 204, headers })
    if (req.method !== 'GET') return reply({ error: 'GET only.' }, 405)
    const match =
      /^\/player\/([a-z0-9_-]{1,40})\/games\/(archives|20[0-9]{2}\/(?:0[1-9]|1[0-2]))$/.exec(
        url.pathname,
      )
    if (!match || url.search)
      return reply({ error: 'Invalid archive path.' }, 400)
    if (Date.now() - windowStart >= 60000) {
      counts.clear()
      windowStart = Date.now()
      requests = 0
    }
    const key = req.headers.get('CF-Connecting-IP') || 'anonymous'
    const n = counts.get(key) || 0
    if (n >= 12 || requests >= 90 || pending >= 5)
      return reply({ error: 'Too many requests. Try again in a minute.' }, 429)
    counts.set(key, n + 1)
    requests++
    // Stream public JSON; parsing entire monthly archives exceeds the Free CPU budget.
    pending++
    try {
      const upstream = await fetch(
        'https://api.chess.com/pub/player/' + match[1] + '/games/' + match[2],
        {
          redirect: 'manual',
          headers: {
            Accept: 'application/json',
            'User-Agent':
              'MirroChess/1.0 (+https://github.com/hehehehehee-dev/MirroChess)',
          },
        },
      )
      if (upstream.status === 404)
        return reply({ error: 'Player not found.' }, 404)
      if (upstream.status === 429)
        return reply({ error: 'Try again later.' }, 429)
      if (
        !upstream.ok ||
        !/^application\/(?:ld\+)?json/i.test(
          upstream.headers.get('content-type') || '',
        )
      )
        return reply({ error: 'Chess.com unavailable.' }, 502)
      if (Number(upstream.headers.get('content-length')) > 16000000)
        return reply({ error: 'Archive too large.' }, 413)
      return new Response(upstream.body, {
        headers: {
          ...headers,
          'Content-Type': 'application/json',
          'Cache-Control': 'private, max-age=900',
        },
      })
    } catch (e) {
      return reply({ error: 'Archive unavailable.', reason: e.name }, 502)
    } finally {
      pending--
    }
  },
}

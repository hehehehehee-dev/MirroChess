const origin = 'https://hehehehehee-dev.github.io'
const columns = [
  'visitors',
  'played',
  'demo_played',
  'username_submitted',
  'profile_loaded',
  'profile_played',
  'pgn_played',
  'mirror_played',
  'counter_played',
]
const increment =
  'INSERT INTO daily(day_vn,' +
  columns.join(',') +
  ") VALUES(date('now','+7 hours')," +
  columns.map(() => '?').join(',') +
  ') ON CONFLICT(day_vn) DO UPDATE SET ' +
  columns.map((c) => c + '=' + c + '+excluded.' + c).join(',')
const buckets = new Map()
let minute = -1
function limited(req, action) {
  const now = Math.floor(Date.now() / 60000)
  if (minute !== now) {
    buckets.clear()
    minute = now
  }
  const key = action + ':' + (req.headers.get('CF-Connecting-IP') || 'unknown')
  const n = buckets.get(key) || 0
  if (buckets.size >= 2000 || n >= (action === '/feedback' ? 3 : 60))
    return true
  buckets.set(key, n + 1)
  return false
}
export default {
  async fetch(req, env) {
    const { pathname, search } = new URL(req.url)
    const reply = (status) =>
      new Response(null, {
        status,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Cache-Control': 'no-store',
          Vary: 'Origin',
          'X-Content-Type-Options': 'nosniff',
          'Content-Security-Policy':
            "default-src 'none'; frame-ancestors 'none'",
        },
      })
    if (req.method !== 'POST') return reply(405)
    if (req.headers.get('Origin') !== origin) return reply(403)
    if (search || !['/count', '/feedback'].includes(pathname)) return reply(404)
    if (req.headers.get('content-type')?.split(';')[0] !== 'text/plain')
      return reply(415)
    const size = Number(req.headers.get('content-length'))
    if (!size || size > 4096 || req.headers.has('content-encoding'))
      return reply(413)
    if (limited(req, pathname)) return reply(429)
    let data
    try {
      data = await req.json()
    } catch {
      return reply(400)
    }
    try {
      if (pathname === '/count') {
        if (
          !Array.isArray(data) ||
          !data.length ||
          data.length > columns.length ||
          !data.every((k) => columns.includes(k))
        )
          return reply(400)
        await env.DB.prepare(increment)
          .bind(...columns.map((k) => Number(data.includes(k))))
          .run()
      } else {
        if (
          !['Bug', 'Idea', 'Other'].includes(data?.category) ||
          typeof data.message !== 'string'
        )
          return reply(400)
        const message = data.message.trim()
        if (
          !message ||
          message.length > 800 ||
          message.includes(String.fromCharCode(0))
        )
          return reply(400)
        await env.DB.prepare(
          'INSERT INTO feedback(category,message) VALUES(?,?)',
        )
          .bind(data.category, message)
          .run()
      }
      return reply(204)
    } catch {
      return reply(503)
    }
  },
}

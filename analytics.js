// Public Web Analytics site ID. Only measure the official GitHub Pages site.
if (
  import.meta.env.PROD &&
  location.origin === 'https://hehehehehee-dev.github.io' &&
  location.pathname.startsWith('/MirroChess/')
) {
  const beacon = document.createElement('script')
  beacon.type = 'module'
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  beacon.dataset.cfBeacon = JSON.stringify({
    token: 'f8928425ec91469bb7b24d2250ed14d7',
  })
  document.body.append(beacon)
}

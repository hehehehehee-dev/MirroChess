const username = /^[a-zA-Z0-9_-]{1,40}$/
function validMoves(moves) {
  return (
    Array.isArray(moves) &&
    moves.length <= 1000 &&
    moves.every(
      (s) => typeof s === 'string' && /^[a-h1-8KQRBNOx=+#-]{2,10}$/.test(s),
    )
  )
}
export function validateGames(rows, user) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 100)
    throw Error('Invalid game list.')
  return rows.map(({ moves, name, white, result, type, rating, end }) => {
    if (
      typeof name !== 'string' ||
      !username.test(name) ||
      name.toLowerCase() !== user ||
      !validMoves(moves) ||
      moves.length < 6 ||
      !['blitz', 'rapid', 'bullet', 'PGN'].includes(type) ||
      typeof white !== 'boolean' ||
      ![0, 0.5, 1].includes(result) ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5000 ||
      !Number.isFinite(end)
    )
      throw Error('Invalid game data.')
    return { moves, name, white, result, type, rating, end }
  })
}
const legacy = {
  'Khắc chế': 'Counter',
  'Bản sao': 'Mirror',
  'Bạn đã đầu hàng': 'You resigned',
  'Bạn thắng': 'You won',
  'Bot thắng': 'Bot won',
  'Hòa cờ': 'Draw',
}
const translate = (s) =>
  typeof s === 'string' && Object.hasOwn(legacy, s) ? legacy[s] : s
const historyKey = 'echo-history'
export function historyList() {
  try {
    const text = localStorage.getItem(historyKey)
    if (!text || text.length > 1000000) return []
    const rows = JSON.parse(text)
    if (!Array.isArray(rows)) return []
    return rows.slice(0, 60).flatMap((row) => {
      if (!row || typeof row !== 'object') return []
      const { name, me, h, time, comparison } = row
      const mode = translate(row.mode),
        result = translate(row.result)
      if (
        typeof name !== 'string' ||
        !username.test(name) ||
        !['w', 'b'].includes(me) ||
        !validMoves(h) ||
        !Number.isFinite(time) ||
        !['Counter', 'Mirror'].includes(mode) ||
        !['You resigned', 'You won', 'Bot won', 'Draw'].includes(result)
      )
        return []
      if (
        comparison != null &&
        (!Number.isSafeInteger(comparison.number) ||
          !validMoves([comparison.original, comparison.now]))
      )
        return []
      return [{ name, me, h, time, comparison, mode, result }]
    })
  } catch {
    return []
  }
}
export function saveHistory(entry) {
  try {
    localStorage.setItem(
      historyKey,
      JSON.stringify([entry, ...historyList()].slice(0, 60)),
    )
    return true
  } catch {
    return false
  }
}
export function clearHistory() {
  try {
    localStorage.removeItem(historyKey)
    return true
  } catch {
    return false
  }
}

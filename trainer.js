import { model } from './model.js'
import { importPgn } from './profile.mjs'
import { validateGames } from './safety.js'
self.onmessage = async ({ data }) => {
  try {
    const { file, rows, user } = data
    const games = file ? importPgn(await file.text(), user) : rows
    self.postMessage(model(validateGames(games, user)))
  } catch (e) {
    self.postMessage({ error: e.message })
  }
}

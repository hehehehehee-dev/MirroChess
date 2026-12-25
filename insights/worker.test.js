import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import worker from './worker.js'

function fixture() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return { run: () => db.prepare(sql).run(...values) }
        },
      }
    },
  }
  const send = async (
    path,
    body,
    origin = 'https://hehehehehee-dev.github.io',
  ) => {
    const text = JSON.stringify(body)
    const req = new Request('https://example.test/' + path, {
      method: 'POST',
      body: text,
      headers: { origin, 'content-length': String(Buffer.byteLength(text)) },
    })
    return (await worker.fetch(req, { DB })).status
  }
  return { db, send }
}
test('Daily totals count each submitted flag once and compute the play rate', async () => {
  const { db, send } = fixture()
  assert.equal(await send('count', ['visitors', 'visitors']), 204)
  assert.equal(await send('count', ['visitors', 'played', 'demo_played']), 204)
  assert.equal(
    await send('count', [
      'username_submitted',
      'profile_loaded',
      'profile_played',
    ]),
    204,
  )
  assert.equal(await send('count', ['username', 'user name']), 400)
  assert.equal(await send('count', ['played'], 'https://other.example'), 403)
  const row = db.prepare('SELECT * FROM overview').get()
  assert.equal(row.play_pct, 50)
  assert.equal(row.played, 1)
  assert.equal(row.demo_played, 1)
  assert.equal(row.profile_played, 1)
  db.close()
})
test('Feedback is write-only and validated, and messages remain literal text', async () => {
  const { db, send } = fixture()
  const message = "I'd like a faster bot <b>please</b>"
  assert.equal(await send('feedback', { category: 'Idea', message }), 204)
  assert.equal(await send('feedback', { category: 'Idea', message: '  ' }), 400)
  assert.equal(
    await send('feedback', { category: 'Bug', message: 'x'.repeat(801) }),
    400,
  )
  assert.equal(
    db.prepare('SELECT message FROM feedback').get().message,
    message,
  )
  assert.equal(
    (await worker.fetch(new Request('https://example.test/feedback'), {}))
      .status,
    405,
  )
  db.close()
})

const endpoint = 'https://mirrochess-insights.tuquykhehe.workers.dev'
const production =
  import.meta.env.PROD &&
  location.origin === 'https://hehehehehee-dev.github.io' &&
  location.pathname.startsWith('/MirroChess/')
const key = 'mirrochess.daily.v1'
let queue = Promise.resolve()
let memory = {}
async function post(path, data) {
  const response = await fetch(endpoint + path, {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    body: JSON.stringify(data),
    keepalive: true,
    redirect: 'error',
    signal: AbortSignal.timeout(9000),
  })
  return response.status
}

// Only action names leave this browser. No persistent identifier.
export function count(...events) {
  if (
    !production ||
    navigator.globalPrivacyControl ||
    navigator.doNotTrack === '1'
  )
    return
  async function record() {
    const day = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10)
    let prior = memory
    try {
      prior = JSON.parse(localStorage.getItem(key)) || memory
    } catch {}
    const seen = new Set(
      prior.day === day && Array.isArray(prior.events) ? prior.events : [],
    )
    const fresh = ['visitors', ...events].filter((e) => !seen.has(e))
    if (!fresh.length || (await post('/count', fresh)) !== 204) return
    memory = { day, events: [...seen, ...fresh] }
    try {
      localStorage.setItem(key, JSON.stringify(memory))
    } catch {}
  }
  queue = queue
    .then(() =>
      navigator.locks ? navigator.locks.request(key, record) : record(),
    )
    .catch(() => {})
}

export function feedbackDialog(dialog) {
  dialog(`<h2>What could be better?</h2>
    <form id="feedbackForm">
      <label for="topic">Feedback type</label>
      <select id="topic"><option value="Idea">Suggestion</option><option value="Bug">Bug report</option><option value="Other">Other</option></select>
      <label for="message">Your feedback</label>
      <textarea id="message" maxlength="800" rows="5" required placeholder="What happened? What would you change?"></textarea>
      <small>Sent privately to the developer. Leave out personal details and game files.</small>
      <button class="primary" type="submit">Send feedback</button>
      <small role="status"></small>
    </form>`)
  const form = document.querySelector('#feedbackForm')
  const button = form.querySelector('button')
  const status = form.querySelector('[role=status]')
  const input = form.querySelector('textarea')
  input.focus()
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (button.disabled) return
    const message = input.value.trim()
    if (!message) {
      status.textContent = 'Write a message first.'
      input.focus()
      return
    }
    if (!production) {
      status.textContent =
        'Feedback is available on the official MirroChess site.'
      return
    }
    const category = form.querySelector('select').value
    button.disabled =
      input.disabled =
      form.querySelector('select').disabled =
        true
    button.textContent = 'Sending…'
    const code = await post('/feedback', { category, message }).catch(() => 0)
    if (code === 204) {
      form.innerHTML =
        '<p role="status">Thanks! Your feedback was sent.</p><button type="button" class="primary">Done</button>'
      form.querySelector('button').onclick = () =>
        form.closest('dialog').close()
      form.querySelector('button').focus()
      return
    }
    status.textContent =
      code === 429
        ? 'Please wait a minute before trying again.'
        : 'Could not confirm delivery. Please try again later.'
    button.disabled =
      input.disabled =
      form.querySelector('select').disabled =
        false
    button.textContent = 'Send feedback'
  }
}

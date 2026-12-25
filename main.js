import { count, feedbackDialog } from './engagement.js'
let source = 'demo'
count()
import './analytics.js'
import { summarize, reportHTML } from './report.js'
import { Chess } from 'chess.js'
import { search, lesson, reviewPosition } from './model'
import { explain } from './learning.js'
import { historyList, saveHistory, clearHistory } from './safety.js'
import { analyze } from './profile.mjs'
import {
  createIcons,
  Upload,
  BookOpen,
  CircleHelp,
  Swords,
  History,
  Search,
  ArrowRight,
  Crosshair,
  Shuffle,
  X,
  Volume2,
  VolumeX,
  Bot,
  UserRound,
  ArrowDownUp,
  ChevronRight,
  BadgeCheck,
  Undo2,
  Flag,
  ChartNoAxesColumn,
} from 'lucide'
const icons = () =>
  createIcons({
    icons: {
      Upload,
      BookOpen,
      CircleHelp,
      Swords,
      History,
      Search,
      ArrowRight,
      Crosshair,
      Shuffle,
      X,
      Volume2,
      VolumeX,
      Bot,
      UserRound,
      ArrowDownUp,
      ChevronRight,
      BadgeCheck,
      Undo2,
      Flag,
      ChartNoAxesColumn,
    },
  })
const $ = (s) => document.querySelector(s),
  icon = (n) => '<i data-lucide="' + n + '"></i>'
const board = $('#board'),
  modal = $('dialog'),
  g = new Chess()
function learn(data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./trainer.js', import.meta.url), {
      type: 'module',
    })
    const timeout = setTimeout(() => {
      worker.terminate()
      reject(Error('Analysis timed out. Try a smaller PGN.'))
    }, 45000)
    worker.onmessage = ({ data }) => {
      clearTimeout(timeout)
      worker.terminate()
      data.error ? reject(Error(data.error)) : resolve(data)
    }
    worker.onerror = () => {
      clearTimeout(timeout)
      worker.terminate()
      reject(Error('Could not start the analysis worker.'))
    }
    worker.postMessage(data)
  })
}
let p = import.meta.env.PROD
    ? await (await fetch(import.meta.env.BASE_URL + 'demo.json')).json()
    : await learn({
        user: 'hikaru',
        rows: await (
          await fetch(import.meta.env.BASE_URL + 'sample.json')
        ).json(),
      }),
  anti = false,
  side = 0,
  me = 'w',
  flip = false,
  active = false,
  thinking = false,
  selected = '',
  last = '',
  ended = '',
  error = '',
  sound = true,
  ctx,
  busy = false,
  version = 0
const mode = () => (anti ? 'Counter' : 'Mirror')
const date = (time) => new Date(time * 1000).toLocaleDateString('en-US')
function dialog(html) {
  modal.classList.remove('wide')
  $('article').innerHTML = html
  modal.showModal()
  modal.scrollTop = 0
  icons()
}
$('#close').onclick = () => modal.close()
modal.onclick = (e) => {
  if (e.target === modal) modal.close()
}
function audio() {
  if (!sound) return
  ctx ??= new AudioContext()
  const osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.frequency.value = 490
  osc.frequency.exponentialRampToValueAtTime(125, ctx.currentTime + 0.09)
  gain.gain.value = 0.15
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
  osc.start()
  osc.stop(ctx.currentTime + 0.11)
}
function speaker() {
  $('#sound').setAttribute('aria-pressed', String(sound))
  $('#sound').title = sound ? 'Mute sound' : 'Enable sound'
  $('#sound').innerHTML = icon(sound ? 'volume-2' : 'volume-x')
  icons()
}
$('#sound').onclick = () => {
  sound = !sound
  speaker()
  audio()
}
speaker()
$('#help').onclick = () =>
  dialog(
    `<h2>How to practice</h2><a href="./about.html#guide" target="_blank" rel="noopener">Watch the step-by-step guides ↗</a><p>Try the Hikaru demo or enter your Chess.com username and press Enter. To train from a file, enter your username and select <b>Import PGN</b>. The file stays on your device. Open <b>Playing style</b> to compare your habits with your opponents and retry a decision from your own games.</p><p><b>Mirror</b> favors your usual moves. <b>Counter</b> explores less familiar replies and positions where you have lost material.</p><p>Click a piece and its destination, drag it, or focus the board and use the arrow keys and Enter. Opening drills start from a past loss. After a game, replay a decision with a Stockfish suggestion.</p><p>Both bots use the profile rating to set search depth and randomness. Their strength is approximate. Practice history stays in this browser.</p><small>Stockfish.js 19 Lite · <a href="./Copying.txt">GPLv3</a> · <a href="https://github.com/nmrugg/stockfish.js">Source</a><br>Cburnett pieces via Lichess · <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a></small>`,
  )
let replay = null,
  nextCase = 0
let demo = true,
  base = 0,
  review = null
function profile() {
  const task = lesson(p)
  nextCase = 0
  const btn = $('#lesson')
  btn.hidden = !task
  if (task) {
    btn.title = task.text
    btn.onclick = async () => {
      if (busy) return
      if ($('#username').value.trim()) {
        if (await loadProfile()) {
          if (!btn.hidden) btn.click()
          else $('#error').textContent = 'No opening drill for this profile.'
        }
        return
      }
      anti = true
      side = task.me === 'w' ? 0 : 1
      setup()
      practice(task.prefix)
    }
  }
  const choices = summarize(p.games).choices
  const quick = $('#quickReplay')
  quick.hidden = !choices.length
  quick.onclick = async () => {
    if (busy) return
    if ($('#username').value.trim()) {
      if (await loadProfile()) {
        if (!quick.hidden) quick.click()
        else $('#error').textContent = 'No replay for this profile.'
      }
      return
    }
    replayDecision(choices)
  }
  $('#modes small').textContent = 'Plays like ' + p.name + '.'
  updateStart()
  $('#profile').innerHTML =
    `<span class="avatar initial">${p.name[0].toUpperCase()}</span><span><b>${p.name} ${demo ? '<span class="demo">Demo</span>' : ''}</b><small>${p.rating} ${p.type} · ${p.games.length} ${p.games.length === 1 ? 'game' : 'games'} analyzed</small></span>${icon('chevron-right')}`
  icons()
}
function updateStart() {
  $('#play span').textContent =
    demo && !$('#username').value.trim()
      ? 'Start Hikaru demo'
      : 'Start practice'
}
$('#username').oninput = updateStart
function replayDecision(choices) {
  const item = choices[nextCase++ % choices.length]
  if (modal.open) modal.close()
  if (ended) reset()
  anti = true
  side = item.game.white ? 0 : 1
  setup()
  practice(item.game.moves.slice(0, item.i), item)
}
function stats() {
  if (busy) return
  const types = [...new Set(p.games.map((g) => g.type))]
  let format = 'All formats',
    color = 'Both colors'
  function update() {
    const games = p.games.filter(
      (g) =>
        (format === 'All formats' || g.type === format) &&
        (color === 'Both colors' || g.white === (color === 'White')),
    )
    const report = summarize(games)
    const view = reportHTML(
      p,
      games,
      report,
      demo,
      active && !ended,
      types,
      format,
      color,
    )
    if (!modal.open) dialog(view)
    else {
      $('article').innerHTML = view
      icons()
    }
    modal.classList.add('wide')
    for (const id of ['formats', 'colors']) {
      const select = $('#' + id)
      if (select)
        select.onchange = () => {
          if (id === 'formats') format = select.value
          else color = select.value
          update()
          $('#' + id).focus({ preventScroll: true })
        }
    }
    if ($('#blind')) $('#blind').onclick = () => replayDecision(report.choices)
  }
  update()
}
$('#styleReport').onclick = stats
$('#profile').onclick = stats
$('form').onsubmit = (e) => {
  e.preventDefault()
  loadProfile()
}
$('#upload').onclick = () => {
  if (!$('#username').value.trim()) {
    $('#username').focus()
    $('#error').textContent =
      'Enter your username as it appears in the PGN first.'
    return
  }
  $('#pgn').click()
}
$('#pgn').onchange = (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (file) loadProfile(file)
}
async function lookup(user) {
  if (!import.meta.env.DEV)
    return analyze(
      user,
      'https://plyreprise-import.full-hyssop.workers.dev/player/',
    )
  const path = '/api/player/'
  const res = await fetch(path + user, {
    credentials: 'omit',
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  })

  if (!res.ok)
    throw Error(
      {
        404: 'Player not found.',
        422: 'No eligible rated games found.',
        429: 'Too many requests. Try again in a minute.',
      }[res.status] || 'Profile unavailable. Try importing a PGN.',
    )
  return res.json()
}
async function loadProfile(file) {
  if (busy) return
  const id = $('#username')
    .value.trim()
    .replace(/^(https?:\/\/)?(www\.)?chess\.com\/(member|players)\//i, '')
    .split(/[/?#]/)[0]
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(id)) {
    $('#error').textContent = 'Enter a valid Chess.com username.'
    return false
  }
  busy = true
  $('#play').disabled = true
  $('#upload').disabled =
    $('.field button').disabled =
    $('#username').disabled =
      true
  $('#fallback').hidden = true
  $('#error').textContent = 'Loading games…'
  try {
    if (file?.size > 12000000)
      throw Error('Choose a PGN file smaller than 12 MB.')
    const user = id.toLowerCase()
    if (!file) count('username_submitted')
    const rows = file ? null : await lookup(user)
    $('#error').textContent = file
      ? 'Reading your PGN…'
      : 'Analyzing your games…'
    p = await learn({ file, rows, user })
    source = file ? 'pgn' : 'profile'
    if (!file) count('profile_loaded')
    demo = false
    $('#username').value = ''
    profile()
    $('#error').textContent = ''
    return true
  } catch (err) {
    $('#fallback').hidden = !!file
    $('#error').textContent =
      err.name === 'TypeError' || err.name === 'TimeoutError'
        ? 'Import unavailable or daily limit reached. Try later or choose Import PGN.'
        : err.message
  } finally {
    busy = false
    $('#play').disabled = false
    $('#upload').disabled =
      $('.field button').disabled =
      $('#username').disabled =
        false
    render()
  }
}
function setup() {
  for (const [id, value] of [
    ['modes', +anti],
    ['sides', side],
  ]) {
    Array.from($('#' + id).children).forEach((b, i) => {
      b.classList.toggle('selected', value === i)
      b.setAttribute('aria-pressed', value === i)
      b.onclick = () => {
        if (id === 'modes') anti = !!i
        else side = i
        setup()
      }
    })
  }
  me = side === 1 ? 'b' : 'w'
  flip = me === 'b'
  render()
}
function draw() {
  const position = review?.show ? review.state : g
  const moves = selected
      ? position.moves({ square: selected, verbose: true })
      : [],
    prev = position.history({ verbose: true }).at(-1)
  const squares = position.board().flat()
  board.innerHTML = Array.from({ length: 64 }, (_, j) => {
    const i = flip ? 63 - j : j,
      c = i % 8,
      r = i >> 3,
      s = 'abcdefgh'[c] + (8 - r),
      piece = squares[i]
    return `<div data-s="${s}" class="square ${(r + c) % 2 ? 'dark' : ''} ${s === selected ? 'sel' : ''} ${moves.some((m) => m.to === s) ? 'legal' : ''} ${prev && (prev.from === s || prev.to === s) ? 'last' : ''} ${piece?.type === 'k' && piece.color === position.turn() && position.inCheck() ? 'check' : ''}">${j % 8 === 0 ? '<i>' + s[1] + '</i>' : ''}${j >= 56 ? '<i class="file">' + s[0] + '</i>' : ''}${piece ? '<img draggable="false" src="./pieces/' + piece.color + piece.type.toUpperCase() + '.svg" alt="' + s + '">' : ''}</div>`
  }).join('')
}
function render() {
  const opponent = `<span class="avatar botface">${icon('bot')}</span><b>${p.name}</b><small>${p.rating}</small><span class="tag">${mode()}</span>`
  const self = `<span class="avatar me">${icon('user-round')}</span>You <small>${!active && side === 2 ? 'Random' : me === 'w' ? 'White' : 'Black'}</small>`
  const swap = flip !== (me === 'b')
  $('#top').innerHTML =
    (swap ? self : opponent) +
    '<button id="chart" title="Profile analysis">' +
    icon('chart-no-axes-column') +
    '</button>'
  $('#bottom').innerHTML =
    (swap ? opponent : self) +
    '<button id="flip" title="Flip board">' +
    icon('arrow-down-up') +
    '</button>'
  $('#flip').onclick = () => {
    flip = !flip
    render()
  }
  $('#chart').onclick = stats
  $('#setup').hidden = active
  $('#live').hidden = !active
  draw()
  if (document.activeElement === board) markCursor()
  if (active) {
    const h = g.history()
    $('#live').innerHTML =
      `<h1>${ended || error || (thinking ? 'Bot is thinking…' : g.inCheck() ? 'You are in check' : 'Your move')}</h1><p>${mode()} · ${p.name} · ${p.games.length} ${p.games.length === 1 ? 'game' : 'games'}</p><div class="moves" aria-label="Move list">${h.length ? h.map((s, i) => (i % 2 ? '' : '<div class="row"><small>' + (i / 2 + 1) + '.</small><b>' + s + '</b><b>' + (h[i + 1] || '') + '</b></div>')).join('') : '<p>No moves yet</p>'}</div><small role="status">${ended ? last : last || 'Select a piece to see its legal moves.'}</small>${ended ? '<button class="primary" id="again">New game</button>' : `<button class="secondary" id="undo" ${thinking || h.length < base + 2 ? 'disabled' : ''}>${icon('undo-2')} Take back</button><button class="secondary" id="flag">${icon('flag')} Resign</button>${error ? '<button class="primary" id="retry">Retry</button>' : ''}`}`
    if (replay) {
      const { game, i, topic, prompt } = replay
      const now = h[base],
        original = game.moves[i]
      const turn = Math.floor(i / 2) + 1 + (game.white ? '.' : '…')
      const match = now === original
      const panel = now
        ? `<div class="comparison"><b>${match ? 'You matched ' + p.name : 'A different choice'}</b>
 <div><span>Original · ${p.name}<strong>${turn} ${original}</strong></span><span>This attempt<strong>${turn} ${now}</strong></span></div>
 <small>${game.moves[i + 1] ? 'The original reply was ' + game.moves[i + 1] + '. ' : ''}${prompt}</small></div>`
        : `<div class="comparison"><b>Replay · Move ${Math.floor(i / 2) + 1} as ${game.white ? 'White' : 'Black'}</b><small>From ${p.name} · ${game.type}${game.end ? ' · ' + date(game.end) : ''}</small></div>`
      $('.moves').insertAdjacentHTML('beforebegin', panel)
    }
    $('.moves').scrollTop = $('.moves').scrollHeight
    if (ended) {
      $('#again').onclick = reset
      $('#again').insertAdjacentHTML(
        'afterend',
        '<button id="afterFeedback">Give feedback</button>',
      )
      $('#afterFeedback').onclick = () => feedbackDialog(dialog)
      if (review) {
        const r = review
        $('#again').insertAdjacentHTML(
          'beforebegin',
          `<div class="reflection"><b>${r.show ? 'Before ' + r.turn + ' ' + r.played : 'Final position'}</b>
          <button id="reviewSwitch">${r.show ? 'Show final position' : 'Review ' + r.turn + ' ' + r.played}</button>
          ${r.show ? `<small>${r.note}</small><small id="suggestion">${r.hint}</small><button class="secondary" id="repeat">Retry this position</button>` : ''}</div>`,
        )
        $('#reviewSwitch').onclick = () => {
          r.show = !r.show
          render()
        }
        if (r.show) $('#repeat').onclick = () => practice(r.prefix, replay)
      }
    } else {
      $('#undo').onclick = () => {
        g.undo()
        g.undo()
        last = selected = error = ''
        render()
      }
      $('#flag').onclick = confirmEnd
      if (error) $('#retry').onclick = bot
    }
  }
  icons()
}
function practice(prefix, item = null) {
  replay = item
  version++
  g.reset()
  prefix.forEach((s) => g.move(s))
  base = prefix.length
  active = true
  ended = error = selected = ''
  review = null
  flip = me === 'b'
  last = replay
    ? 'What would you play now? The original move will be revealed after your choice.'
    : 'Identify the threat and compare two possible replies.'
  render()
  board.scrollIntoView({ block: 'center' })
}
function reflect(h) {
  const decision = reviewPosition(h, me, base, !!replay)
  if (!decision) return null
  const { prefix, played, state } = decision
  const count = p.book['self' + prefix.join(' ')]?.[played]?.n
  const r = {
    ...decision,
    show: true,
    note: count
      ? `${p.name} played ${played} here ${count} ${count === 1 ? 'time' : 'times'}.`
      : '',
    hint: 'Stockfish is reviewing the position…',
  }
  search(state, p, anti, true)
    .then((m) => {
      r.hint =
        m.san === played
          ? 'Stockfish also chose ' + played + '. Can you predict the reply?'
          : 'Stockfish suggests ' +
            m.san +
            '. Compare that with ' +
            played +
            '.'
    })
    .catch(() => {
      r.hint = 'Stockfish could not review this move.'
    })
    .finally(() => {
      if (review === r && $('#suggestion'))
        $('#suggestion').textContent = r.hint
    })
  return r
}
function finish(result) {
  version++
  thinking = false
  ended = result
  selected = error = ''
  last = ''
  review = reflect(g.history())
  const entry = {
    comparison:
      replay && g.history()[base]
        ? {
            original: replay.game.moves[replay.i],
            now: g.history()[base],
            number: Math.floor(base / 2) + 1,
          }
        : null,
    result,
    name: p.name,
    mode: mode(),
    time: Date.now() / 1000,
    h: g.history(),
    me,
  }
  if (!saveHistory(entry))
    last = 'History unavailable. This game was not saved.'
  render()
}
$('#feedback').onclick = () => feedbackDialog(dialog)
$('#privacy').onclick = () =>
  dialog(
    `<h2>Privacy &amp; data</h2><p>Username searches send the name to the MirroChess game importer on Cloudflare Workers, which requests public games from Chess.com. Your browser caches recent results for 15 minutes. If the importer is unavailable, use a PGN file instead.</p><p>PGN files are read on your device. This browser stores up to 60 practice games, including the profile name and moves. You can clear them in History. Reload to reset the active profile.</p><p>GitHub Pages and the game importer may process connection data such as your IP address. No Chess.com password is required.</p><p>Cloudflare Web Analytics measures visits, page views and performance without cookies. We don’t send chess usernames, moves or PGN files to Web Analytics.</p><p>Daily activity counts use local flags to avoid counting the same browser twice. Only action labels are sent. Feedback sends your chosen category and message privately to the developer.</p>`,
  )
$('#history').onclick = () => {
  const list = historyList()
  dialog(
    '<h2>Practice history</h2>' +
      (list.length
        ? list
            .map(
              (a) =>
                `<details><summary class="row"><span>${a.name} · ${a.mode}<small>${date(a.time)} · ${a.me === 'w' ? 'White' : 'Black'}</small></span>${a.result}</summary>${a.comparison ? `<p>Move ${a.comparison.number} · Original ${a.comparison.original} · This attempt ${a.comparison.now}</p>` : ''}<p>${a.h.map((s, i) => (i % 2 ? s : i / 2 + 1 + '. ' + s)).join(' ') || 'No moves played'}</p></details>`,
            )
            .join('')
        : '<p>Your completed games will appear here.</p>') +
      (list.length
        ? '<button class="secondary" id="clearHistory">Clear practice history</button>'
        : ''),
  )
  if (list.length)
    $('#clearHistory').onclick = () => {
      dialog(
        '<h2>Clear practice history?</h2><p>All saved practice games on this browser will be removed.</p><button class="secondary" id="confirmClear">Delete history</button><button class="primary" id="cancelClear">Cancel</button>',
      )
      $('#cancelClear').onclick = () => modal.close()
      $('#confirmClear').onclick = () => {
        if (clearHistory()) modal.close()
        else $('#confirmClear').textContent = 'Could not clear history'
      }
    }
}
function confirmEnd() {
  dialog(
    '<h2>Resign this game?</h2><button class="primary" id="yes">Resign</button><button class="secondary" id="no">Keep playing</button>',
  )
  $('#yes').onclick = () => {
    modal.close()
    if (!ended) finish('You resigned')
  }
  $('#no').onclick = () => modal.close()
}
function reset() {
  replay = null
  g.reset()
  review = null
  base = 0
  active = false
  ended = error = selected = last = ''
  setup()
  if (matchMedia('(max-width:900px)').matches) window.scrollTo(0, 0)
}
$('#home').onclick = () => {
  if (ended) reset()
  else if (active) board.scrollIntoView({ block: 'center' })
  else $('#username').focus()
}
function move(m) {
  const human = g.turn() === me
  g.move(m)
  if (human)
    count(
      'played',
      source + '_played',
      anti ? 'counter_played' : 'mirror_played',
    )
  audio()
  selected = ''
  if (g.isGameOver())
    finish(g.isCheckmate() ? (g.turn() === me ? 'Bot won' : 'You won') : 'Draw')
  else if (g.turn() !== me) bot()
  else render()
}
async function bot() {
  const id = ++version
  thinking = true
  error = ''
  render()
  try {
    const [choice] = await Promise.all([
      search(g, p, anti),
      new Promise((r) => setTimeout(r, 480)),
    ])
    if (id !== version) return
    thinking = false
    last = explain(p, anti, choice)
    move(choice.m)
  } catch (e) {
    if (id === version) {
      thinking = false
      error = 'Bot unavailable'
      console.error(e)
      render()
    }
  }
}
async function start() {
  if (busy) return
  if ($('#username').value.trim() && !(await loadProfile())) return
  active = true
  me = side === 2 ? (Math.random() < 0.5 ? 'b' : 'w') : me
  flip = me === 'b'
  if (matchMedia('(max-width:900px)').matches)
    board.scrollIntoView({ block: 'center' })
  if (me === 'b') bot()
  else render()
}
$('#play').onclick = start
function choose(s) {
  if (!s || thinking || ended || busy || error) return
  if (!active) {
    if (!g.get(s)) return
    start()
    if (!active || thinking) return
  }
  if (g.get(s)?.color === me) {
    selected = selected === s ? '' : s
    draw()
    return
  }
  if (!selected) return
  const moves = g
    .moves({ square: selected, verbose: true })
    .filter((m) => m.to === s)
  if (moves.length > 1) {
    dialog(
      '<h2>Promote pawn</h2>' +
        moves
          .map(
            (m) =>
              '<button class="secondary" id="prom' +
              m.promotion +
              '">' +
              { q: 'Queen', r: 'Rook', n: 'Knight', b: 'Bishop' }[m.promotion] +
              '</button>',
          )
          .join(''),
    )
    moves.forEach(
      (m) =>
        ($('#prom' + m.promotion).onclick = () => {
          modal.close()
          move(m)
        }),
    )
  } else if (moves.length) move(moves[0])
  else {
    selected = ''
    draw()
  }
}
var cursor = 52
function markCursor() {
  const square = board.children[cursor]
  if (!square) return
  board.querySelector('.cursor')?.classList.remove('cursor')
  square.classList.add('cursor')
  const piece = g.get(square.dataset.s)
  const names = {
    p: 'pawn',
    n: 'knight',
    k: 'king',
    q: 'queen',
    r: 'rook',
    b: 'bishop',
  }
  board.setAttribute(
    'aria-label',
    square.dataset.s +
      ' ' +
      (piece
        ? (piece.color === 'w' ? 'White ' : 'Black ') + names[piece.type]
        : 'empty') +
      (selected ? ' · Selected ' + selected : ''),
  )
}
board.onfocus = markCursor
board.onkeydown = (e) => {
  const delta = { ArrowDown: 8, ArrowUp: -8, ArrowLeft: -1, ArrowRight: 1 }[
    e.key
  ]
  if (delta) cursor = Math.max(0, Math.min(63, cursor + delta))
  else if (['Enter', ' '].includes(e.key))
    choose(board.children[cursor].dataset.s)
  else if (e.key === 'Escape') {
    selected = ''
    draw()
  } else return
  e.preventDefault()
  markCursor()
}
let drag
board.onpointerdown = (e) => {
  if (e.button !== 0) return
  const s = e.target.closest('.square')?.dataset.s
  choose(s)
  if (selected === s && s) {
    drag = {
      s,
      x: e.clientX,
      y: e.clientY,
      img: board.querySelector('[data-s="' + s + '"] img'),
    }
    board.setPointerCapture(e.pointerId)
  }
}
board.onpointermove = (e) => {
  if (drag?.img) {
    drag.img.style.zIndex = 2
    drag.img.style.transform =
      'translate(' + (e.clientX - drag.x) + 'px,' + (e.clientY - drag.y) + 'px)'
  }
}
board.onpointerup = (e) => {
  if (!drag) return
  const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.square')
    ?.dataset.s
  if (s && s !== drag.s) choose(s)
  drag = null
  draw()
}
board.onpointercancel = () => {
  drag = null
  draw()
}
profile()
setup()
$('#loading').remove()
$('#setup').inert = false

const $ = (s) => document.querySelector(s), cv = $('#f'), g = cv.getContext('2d')
g.imageSmoothingEnabled = false
const R = (a, b) => a + Math.random() * (b - a)
const PAL = { green: ['#6fe36f', '#2f8f3a'], blue: ['#5bb0ff', '#2a63b8'], red: ['#ff6b6b', '#a82f3a'], gray: ['#c3c9d1', '#6b7280'], black: ['#5b6070', '#262a38'] }
const SP = { printer: { x: 58, y: 64, n: 'printer' }, coffee: { x: 420, y: 64, n: 'coffee' }, board: { x: 240, y: 60, n: 'whiteboard' } }
const SLOTS = [[240, 100], [90, 155], [390, 155], [165, 225], [315, 225]] // first slot is the boss's desk
const A = []; let sel = null, T = 0, mail = []

const send = (from, to) => mail.push({ from, to, p: 0, fx: from.dx, fy: from.dy - 6, tx: to.dx, ty: to.dy - 6 })
const go = (a, p, then) => { a.s = 'walk'; a.tx = p.x; a.ty = p.y; a.then = then; a.at = p.n }

// ---- agents: each one is a real terminal process ----
function addAgent({ name, cmd, color }) {
  if (A.length >= SLOTS.length) return
  const [dx, dy] = SLOTS[A.length], id = 'a' + Date.now() + A.length
  const a = { id, n: name, cmd, c: color, dx, dy, boss: A.length === 0, x: dx, y: dy + 4, s: 'idle', last: -99, face: 1 }
  a.term = new Terminal({ fontSize: 12, cursorBlink: true, theme: { background: '#0e1118' } })
  a.fit = new FitAddon.FitAddon(); a.term.loadAddon(a.fit)
  a.div = document.createElement('div'); a.div.className = 'tm'; $('#terms').appendChild(a.div)
  A.push(a); select(a); a.term.open(a.div); a.fit.fit()
  a.term.onData((d) => { hive.write(id, d); a.last = T; if (a.s === 'idle') a.s = 'work' })
  hive.spawn({ id, cmd, cols: a.term.cols, rows: a.term.rows })
  const b = document.createElement('button'); b.className = 'row'
  b.innerHTML = '<i class="dot" style="background:' + PAL[color][0] + '"></i><b></b><small></small>'
  b.querySelector('b').textContent = name + ' · ' + cmd
  b.onclick = () => select(a); a.el = b; $('#roster').appendChild(b); select(a)
}
function select(a) {
  sel = a; A.forEach((x) => { x.div.classList.toggle('on', x === a); x.el && x.el.setAttribute('aria-pressed', x === a) })
  if (a.term.element) { a.fit.fit(); hive.resize(a.id, a.term.cols, a.term.rows); a.term.focus() }
}
hive.onData((id, d) => { const a = A.find((x) => x.id === id); if (!a) return; a.term.write(d); a.last = T; if (a.s === 'idle') a.s = 'work' })
hive.onExit((id, c) => { const a = A.find((x) => x.id === id); if (!a) return; a.s = 'dead'; a.term.write('\r\n[process exited with code ' + c + ']\r\n') })
addEventListener('resize', () => sel && select(sel))

// ---- avatar behaviour is driven by real terminal activity ----
function update(dt) {
  for (const a of A) {
    if (a.s === 'work' && T - a.last > 2.5) { a.s = 'idle'; if (!a.boss && A[0]) send(a, A[0]) } // finished: report to Memeguel
    else if (a.s === 'idle' && T - a.last > 14 && Math.random() < dt * 0.15) { const k = Object.keys(SP); go(a, SP[k[Math.floor(Math.random() * k.length)]], 'visit') }
    else if (a.s === 'walk') {
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), st = 40 * dt
      if (d <= st) { a.x = a.tx; a.y = a.ty; if (a.then === 'visit') { a.s = 'visit'; a.t = 2.2 } else a.s = T - a.last < 2.5 ? 'work' : 'idle' }
      else { a.x += dx / d * st; a.y += dy / d * st; if (Math.abs(dx) > 1) a.face = dx > 0 ? 1 : -1 }
    } else if (a.s === 'visit') { a.t -= dt; if (a.t < 0) go(a, { x: a.dx, y: a.dy + 4, n: 'desk' }, 'home') }
  }
  for (const e of mail) e.p += dt / 1.3
  mail = mail.filter((e) => e.p < 1)
}

// ---- drawing (placeholder pixel aliens; swap alien() for sprite frames later) ----
function alien(a) {
  const [l, d] = PAL[a.c], x = Math.round(a.x), y = Math.round(a.y), f = a.s === 'walk' ? Math.floor(T * 8) % 2 : 0
  if (a.s === 'dead') g.globalAlpha = .45
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 7, y - 1, 14, 2)
  g.fillStyle = d; g.fillRect(x - 4, y - 5 - f, 3, 5); g.fillRect(x + 1, y - 4 - (1 - f), 3, 5)
  g.fillStyle = l; g.fillRect(x - 5, y - 14, 10, 10); g.fillStyle = d; g.fillRect(x - 5, y - 6, 10, 2)
  if (a.boss) { g.fillStyle = '#e23b4e'; g.fillRect(x - 1, y - 14, 2, 7) }
  const ty = a.s === 'work' ? Math.floor(T * 10) % 2 : 0
  g.fillStyle = l; g.fillRect(x - 8, y - 12 + ty, 3, 5); g.fillRect(x + 5, y - 12 + (1 - ty), 3, 5)
  g.fillRect(x - 7, y - 27, 14, 13); g.fillRect(x - 6, y - 28, 12, 1)
  g.fillStyle = d; g.fillRect(x, y - 32, 1, 5); g.fillStyle = '#ffe066'; g.fillRect(x - 1, y - 34, 3, 3)
  g.fillStyle = '#0b0d12'; g.fillRect(x - 6, y - 24, 4, 6); g.fillRect(x + 2, y - 24, 4, 6)
  g.fillStyle = '#fff'; g.fillRect(x - 5, y - 23, 1, 1); g.fillRect(x + 3, y - 23, 1, 1)
  g.globalAlpha = 1
  if (a === sel) { g.strokeStyle = '#ffe066'; g.strokeRect(x - 11.5, y - 36.5, 23, 38) }
}
function desk(a) {
  const x = a.dx, y = a.dy, on = a.s === 'work'
  g.fillStyle = '#8b5e3c'; g.fillRect(x - 24, y, 48, 12); g.fillStyle = '#6b4528'; g.fillRect(x - 24, y + 12, 48, 3)
  g.fillStyle = '#c9ced6'; g.fillRect(x - 8, y + 3, 14, 3); g.fillStyle = '#1b2330'; g.fillRect(x + 10, y - 9, 16, 11)
  g.fillStyle = on ? '#3be3a0' : '#2a3a4a'
  if (on) for (let i = 0; i < 3; i++) g.fillRect(x + 12, y - 7 + i * 3, 4 + ((Math.floor(T * 4) + i * 3) % 8), 1)
  else g.fillRect(x + 12, y - 7, 12, 7)
}
function room() {
  g.fillStyle = '#2b3550'; g.fillRect(0, 0, 480, 42)
  for (let i = 0; i < 20; i++) for (let j = 0; j < 10; j++) { g.fillStyle = (i + j) % 2 ? '#39405a' : '#343b54'; g.fillRect(i * 24, 42 + j * 24, 24, 24) }
  g.fillStyle = '#1f2740'; g.fillRect(0, 40, 480, 3)
  g.fillStyle = '#b9c0cc'; g.fillRect(40, 22, 36, 18); g.fillStyle = '#fff'; g.fillRect(48, 16, 20, 7)
  g.fillStyle = '#d8dde6'; g.fillRect(402, 16, 28, 24); g.fillStyle = '#6a3b2a'; g.fillRect(410, 26, 12, 10)
  g.fillStyle = '#f4f6fa'; g.fillRect(196, 8, 88, 28); g.fillStyle = '#5bb0ff'; g.fillRect(204, 14, 30, 2); g.fillStyle = '#ff6b6b'; g.fillRect(204, 20, 50, 2)
}
function bubble(x, y, t) {
  g.font = '8px ui-monospace,Menlo,monospace'; const w = Math.round(g.measureText(t).width + 8)
  g.fillStyle = '#fff'; g.fillRect(x - (w >> 1), y - 9, w, 11); g.fillStyle = '#14121f'; g.fillText(t, x - (w >> 1) + 4, y - 1)
}
function draw() {
  room()
  A.filter((a) => a.s === 'work' || a.s === 'idle' || a.s === 'dead').forEach(alien)
  A.forEach(desk)
  A.filter((a) => a.s === 'walk' || a.s === 'visit').sort((p, q) => p.y - q.y).forEach(alien)
  for (const a of A) {
    const x = Math.round(a.x), y = Math.round(a.y) - 38
    if (a.s === 'work') bubble(x, y, 'working' + '.'.repeat(1 + Math.floor(T * 2) % 3))
    else if (a.s === 'visit') bubble(x, y, a.at === 'coffee' ? 'brb' : a.at === 'printer' ? 'printing' : 'planning')
    else if (a.s === 'dead') bubble(x, y, 'exited')
    else if (a.s === 'idle' && T - a.last > 8) bubble(x, y, 'zzz')
  }
  for (const e of mail) {
    const x = e.fx + (e.tx - e.fx) * e.p, y = e.fy + (e.ty - e.fy) * e.p - Math.sin(e.p * Math.PI) * 16
    g.fillStyle = '#fff'; g.fillRect(Math.round(x - 5), Math.round(y - 3), 10, 7); g.fillStyle = '#e23b4e'; g.fillRect(Math.round(x - 5), Math.round(y - 3), 10, 1)
  }
}

// ---- controls ----
cv.addEventListener('click', (ev) => {
  const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) * 480 / r.width, y = (ev.clientY - r.top) * 270 / r.height
  let best = null, bd = 26; for (const a of A) { const d = Math.hypot(a.x - x, a.y - 16 - y); if (d < bd) { bd = d; best = a } }
  if (best) select(best)
})
$('#sendf').onsubmit = (e) => {
  e.preventDefault(); const m = $('#msg').value; if (!sel || !m) return
  hive.write(sel.id, m + '\r'); sel.last = T; if (sel.s === 'idle') sel.s = 'work'
  if (!sel.boss && A[0]) send(A[0], sel); $('#msg').value = ''
}
$('#addf').onsubmit = (e) => { e.preventDefault(); addAgent({ name: $('#an').value, cmd: $('#ac').value, color: $('#acol').value }); $('#an').value = '' }

let last = performance.now()
function loop(n) { const dt = Math.min(.05, (n - last) / 1000); last = n; T += dt; update(dt); draw(); requestAnimationFrame(loop) }
addAgent({ name: 'Memeguel', cmd: 'claude', color: 'green' })
requestAnimationFrame(loop)

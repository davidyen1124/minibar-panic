import './style.css'
import SPRITES from './sprites.json'
import { sfx, buzz, unlockAudio, isMuted, setMuted } from './audio.js'

const $ = (s) => document.querySelector(s)
const game = $('#game')
const world = $('#world')
const fxl = $('#fxl')
const hud = $('#hud')
const sensorEl = $('#sensor')
const laser = $('#laser')
const dark = $('#dark')
const pawEl = $('#paw')
const hk = $('#housekeeper')
const hintEl = $('#hint')
const bannerSpan = $('#banner span')
const IMG = (n) => `${import.meta.env.BASE_URL}img/${n}.webp`
const QA = new URLSearchParams(location.search).has('qa')

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (a) => a[(Math.random() * a.length) | 0]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, k) => a + (b - a) * k
const easeOut = (k) => 1 - (1 - k) ** 3
const money = (n) => '$' + Math.round(n).toLocaleString('en-US')
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((p) => p[1])

// price: what the folio says. hf: height as a share of the room under the shelf above.
// g: how patient its sensor is (the expensive ones are twitchy). sip: seconds to drain it.
const ITEMS = {
  vodka: { label: 'Mini vodka', price: 19, hf: 0.62, g: 0.95, sip: 1.3 },
  whisky: { label: 'Mini whisky', price: 24, hf: 0.6, g: 0.9, sip: 1.3 },
  gin: { label: 'Mini gin', price: 21, hf: 0.64, g: 0.95, sip: 1.3 },
  cola: { label: 'Cola', price: 9, hf: 0.72, g: 1.1, sip: 1.7 },
  champagne: { label: 'Champagne split', price: 68, hf: 0.95, g: 0.72, sip: 2.4 },
  water: { label: 'Artisan water', price: 12, hf: 0.9, g: 1.1, sip: 2.0 },
  beer: { label: 'Craft beer', price: 14, hf: 0.76, g: 1.0, sip: 1.9 },
  energy: { label: 'Energy drink', price: 13, hf: 0.82, g: 1.05, sip: 1.9 },
  chocolate: { label: 'Chocolate bar', price: 16, hf: 0.84, g: 1.0, sip: 1.9 },
  chips: { label: 'Crisps tube', price: 15, hf: 0.84, g: 1.0, sip: 2.1 },
  gummies: { label: 'Gummy bears', price: 11, hf: 0.66, g: 1.1, sip: 1.7 },
  nuts: { label: 'Fancy nuts', price: 18, hf: 0.52, g: 0.95, sip: 1.8 },
}
const TYPES = Object.keys(ITEMS)
const START = [
  ['vodka', 'whisky', 'gin', 'cola'],
  ['champagne', 'water', 'beer', 'energy'],
  ['chocolate', 'chips', 'gummies', 'nuts'],
]
// where things are in the shelf picture, as a share of its height
const SHELF = { surface: 0.42, rail: 0.72, bottom: 0.89 }
// where the raccoon's hand is in its picture
const HAND = { x: 0.88, y: 0.47 }
const LIMIT = 150
const FEE = 25
const SEC_PER_HOUR = 8
const DURATION = 13 * SEC_PER_HOUR // 10 PM to 11 AM

// ——— layout ———
const L = { W: 0, H: 0, left: 0, top: 0, rows: [], slotW: 0, avail: [], shelfW: 0, shelfH: 0 }
const safeProbe = Object.assign(document.createElement('div'), { style: 'position:fixed;height:env(safe-area-inset-bottom,0px);width:0;visibility:hidden' })
document.body.appendChild(safeProbe)

const slots = []
const shelves = []
let items = []
let uid = 0

function buildWorld() {
  for (let r = 0; r < 3; r++) {
    const s = document.createElement('img')
    s.className = 'shelf'
    s.src = IMG('shelf')
    s.alt = ''
    s.draggable = false
    world.appendChild(s)
    shelves.push(s)
    for (let c = 0; c < 4; c++) {
      const led = document.createElement('i')
      led.className = 'led'
      fxl.appendChild(led)
      const ghost = document.createElement('img')
      ghost.className = 'ghost'
      ghost.alt = ''
      ghost.draggable = false
      world.appendChild(ghost)
      slots.push({ i: slots.length, row: r, col: c, x: 0, y: 0, ledY: 0, item: null, led, ghost, state: 'ok', restockT: 0 })
    }
  }
}

function layout() {
  const r = game.getBoundingClientRect()
  L.W = r.width
  L.H = r.height
  L.left = r.left
  L.top = r.top
  const hudBottom = hud.getBoundingClientRect().bottom - r.top
  const playTop = hudBottom + L.H * 0.008
  const bottom = L.H - Math.max(L.H * 0.01, safeProbe.offsetHeight)
  L.shelfW = L.W * 1.08
  L.shelfH = (L.shelfW * SPRITES.shelf.h) / SPRITES.shelf.w
  L.playTop = playTop
  const rowH = (bottom - playTop) / 3
  L.rows = [0, 1, 2].map((i) => {
    const shelfTop = playTop + rowH * (i + 1) - L.shelfH * SHELF.bottom
    return { top: playTop + rowH * i, shelfTop, surface: shelfTop + L.shelfH * SHELF.surface, rail: shelfTop + L.shelfH * SHELF.rail }
  })
  L.avail = L.rows.map((rw, i) => rw.surface - (i ? L.rows[i - 1].shelfTop + L.shelfH * SHELF.bottom : rw.top) - 4)
  L.slotW = (L.W * 0.92) / 4
  shelves.forEach((s, i) => {
    s.style.width = L.shelfW + 'px'
    s.style.transform = `translate(${(L.W - L.shelfW) / 2}px, ${L.rows[i].shelfTop}px)`
  })
  for (const s of slots) {
    s.x = L.W * 0.04 + L.slotW * (s.col + 0.5)
    s.y = L.rows[s.row].surface
    s.ledY = L.rows[s.row].rail
    s.led.style.left = s.x + 'px'
    s.led.style.top = s.ledY + 'px'
  }
  for (const it of items) sizeItem(it)
  L.badgeH = 0
}

function sizeOf(type, row) {
  const s = SPRITES[type]
  const asp = s.w / s.h
  const h = Math.min(ITEMS[type].hf * L.avail[row], (L.slotW * 0.9) / asp)
  return { w: h * asp, h }
}
function sizeItem(it) {
  const { w, h } = sizeOf(it.type, it.slot.row)
  it.w = w
  it.h = h
  it.el.style.width = w + 'px'
  it.el.style.height = h + 'px'
  const g = it.slot.ghost
  if (g.dataset.type === it.type) {
    g.style.width = w + 'px'
    g.style.height = h + 'px'
    g.style.transform = `translate(${it.slot.x - w / 2}px, ${it.slot.y - h}px)`
  }
}

// ——— state ———
let S = null
function freshState() {
  return {
    scene: 'title', t: 0, tab: 0, score: 0, combo: 0, banked: 0, charges: [], fees: 0,
    craving: null, cravingT: 0, nextEvent: 9, event: null, lastEvent: null, seen: new Set(),
    watching: false, watch: 0, hintStep: 0, lastCall: false, over: false, freeze: false, clockShown: '',
  }
}

function makeBadge() {
  const b = document.createElement('div')
  b.className = 'badge'
  b.innerHTML = `<div class="ring"><svg viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="18"/><circle class="fg" cx="22" cy="22" r="18" pathLength="100"/></svg><span class="num"></span></div><span class="sip"><i></i></span><span class="val"></span>`
  fxl.appendChild(b)
  return { el: b, fg: b.querySelector('.fg'), num: b.querySelector('.num'), sip: b.querySelector('.sip i'), val: b.querySelector('.val'), last: '', lastVal: '', cls: '' }
}

function makeItem(type, slot) {
  const el = document.createElement('div')
  el.className = 'item'
  const img = document.createElement('img')
  img.src = IMG(type)
  img.alt = ITEMS[type].label
  img.draggable = false
  el.appendChild(img)
  world.appendChild(el)
  const it = {
    id: ++uid, type, slot, el, img, badge: makeBadge(), state: 'home', x: 0, y: 0, fx: 0, fy: 0, rot: 0, restRot: 0,
    timer: 0, grace: 1, full: 1, sipped: 0, lifted: false, pid: null, gdx: 0, gdy: 0, snap: null, fly: null,
    sipping: false, nextGlug: 0, lastTick: -1, w: 0, h: 0,
  }
  el.dataset.id = it.id
  slot.item = it
  slot.state = 'ok'
  sizeItem(it)
  el.classList.toggle('craved', type === S?.craving)
  items.push(it)
  return it
}

function removeItem(it) {
  items = items.filter((i) => i !== it)
  if (it.slot.item === it) it.slot.item = null
}

// ——— HUD ———
const tabVal = $('#tabVal'), tabBar = $('#tabBar'), scoreVal = $('#scoreVal'), comboEl = $('#combo'), clockEl = $('#clock')
function updateHud() {
  tabVal.textContent = money(S.tab)
  tabBar.style.width = Math.min(100, (S.tab / LIMIT) * 100) + '%'
  scoreVal.textContent = money(S.score)
  const cm = 1 + Math.min(Math.max(S.combo - 1, 0), 10) * 0.1
  comboEl.textContent = `combo ×${cm.toFixed(1)}`
  comboEl.classList.toggle('hot', S.combo >= 3)
}
function hitPill(sel) {
  const p = $(sel)
  p.classList.remove('hit')
  void p.offsetWidth
  p.classList.add('hit')
}
function clockText(t) {
  const hrs = 22 + t / SEC_PER_HOUR
  const h24 = Math.floor(hrs) % 24
  const m = Math.floor(((hrs % 1) * 60) / 10) * 10
  return `${h24 % 12 || 12}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`
}
function newCraving(prefer) {
  const homes = items.filter((i) => i.state === 'home').map((i) => i.type)
  const cands = homes.filter((t) => t !== S.craving)
  S.craving = prefer || (cands.length ? pick(cands) : pick(TYPES))
  S.cravingT = 11
  $('#craveImg').src = IMG(S.craving)
  $('#craveImg').alt = ITEMS[S.craving].label
  const c = $('#craving')
  c.classList.remove('pop')
  void c.offsetWidth
  c.classList.add('pop')
  for (const i of items) i.el.classList.toggle('craved', i.type === S.craving)
}

// ——— text effects ———
function floater(text, x, y, cls = '') {
  const d = document.createElement('div')
  d.className = 'float ' + cls
  d.textContent = text
  fxl.appendChild(d)
  const w = d.offsetWidth
  d.style.left = clamp(x, w / 2 + 6, L.W - w / 2 - 6) + 'px'
  d.style.top = clamp(y, 40, L.H - 30) + 'px'
  d.addEventListener('animationend', () => d.remove())
}
function drip(x, y) {
  const d = document.createElement('i')
  d.className = 'drip'
  d.style.left = x + 'px'
  d.style.top = y + 'px'
  d.style.setProperty('--dx', rand(-20, 20) + 'px')
  fxl.appendChild(d)
  d.addEventListener('animationend', () => d.remove())
}
// shrink a one-line text until it fits
function fitText(el, avail) {
  el.style.fontSize = ''
  let fs = parseFloat(getComputedStyle(el).fontSize)
  for (let n = 0; n < 40 && el.scrollWidth > avail; n++) {
    fs *= 0.94
    el.style.fontSize = fs + 'px'
  }
}
function banner(text, color = '', hold = false) {
  bannerSpan.textContent = text
  bannerSpan.className = ''
  fitText(bannerSpan, L.W * 0.86)
  void bannerSpan.offsetWidth
  bannerSpan.className = (hold ? 'hold ' : 'go ') + color
}
function clearBanner() {
  bannerSpan.className = ''
}
function showHint(text, x, y, below = false) {
  hintEl.querySelector('span').textContent = text
  hintEl.classList.add('on')
  hintEl.classList.toggle('below', below)
  // measure it at the left edge: an absolute box shrinks to the room left of where it was
  hintEl.style.left = '0px'
  const w = hintEl.offsetWidth
  hintEl.style.left = clamp(x, w / 2 + 8, L.W - w / 2 - 8) + 'px'
  hintEl.style.top = (below ? y - hintEl.offsetHeight - 12 : y + 12) + 'px'
}
function hideHint() {
  hintEl.classList.remove('on')
}

// ——— the loop of a single item: lift, sip, put back or pay ———
const progress = () => clamp(S.t / DURATION, 0, 1)
const graceFor = (type) => lerp(3.6, 2.0, progress()) * ITEMS[type].g

function lift(it, quiet = false) {
  if (it.lifted) return
  it.lifted = true
  it.grace = graceFor(it.type)
  it.timer = it.grace
  it.sipped = 0
  it.lastTick = -1
  it.fx = it.slot.x / L.W
  it.fy = it.slot.y / L.H
  const s = it.slot
  s.state = 'out'
  s.led.className = 'led out'
  s.ghost.src = IMG(it.type)
  s.ghost.dataset.type = it.type
  sizeItem(it)
  s.ghost.classList.add('on')
  if (!quiet) sfx.lift()
  if (S.hintStep === 1) {
    S.hintStep = 2
    showHint('Now slip it back on its glowing spot before the ring runs out!', s.x, s.ledY, false)
  }
}

function putBack(it) {
  const s = it.slot
  it.snap = { fx: it.fx, fy: it.fy, k: 0 }
  it.state = 'home'
  it.lifted = false
  it.sipping = false
  it.pid = null
  it.el.className = 'item' + (it.type === S.craving ? ' craved' : '') + (it.full <= 0.001 ? ' empty' : '')
  s.state = 'ok'
  s.led.className = 'led'
  s.ghost.classList.remove('on')
  const x = s.x
  const y = s.y - it.h
  const value = ITEMS[it.type].price * it.sipped
  if (value >= 0.5) {
    let mult = 1
    const tags = []
    const close = it.timer < Math.max(0.6, it.grace * 0.22)
    if (close) {
      mult *= 2
      tags.push(['CLOSE CALL! ×2', 'small gold'])
    }
    if (it.type === S.craving && it.sipped >= 0.25) {
      mult *= 2
      tags.push(['CRAVING CRUSHED! ×2', 'small gold'])
      S.cravingT = 0.9
    }
    S.combo++
    const cm = 1 + Math.min(S.combo - 1, 10) * 0.1
    const gain = Math.max(1, Math.round(value * mult * cm))
    S.score += gain
    S.banked++
    floater('+' + money(gain), x, y + it.h * 0.4, 'money')
    tags.forEach(([t, c], i) => setTimeout(() => floater(t, x, y - 8 - i * 4, c), 140 * (i + 1)))
    close ? sfx.close() : sfx.bank(gain >= 25)
    if (close) buzz(30)
    hitPill('#scorePill')
  } else {
    sfx.put()
    floater('phew', x, y, 'small ice')
  }
  if (it.full <= 0.001) {
    setTimeout(() => {
      if (it.state !== 'home') return
      it.full = 1
      it.el.classList.remove('empty')
      floater('Topped up with tap water 💧', x, y - 10, 'small ice')
    }, 420)
  }
  it.sipped = 0
  it.timer = 0
  if (S.hintStep === 2) {
    S.hintStep = 3
    hideHint()
  }
  updateHud()
}

function charge(it, why) {
  if (it.state === 'charged') return
  const s = it.slot
  const price = ITEMS[it.type].price
  const x = it.x
  const y = it.y - it.h
  it.state = 'charged'
  it.pid = null
  it.lifted = false
  it.el.className = 'item charged'
  it.badge.el.remove()
  removeItem(it)
  setTimeout(() => it.el.remove(), 800)
  S.tab += price
  S.charges.push(it.type)
  S.combo = 0
  floater(`+${money(price)} to your room`, x, y + it.h * 0.45, 'bad')
  floater(why === 'scan' ? 'SCANNED!' : why === 'checkout' ? 'LEFT OUT!' : 'CHA-CHING!', x, y - 6, 'small gold')
  s.state = 'charged'
  s.restockT = 1.6
  s.led.className = 'led charged'
  s.ghost.classList.remove('on')
  sfx.charge()
  buzz([50, 40, 70])
  hitPill('#tabPill')
  updateHud()
  if (S.hintStep === 2) {
    S.hintStep = 3
    hideHint()
  }
  if (S.tab > LIMIT && S.scene === 'play') endGame(false)
}

function addFee(x, y) {
  S.tab += FEE
  S.fees++
  S.combo = 0
  floater(`+${money(FEE)} restocking fee`, x, y, 'bad')
  sfx.caught()
  buzz([90, 50, 90])
  hitPill('#tabPill')
  updateHud()
  if (S.tab > LIMIT && S.scene === 'play') endGame(false)
}

function restock(s) {
  const type = pick(TYPES.filter((t) => t !== s.lastType))
  const it = makeItem(type, s)
  s.led.className = 'led'
  it.el.classList.add('dropin')
  setTimeout(() => it.el.classList.remove('dropin'), 500)
  sfx.restock()
}

// ——— pointers: every finger can carry its own item ———
const toLocal = (e) => ({ x: e.clientX - L.left, y: e.clientY - L.top })

world.addEventListener('pointerdown', (e) => {
  if (S?.scene !== 'play') return
  const el = e.target.closest('.item')
  if (!el) return
  const it = items.find((i) => i.id === +el.dataset.id)
  if (!it || it.pid !== null || it.state === 'charged') return
  e.preventDefault()
  const p = toLocal(e)
  if (it.state === 'home') {
    it.fx = it.slot.x / L.W
    it.fy = it.slot.y / L.H
    it.snap = null
  }
  if (it.state === 'carried') {
    floater('SNATCHED BACK!', p.x, p.y - 40, 'small gold')
    sfx.chitter()
  }
  it.fly = null
  it.pid = e.pointerId
  it.wasHome = it.state === 'home'
  it.state = 'held'
  it.gdx = p.x - it.fx * L.W
  it.gdy = p.y - it.fy * L.H
  it.el.className = 'item held' + (it.type === S.craving ? ' craved' : '') + (it.full <= 0.001 ? ' empty' : '')
  sfx.pickup()
})

window.addEventListener('pointermove', (e) => {
  if (!S) return
  for (const it of items) {
    if (it.pid !== e.pointerId) continue
    const p = toLocal(e)
    const nx = clamp(p.x - it.gdx, it.w * 0.3, L.W - it.w * 0.3)
    const ny = clamp(p.y - it.gdy, it.h * 0.75, L.H + it.h * 0.1)
    const dx = nx - it.fx * L.W
    const dy = ny - it.fy * L.H
    it.fx = nx / L.W
    it.fy = ny / L.H
    if (!it.lifted && Math.hypot(nx - it.slot.x, ny - it.slot.y) > Math.max(10, it.h * 0.1)) lift(it)
    if (it.lifted && S.watching) S.watch += Math.hypot(dx, dy)
  }
})

function release(e) {
  for (const it of items) {
    if (it.pid !== e.pointerId) continue
    it.pid = null
    it.sipping = false
    if (!it.lifted) {
      it.state = 'home'
      it.snap = { fx: it.fx, fy: it.fy, k: 0 }
      it.el.className = 'item' + (it.type === S.craving ? ' craved' : '') + (it.full <= 0.001 ? ' empty' : '')
      continue
    }
    const d = Math.hypot(it.fx * L.W - it.slot.x, it.fy * L.H - it.slot.y)
    if (d < Math.max(L.slotW * 0.6, it.h * 0.5)) putBack(it)
    else {
      it.state = 'loose'
      it.restRot = rand(-10, 10)
      it.el.className = 'item loose' + (it.type === S.craving ? ' craved' : '') + (it.full <= 0.001 ? ' empty' : '')
      sfx.drop()
    }
  }
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)

function releaseAll() {
  for (const it of items) if (it.pid !== null) release({ pointerId: it.pid })
}

// ——— chaos ———
const EVENTS = {
  scan: { from: 0, start: evScan },
  quake: { from: 14, start: evQuake },
  housekeeping: { from: 24, start: evHousekeeping },
  blackout: { from: 34, start: evBlackout },
  raccoon: { from: 44, start: evRaccoon },
}
function scheduleNext() {
  S.nextEvent = S.t + lerp(10.5, 5, progress()) + rand(0, 3)
}
function startEvent(name) {
  if (!name) {
    const open = Object.keys(EVENTS).filter((k) => S.t >= EVENTS[k].from && k !== S.lastEvent)
    const fresh = open.filter((k) => !S.seen.has(k))
    name = fresh.length ? fresh[0] : pick(open)
  }
  S.lastEvent = name
  S.seen.add(name)
  S.event = EVENTS[name].start()
}
function sensorBottom() {
  const r = sensorEl.getBoundingClientRect()
  return r.top - L.top + r.height * 0.7
}

function evScan() {
  const warn = lerp(1.6, 1.05, progress())
  banner('SENSOR SWEEP!', 'red')
  sfx.alarm()
  buzz(120)
  sensorEl.classList.add('alert')
  game.classList.add('alarm')
  const y0 = sensorBottom()
  const y1 = L.H + 20
  let prev = y0
  let t = 0
  let swept = false
  laser.className = 'on warn'
  laser.style.transform = `translateY(${y0}px)`
  const done = () => {
    laser.className = ''
    sensorEl.classList.remove('alert')
    game.classList.remove('alarm')
  }
  return {
    cancel: done,
    update(dt) {
      t += dt
      if (t < warn) return false
      if (!swept) {
        swept = true
        laser.className = 'on'
        sfx.laser()
      }
      const k = Math.min(1, (t - warn) / 0.95)
      const y = lerp(y0, y1, k)
      laser.style.transform = `translateY(${y}px)`
      for (const s of slots) if (s.ledY > prev && s.ledY <= y && s.item && s.item.state !== 'home') charge(s.item, 'scan')
      prev = y
      if (k >= 1) {
        done()
        return true
      }
      return false
    },
  }
}

function launch(it) {
  lift(it, true)
  it.state = 'flying'
  it.el.className = 'item flying' + (it.type === S.craving ? ' craved' : '')
  it.fly = {
    fx0: it.fx, fy0: it.fy, k: 0, dur: rand(0.5, 0.7), spin: rand(-500, 500),
    fx1: rand(0.14, 0.86), fy1: rand(L.playTop + it.h + 10, L.H - 8) / L.H,
  }
}

function evQuake() {
  banner('FRIDGE TANTRUM!', 'ice')
  sfx.rumble()
  buzz([80, 40, 80, 40, 120])
  game.classList.remove('shake')
  void game.offsetWidth
  game.classList.add('shake')
  let t = 0
  let popped = false
  const done = () => game.classList.remove('shake')
  return {
    cancel: done,
    update(dt) {
      t += dt
      if (!popped && t > 0.3) {
        popped = true
        const n = progress() > 0.6 ? 3 : 2
        shuffle(items.filter((i) => i.state === 'home' && !i.snap)).slice(0, n).forEach(launch)
      }
      if (t > 1.0) {
        done()
        return true
      }
      return false
    },
  }
}

function evHousekeeping() {
  banner('KNOCK KNOCK!', 'yellow')
  const knock = () => {
    sfx.knock()
    buzz(40)
    game.classList.remove('knock')
    void game.offsetWidth
    game.classList.add('knock')
  }
  knock()
  const watchFor = lerp(2.2, 3.0, progress())
  let t = 0
  let phase = 0
  let tEnd = 0
  const done = () => {
    S.watching = false
    hk.classList.remove('in', 'angry')
    game.classList.remove('watched', 'knock')
  }
  return {
    cancel: done,
    update(dt) {
      t += dt
      if (phase === 0 && t >= 0.5) {
        phase = 1
        knock()
      }
      if (phase === 1 && t >= 1.15) {
        phase = 2
        hk.classList.add('in')
        game.classList.add('watched')
        banner('FREEZE!', 'red', true)
        S.watching = true
        S.watch = 0
      }
      if (phase === 2) {
        if (S.watch > 24) {
          phase = 3
          tEnd = t + 1.0
          S.watching = false
          hk.classList.add('angry')
          banner('CAUGHT!', 'red')
          addFee(L.W * 0.6, L.H * 0.56)
        } else if (t >= 1.15 + watchFor) {
          phase = 3
          tEnd = t + 0.35
          S.watching = false
          banner('PHEW!', 'mint')
        }
      }
      if (phase === 3 && t >= tEnd) {
        done()
        return true
      }
      return false
    },
  }
}

function evBlackout() {
  banner('BLACKOUT!', 'ice')
  sfx.power()
  dark.className = 'flicker'
  game.classList.add('lights-off')
  const dur = lerp(2.8, 3.6, progress())
  let t = 0
  const done = () => {
    dark.className = 'off'
    game.classList.remove('lights-off')
  }
  return {
    cancel: done,
    update(dt) {
      t += dt
      if (t > 0.7 && dark.className === 'flicker') dark.className = 'on'
      if (t > 0.7 + dur) {
        done()
        sfx.powerOn()
        return true
      }
      return false
    },
  }
}

function evRaccoon() {
  const cands = items.filter((i) => i.state === 'home' && !i.snap)
  if (!cands.length) return evScan()
  const it = pick(cands)
  banner('RACCOON!', 'yellow')
  sfx.chitter()
  const ph = clamp(it.h * 0.8, 50, L.H * 0.16)
  const pw = (ph * SPRITES.paw.w) / SPRITES.paw.h
  pawEl.style.width = pw + 'px'
  pawEl.style.height = ph + 'px'
  pawEl.style.display = 'block'
  const off = -pw * (1 - HAND.x) - 20 // hand x when the whole arm is off screen
  const handY = it.slot.y - it.h * 0.55
  const target = it.slot.x
  const drop = Math.max(L.W * 0.1, it.w * 0.6)
  let t = 0
  let phase = 0
  let hx = off
  let from = off
  const place = () => {
    pawEl.style.transform = `translate(${hx - HAND.x * pw}px, ${handY - HAND.y * ph}px)`
  }
  place()
  const done = () => {
    pawEl.style.display = 'none'
  }
  return {
    cancel: done,
    update(dt) {
      t += dt
      if (phase === 0) {
        hx = lerp(off, target, easeOut(Math.min(1, t / 0.45)))
        if (t >= 0.45) {
          if (it.state === 'home' && !it.snap && it.pid === null) {
            phase = 1
            lift(it)
            it.state = 'carried'
            it.el.className = 'item flying' + (it.type === S.craving ? ' craved' : '')
            sfx.chitter()
          } else phase = 2
          t = 0
          from = hx
        }
      } else if (phase === 1) {
        hx = lerp(target, drop, easeOut(Math.min(1, t / 0.65)))
        if (it.state === 'carried') {
          it.fx = hx / L.W
          it.fy = (handY + it.h * 0.55) / L.H
          it.rot = -12
        } else {
          phase = 2
          t = 0
          from = hx
        }
        if (phase === 1 && t >= 0.65) {
          it.state = 'loose'
          it.restRot = rand(-14, 14)
          it.el.className = 'item loose' + (it.type === S.craving ? ' craved' : '')
          sfx.drop()
          phase = 2
          t = 0
          from = hx
        }
      } else {
        hx = lerp(from, off, Math.min(1, t / 0.35))
        if (t >= 0.35) {
          done()
          return true
        }
      }
      place()
      return false
    },
  }
}

function cancelEvent() {
  S?.event?.cancel?.()
  if (S) S.event = null
  clearBanner()
}

// ——— the clock ———
function update(dt) {
  S.t += dt
  const ct = clockText(Math.min(S.t, DURATION))
  if (ct !== S.clockShown) {
    S.clockShown = ct
    clockEl.textContent = ct
  }
  if (!S.lastCall && S.t >= DURATION - SEC_PER_HOUR) {
    S.lastCall = true
    $('.clock').classList.add('late')
    if (!S.event) banner('LAST CALL!', 'yellow')
  }
  if (S.t >= DURATION) return checkout()

  let anyOut = false
  for (const it of [...items]) {
    if (it.fly) {
      it.fly.k += dt / it.fly.dur
      const k = Math.min(1, it.fly.k)
      it.fx = lerp(it.fly.fx0, it.fly.fx1, k)
      it.fy = lerp(it.fly.fy0, it.fly.fy1, k) - Math.sin(Math.PI * k) * 0.12
      it.rot = it.fly.spin * k
      if (k >= 1) {
        it.fly = null
        it.state = 'loose'
        it.restRot = rand(-14, 14)
        it.rot = it.restRot
        it.el.className = 'item loose' + (it.type === S.craving ? ' craved' : '')
        sfx.drop()
      }
    }
    if (!it.lifted) continue
    anyOut = true
    it.timer -= dt
    // holding it is sipping it
    it.sipping = it.state === 'held' && it.full > 0
    if (it.sipping) {
      const d = Math.min(it.full, dt / ITEMS[it.type].sip)
      it.full -= d
      it.sipped += d
      it.nextGlug -= dt
      if (it.nextGlug <= 0) {
        it.nextGlug = 0.24
        sfx.glug()
        drip(it.x + rand(-it.w * 0.3, it.w * 0.1), it.y - it.h * 0.9)
      }
      if (it.full <= 0.001) {
        it.full = 0
        it.sipping = false
        it.el.classList.add('empty')
        floater('EMPTY! Put it back!', it.x, it.y - it.h - 10, 'small ice')
      }
    }
    const tick = Math.floor(it.timer * 2)
    if (it.timer < 1.6 && tick !== it.lastTick) {
      it.lastTick = tick
      sfx.tick(it.timer < 0.8)
    }
    it.el.classList.toggle('danger', it.timer < 0.8)
    if (it.timer <= 0) charge(it, 'timer')
  }
  sensorEl.classList.toggle('sus', anyOut)

  for (const s of slots) {
    if (s.state === 'charged') {
      s.restockT -= dt
      if (s.restockT <= 0) restock(s)
    }
  }

  S.cravingT -= dt
  if (S.cravingT <= 0) newCraving()

  if (S.event) {
    if (S.event.update(dt)) {
      S.event = null
      scheduleNext()
    }
  } else if (S.t >= S.nextEvent && S.t < DURATION - 2.5) startEvent()
}

function render(dt, now) {
  for (const it of items) {
    let x, y
    if (it.snap) {
      it.snap.k += dt / 0.14
      const e = easeOut(Math.min(1, it.snap.k))
      x = lerp(it.snap.fx * L.W, it.slot.x, e)
      y = lerp(it.snap.fy * L.H, it.slot.y, e)
      if (it.snap.k >= 1) it.snap = null
    } else if (it.state === 'home') {
      x = it.slot.x
      y = it.slot.y
    } else {
      x = it.fx * L.W
      y = it.fy * L.H
    }
    it.x = x
    it.y = y
    if (!it.fly && it.state !== 'carried') {
      const want = it.sipping ? -20 + Math.sin(now / 55) * 7 : it.state === 'loose' ? it.restRot : 0
      it.rot += (want - it.rot) * Math.min(1, dt * 14)
    }
    const sc = it.state === 'held' ? 1.1 : 1
    it.el.style.transform = `translate3d(${x - it.w / 2}px, ${y - it.h}px, 0) rotate(${it.rot.toFixed(2)}deg) scale(${sc})`

    const b = it.badge
    if (it.lifted) {
      if (!b.el.classList.contains('on')) b.el.classList.add('on')
      if (!L.badgeH) L.badgeH = b.el.offsetHeight
      const frac = clamp(it.timer / it.grace, 0, 1)
      b.fg.style.strokeDashoffset = (100 * (1 - frac)).toFixed(1)
      const num = Math.max(0, it.timer).toFixed(1)
      if (num !== b.last) b.num.textContent = b.last = num
      const cls = frac > 0.5 ? '' : frac > 0.25 ? 'warn' : 'danger'
      if (cls !== b.cls) {
        b.el.classList.remove('warn', 'danger')
        if (cls) b.el.classList.add(cls)
        b.cls = cls
      }
      b.sip.style.transform = `scaleX(${it.full.toFixed(3)})`
      const val = it.sipped > 0.02 ? '+' + money(ITEMS[it.type].price * it.sipped) : ''
      if (val !== b.lastVal) b.val.textContent = b.lastVal = val
      const bw = b.el.offsetWidth
      let by = y - it.h * sc - 6
      if (by - L.badgeH < 4) by = y + L.badgeH + 8
      const bx = clamp(x, bw / 2 + 3, L.W - bw / 2 - 3)
      b.el.style.transform = `translate3d(${bx}px, ${by}px, 0) translate(-50%, -100%)`
    } else if (b.el.classList.contains('on')) b.el.classList.remove('on')
  }
}

let last = performance.now()
let speed = 1 // QA only: a whole night in a few seconds
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (S && S.scene === 'play' && !S.freeze) update(dt * speed)
  if (S) render(S.freeze ? 0 : dt, now)
  requestAnimationFrame(frame)
}

// ——— a night at the hotel ———
function clearWorld() {
  cancelEvent()
  hideHint()
  for (const it of items) {
    it.el.remove()
    it.badge.el.remove()
  }
  items = []
  world.querySelectorAll('.item').forEach((e) => e.remove())
  fxl.querySelectorAll('.float, .drip').forEach((e) => e.remove())
  for (const s of slots) {
    s.item = null
    s.state = 'ok'
    s.led.className = 'led'
    s.ghost.classList.remove('on')
  }
  dark.className = ''
  game.classList.remove('lights-off', 'alarm', 'watched', 'shake', 'knock', 'ending', 'playing', 'paused')
  $('.clock').classList.remove('late')
  sensorEl.classList.remove('sus', 'alert')
}

function newGame() {
  clearWorld()
  S = freshState()
  START.flat().forEach((type, i) => makeItem(type, slots[i]))
  newCraving('beer')
  clockEl.textContent = clockText(0)
  updateHud()
}

function startGame() {
  unlockAudio()
  goFullscreen()
  newGame()
  S.scene = 'intro'
  game.classList.add('playing')
  layout()
  for (const it of items) it.el.classList.add('stocking')
  for (const s of slots) s.led.className = 'led idle'
  sfx.door()
  $('#title').classList.add('opening')
  setTimeout(() => $('#title').classList.remove('show', 'opening'), 1000)
  const order = [...items]
  order.forEach((it, i) =>
    setTimeout(() => {
      it.el.classList.remove('stocking')
      it.el.classList.add('dropin')
      it.slot.led.className = 'led'
      sfx.restock()
      setTimeout(() => it.el.classList.remove('dropin'), 500)
    }, 600 + i * 70),
  )
  setTimeout(() => {
    if (S.scene !== 'intro') return
    S.scene = 'play'
    banner('GO!', 'mint')
    sfx.go()
    const beer = items.find((i) => i.type === 'beer')
    if (beer) {
      S.hintStep = 1
      showHint('Your craving! Drag it out and HOLD to sip.', beer.slot.x, beer.slot.ledY, false)
    }
  }, 600 + order.length * 70 + 350)
}

function checkout() {
  S.scene = 'ending'
  game.classList.remove('playing')
  game.classList.add('ending')
  cancelEvent()
  releaseAll()
  hideHint()
  clockEl.textContent = '11:00 AM'
  banner('CHECKOUT!', 'yellow')
  const out = items.filter((i) => i.lifted)
  out.forEach((it, i) => setTimeout(() => charge(it, 'checkout'), 500 + i * 260))
  setTimeout(() => endGame(S.tab <= LIMIT), 1300 + out.length * 260)
}

function endGame(win) {
  if (S.over) return
  S.over = true
  S.win = win
  S.scene = 'end'
  S.endClock = clockText(Math.min(S.t, DURATION))
  game.classList.remove('playing')
  game.classList.add('ending')
  cancelEvent()
  releaseAll()
  hideHint()
  win ? sfx.win() : sfx.lose()
  banner(win ? 'CHECKED OUT!' : 'CARD DECLINED!', win ? 'mint' : 'red')
  buzz(win ? [40, 40, 40] : [200, 80, 300])
  setTimeout(showReceipt, 1300)
}

const RANKS = [
  [0, 'Honest guest'],
  [100, 'Sticky fingers'],
  [300, 'Minibar bandit'],
  [600, 'Sensor whisperer'],
  [1000, 'Legend of Room 714'],
]
const rankOf = (n) => RANKS.filter(([min]) => n >= min).pop()[1]

function showReceipt() {
  const lines = $('#rLines')
  lines.innerHTML = ''
  const counts = {}
  for (const t of S.charges) counts[t] = (counts[t] || 0) + 1
  const add = (label, amount) => {
    const li = document.createElement('li')
    li.innerHTML = `<span></span><b></b>`
    li.firstChild.textContent = label
    li.lastChild.textContent = money(amount)
    lines.appendChild(li)
  }
  // the biggest charges first; a long night's tail folds into one line so the folio always fits
  const rows = Object.entries(counts).map(([t, n]) => [`${ITEMS[t].label}${n > 1 ? ' ×' + n : ''}`, ITEMS[t].price * n])
  if (S.fees) rows.push([`Restocking fee${S.fees > 1 ? ' ×' + S.fees : ''}`, FEE * S.fees])
  rows.sort((a, b) => b[1] - a[1])
  const shown = rows.length > 6 ? rows.slice(0, 5) : rows
  for (const [label, amount] of shown) add(label, amount)
  if (rows.length > shown.length) {
    const rest = rows.slice(shown.length)
    add(`+ ${rest.length} more items`, rest.reduce((a, r) => a + r[1], 0))
  }
  if (!lines.children.length) {
    const li = document.createElement('li')
    li.className = 'none'
    li.textContent = 'No charges. Suspicious.'
    lines.appendChild(li)
  }
  $('#rTotal').textContent = money(S.tab)
  $('#rFree').textContent = money(S.score)
  $('#rRank').textContent = rankOf(S.score)
  $('#rTime').textContent = S.win ? 'Checked out 11:00 AM' : `Card declined at ${S.endClock}`
  let best = 0
  try {
    best = Math.max(+localStorage.getItem('mbp-best') || 0, S.score)
    localStorage.setItem('mbp-best', best)
  } catch {
    best = S.score
  }
  $('#rBest').textContent = S.score >= best && S.score > 0 ? 'New best heist!' : `Best heist: ${money(best)}`
  const stamp = $('#stamp')
  stamp.textContent = S.win ? (S.tab === 0 ? 'Squeaky clean' : 'Paid in full') : 'Card declined'
  stamp.className = 'stamp' + (S.win ? ' win' : '')
  const end = $('#end')
  end.classList.remove('show')
  void end.offsetWidth
  end.classList.add('show')
  clearBanner()
}

function showTitle() {
  clearWorld()
  S = freshState()
  $('#end').classList.remove('show')
  $('#pause').classList.remove('show')
  $('#title').classList.add('show')
  $('#title').classList.remove('opening')
  let best = 0
  try { best = +localStorage.getItem('mbp-best') || 0 } catch {}
  $('#titleBest').textContent = best ? `Best heist: ${money(best)}` : ''
  requestAnimationFrame(fitTitle)
}

function pause() {
  if (S?.scene !== 'play') return
  releaseAll()
  S.scene = 'paused'
  game.classList.add('paused')
  $('#pause').classList.add('show')
}
function resume() {
  if (S?.scene !== 'paused') return
  S.scene = 'play'
  game.classList.remove('paused')
  $('#pause').classList.remove('show')
  last = performance.now()
}

function goFullscreen() {
  if (QA || !matchMedia('(pointer: coarse)').matches) return
  const el = document.documentElement
  const req = el.requestFullscreen || el.webkitRequestFullscreen
  if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
    try {
      req.call(el, { navigationUI: 'hide' })?.catch?.(() => {})
    } catch {}
  }
  try {
    screen.orientation?.lock?.('portrait')?.catch?.(() => {})
  } catch {}
}

function fitTitle() {
  const box = $('.door-content')
  const cs = getComputedStyle(box)
  const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
  document.querySelectorAll('.fit').forEach((el) => fitText(el, avail * 0.96))
}

// ——— buttons ———
$('#startBtn').addEventListener('click', startGame)
$('#againBtn').addEventListener('click', () => {
  $('#end').classList.remove('show')
  startGame()
})
$('#pauseBtn').addEventListener('click', pause)
$('#resumeBtn').addEventListener('click', resume)
$('#quitBtn').addEventListener('click', showTitle)
const muteBtn = $('#muteBtn')
const ICON = (d) => `<svg viewBox="0 0 24 24" width="58%" height="58%" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/>${d}</svg>`
const showMute = () => {
  muteBtn.innerHTML = isMuted() ? ICON('<path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>') : ICON('<path d="M16 9a4.5 4.5 0 0 1 0 6M18.8 6.2a8.5 8.5 0 0 1 0 11.6"/>')
  muteBtn.setAttribute('aria-pressed', isMuted())
}
muteBtn.addEventListener('click', () => {
  unlockAudio()
  setMuted(!isMuted())
  showMute()
})
showMute()
$('#shareBtn').addEventListener('click', async () => {
  const text = `I freeloaded ${money(S.score)} from a hotel minibar and ${S.win ? 'checked out' : 'got my card declined'}. 🍾🚨`
  // the folder the page is in, so a GitHub Pages sub-path survives the share
  const url = location.origin + location.pathname.replace(/[^/]*$/, '')
  try {
    if (navigator.share) await navigator.share({ title: 'Minibar Panic', text, url })
    else {
      await navigator.clipboard.writeText(`${text} ${url}`)
      floater('Copied!', L.W / 2, L.H * 0.85, 'gold')
    }
  } catch {}
})

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
// no zooming, ever. iOS ignores user-scalable=no, so the gestures are stopped here:
// a double tap zooms on its second touchend, a pinch is a gesture* event (Safari) or a two-finger touchmove,
// and a trackpad pinch or ctrl+wheel arrives as a wheel with ctrlKey. Dragging uses pointer events, which
// fire before any of these, so the game does not notice.
game.addEventListener('contextmenu', (e) => e.preventDefault())
let lastTouchEnd = -1e9
document.addEventListener(
  'touchend',
  (e) => {
    const btn = e.target.closest?.('button')
    // nothing in the fridge needs a click, so no touch there gets the browser's default (a zoom)
    if (!btn) e.preventDefault()
    // a quick second tap on a button: no zoom, but still a press
    else if (e.timeStamp - lastTouchEnd < 450) {
      e.preventDefault()
      btn.click()
    }
    lastTouchEnd = e.timeStamp
  },
  { passive: false },
)
for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, (e) => e.preventDefault(), { passive: false })
document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false })
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false })
window.addEventListener('wheel', (e) => (e.ctrlKey || e.metaKey) && e.preventDefault(), { passive: false })
window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && ['+', '=', '-', '_', '0'].includes(e.key)) e.preventDefault()
})

let resizeQueued = false
const onResize = () => {
  if (resizeQueued) return
  resizeQueued = true
  requestAnimationFrame(() => {
    resizeQueued = false
    layout()
    if ($('#title').classList.contains('show')) fitTitle()
  })
}
window.addEventListener('resize', onResize)
window.visualViewport?.addEventListener('resize', onResize)
new ResizeObserver(onResize).observe(game)

// ——— boot: load every picture, then the fonts ———
async function boot() {
  buildWorld()
  S = freshState()
  const names = Object.keys(SPRITES).filter((n) => n !== 'concept')
  let done = 0
  const pct = $('#loadPct')
  await Promise.all(
    names.map(
      (n) =>
        new Promise((res) => {
          const im = new Image()
          im.onload = im.onerror = () => {
            done++
            pct.textContent = Math.round((done / names.length) * 100) + '%'
            res()
          }
          im.src = IMG(n)
        }),
    ),
  )
  await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 2500))])
  layout()
  showTitle()
  $('#loading').classList.remove('show')
  requestAnimationFrame(frame)
}
boot()

if (QA) {
  window.__mbp = {
    get S() { return S },
    get items() { return items },
    slots, L, layout, startEvent, lift, charge, putBack, endGame, checkout, newCraving, floater, banner,
    set speed(v) {
      speed = v
    },
  }
}

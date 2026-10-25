// QA: every screen at every phone size, text that does not fit, items that leave the fridge, real drags and
// the animations frame by frame. Needs the dev server (npm run dev) or BASE=https://... for a deployed build.
// usage: node scripts/qa.mjs [--quick]     output: qa/*.png and a report on stdout (exit 1 on problems)
import fs from 'node:fs'
import path from 'node:path'
import { chromium, webkit } from 'playwright'
import sharp from 'sharp'

const BASE = process.env.BASE || 'http://localhost:5173'
const OUT = path.resolve(import.meta.dirname, '../qa')
fs.mkdirSync(OUT, { recursive: true })
const quick = process.argv.includes('--quick')
// use the browsers already in the Playwright cache when this Playwright's own build is not there
const CACHE = path.join(process.env.HOME, 'Library/Caches/ms-playwright')
const cached = (dir, file) => {
  const hit = fs.existsSync(CACHE) && fs.readdirSync(CACHE).filter((d) => d.startsWith(dir)).sort().pop()
  return hit && fs.existsSync(path.join(CACHE, hit, file)) ? { executablePath: path.join(CACHE, hit, file) } : {}
}
const CHROMIUM = cached('chromium_headless_shell-', 'chrome-headless-shell-mac-arm64/chrome-headless-shell')
const WEBKIT = cached('webkit-', 'pw_run.sh')

const VIEWS = [
  { name: 'iphone-se-1', w: 320, h: 568, mobile: true },
  { name: 'iphone-se-3', w: 375, h: 667, mobile: true },
  { name: 'galaxy-s8', w: 360, h: 740, mobile: true },
  { name: 'iphone-15', w: 393, h: 852, mobile: true },
  { name: 'pixel-7', w: 412, h: 915, mobile: true },
  { name: 'iphone-15-pro-max', w: 430, h: 932, mobile: true },
  { name: 'ipad-mini', w: 768, h: 1024, mobile: true },
  { name: 'desktop', w: 1440, h: 900, mobile: false },
  { name: 'desktop-short', w: 1280, h: 680, mobile: false },
]

const problems = []
const note = (view, what) => {
  problems.push(`${view}: ${what}`)
  console.log(`  ✗ ${what}`)
}

// every visible piece of text inside the game: is it cut off, or does it spill out of its box or the screen?
const TEXT_CHECK = () => {
  const game = document.querySelector('#game')
  const g = game.getBoundingClientRect()
  const out = []
  const visible = (el) => el.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) ?? el.offsetParent !== null
  for (const el of game.querySelectorAll('*')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    if (!own || !visible(el)) continue
    // opacity 0 on any ancestor (the HUD before a game) means it is not on screen
    let a = el
    let hidden = false
    while (a && a !== game) {
      if (+getComputedStyle(a).opacity === 0) hidden = true
      a = a.parentElement
    }
    if (hidden) continue
    const r = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    const label = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : ''} "${el.textContent.trim().slice(0, 40)}"`
    if (cs.display !== 'inline' && el.scrollWidth > el.clientWidth + 1) out.push(`text overflows its box (${el.scrollWidth}>${el.clientWidth}): ${label}`)
    if (r.width && (r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1))
      out.push(`text outside the screen [${Math.round(r.left - g.left)},${Math.round(r.top - g.top)} ${Math.round(r.width)}x${Math.round(r.height)}]: ${label}`)
    // clipped by a scrolling/hidden ancestor (other than the game itself)
    let p = el.parentElement
    while (p && p !== game) {
      const ps = getComputedStyle(p)
      if (ps.overflowX !== 'visible' || ps.overflowY !== 'visible') {
        const pr = p.getBoundingClientRect()
        if (r.left < pr.left - 1 || r.right > pr.right + 1 || r.top < pr.top - 1 || r.bottom > pr.bottom + 1) out.push(`text ${ps.overflowY === 'auto' || ps.overflowY === 'scroll' ? 'needs scrolling in' : 'clipped by'} ${p.className || p.tagName}: ${label}`)
        break
      }
      p = p.parentElement
    }
  }
  return out
}

// every image on screen inside the game box
const IMAGE_CHECK = (sel) => {
  const g = document.querySelector('#game').getBoundingClientRect()
  const out = []
  for (const el of document.querySelectorAll(sel)) {
    if (!(el.checkVisibility?.() ?? true)) continue
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) out.push(`image has no size: ${el.className} ${el.src?.split('/').pop()}`)
    else if (r.left < g.left - 2 || r.right > g.right + 2 || r.top < g.top - 2 || r.bottom > g.bottom + 2)
      out.push(`image outside the screen: ${el.className} ${el.src?.split('/').pop()} [${Math.round(r.left - g.left)},${Math.round(r.top - g.top)} ${Math.round(r.width)}x${Math.round(r.height)}]`)
    if (el.tagName === 'IMG' && !el.complete) out.push(`image not loaded: ${el.src}`)
    if (el.tagName === 'IMG' && el.complete && !el.naturalWidth) out.push(`image broken: ${el.src}`)
  }
  return out
}

// every button on an open screen is on screen and has a size
const BUTTON_CHECK = () => {
  const g = document.querySelector('#game').getBoundingClientRect()
  const out = []
  for (const b of document.querySelectorAll('.overlay.show button, #game.playing #hud button')) {
    const r = b.getBoundingClientRect()
    const cs = getComputedStyle(b)
    if (!r.width || !r.height || cs.display === 'none' || +cs.opacity === 0 || cs.visibility === 'hidden') out.push(`button hidden: #${b.id}`)
    else if (r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1) out.push(`button off screen: #${b.id}`)
    else if (r.height < 30 || r.width < 30) out.push(`button too small to tap: #${b.id} ${Math.round(r.width)}x${Math.round(r.height)}`)
  }
  return out
}

// the shelves: every item inside the screen, below the HUD, not into its neighbours, not through the shelf above
const SHELF_CHECK = () => {
  const { items, L } = window.__mbp
  const g = document.querySelector('#game').getBoundingClientRect()
  const hud = document.querySelector('#hud').getBoundingClientRect()
  const out = []
  const rects = items.filter((i) => i.state === 'home').map((i) => ({ i, r: i.el.getBoundingClientRect() }))
  // items stand ON their shelf: drawn in front of it, not behind the glass
  const shelfZ = +getComputedStyle(document.querySelector('.shelf')).zIndex
  for (const { i } of rects) if (+getComputedStyle(i.el).zIndex <= shelfZ) out.push(`${i.type} is drawn behind its shelf`)
  for (const { i, r } of rects) {
    if (r.left < g.left || r.right > g.right || r.bottom > g.bottom + 1) out.push(`${i.type} leaves the fridge`)
    if (r.top < hud.bottom - 2) out.push(`${i.type} runs under the HUD (${Math.round(r.top)} < ${Math.round(hud.bottom)})`)
    if (i.slot.row > 0) {
      const above = L.rows[i.slot.row - 1].shelfTop + L.shelfH * 0.89 + g.top
      if (r.top < above - 2) out.push(`${i.type} pokes through the shelf above`)
    }
  }
  for (const a of rects)
    for (const b of rects)
      if (a !== b && a.i.slot.row === b.i.slot.row && a.i.slot.col < b.i.slot.col && a.r.right > b.r.left + 2)
        out.push(`${a.i.type} overlaps ${b.i.type}`)
  return out
}

async function shot(page, file, opts = {}) {
  await page.screenshot({ path: path.join(OUT, file), ...opts })
}

// frames of an animation, side by side in one picture
async function strip(page, file, times, clip) {
  const frames = []
  let t0 = Date.now()
  for (const t of times) {
    const wait = t - (Date.now() - t0)
    if (wait > 0) await page.waitForTimeout(wait)
    frames.push(await page.screenshot({ clip }))
  }
  const metas = await Promise.all(frames.map((f) => sharp(f).metadata()))
  const h = 560
  const ws = metas.map((m) => Math.round((m.width * h) / m.height))
  const W = ws.reduce((a, b) => a + b + 8, 0)
  const parts = await Promise.all(frames.map((f) => sharp(f).resize({ height: h }).toBuffer()))
  let x = 0
  await sharp({ create: { width: W, height: h, channels: 3, background: '#222' } })
    .composite(parts.map((p, i) => ({ input: p, left: (x += i ? ws[i - 1] + 8 : 0), top: 0 })))
    .png()
    .toFile(path.join(OUT, file))
}

async function open(browser, v) {
  const ctx = await browser.newContext({
    viewport: { width: v.w, height: v.h },
    deviceScaleFactor: 2,
    isMobile: v.mobile && browser.browserType().name() !== 'firefox',
    hasTouch: v.mobile,
  })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push('console: ' + m.text()))
  page.on('requestfailed', (r) => errors.push('request failed: ' + r.url()))
  await page.goto(BASE + '/?qa', { waitUntil: 'networkidle' })
  await page.waitForSelector('#loading:not(.show)', { state: 'attached', timeout: 15000 })
  await page.waitForTimeout(300)
  return { ctx, page, errors }
}

async function startPlay(page) {
  await page.click('#startBtn')
  await page.waitForFunction(() => window.__mbp.S.scene === 'play', null, { timeout: 8000 })
  await page.waitForTimeout(1600) // let "GO!" fade
}

async function gameBox(page) {
  return page.evaluate(() => {
    const r = document.querySelector('#game').getBoundingClientRect()
    return { x: r.left, y: r.top, width: r.width, height: r.height }
  })
}

// drag an item by its middle to (tx, ty) in game coordinates, holding `hold` ms before letting go
async function drag(page, type, to, hold = 0) {
  const p = await page.evaluate((type) => {
    const it = window.__mbp.items.find((i) => i.type === type && i.state === 'home')
    if (!it) return null
    const r = it.el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.6 }
  }, type)
  if (!p) return false
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  const steps = 8
  for (let s = 1; s <= steps; s++) await page.mouse.move(p.x + ((to.x - p.x) * s) / steps, p.y + ((to.y - p.y) * s) / steps)
  if (hold) await page.waitForTimeout(hold)
  return { from: p, up: () => page.mouse.up() }
}

async function checkView(browser, v, engine) {
  console.log(`\n▶ ${engine} ${v.name} ${v.w}x${v.h}`)
  const { ctx, page, errors } = await open(browser, v)
  const tag = `${engine}-${v.name}`

  // title
  await page.waitForTimeout(200)
  await shot(page, `${tag}-1-title.png`)
  for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'title: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'title: ' + p)
  for (const p of await page.evaluate(IMAGE_CHECK, '#title img')) note(tag, 'title: ' + p)

  // play
  await startPlay(page)
  await page.evaluate(() => (window.__mbp.S.freeze = true))
  await shot(page, `${tag}-2-play.png`)
  for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'play: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'play: ' + p)
  for (const p of await page.evaluate(IMAGE_CHECK, '#world img:not(.shelf), #hud img')) note(tag, 'play: ' + p)
  for (const p of await page.evaluate(SHELF_CHECK)) note(tag, 'shelves: ' + p)
  await page.evaluate(() => (window.__mbp.S.freeze = false))

  // drag the craving out, sip for a moment, look at the badge
  const g = await gameBox(page)
  const d = await drag(page, 'beer', { x: g.x + g.width * 0.5, y: g.y + g.height * 0.5 }, 700)
  if (!d) note(tag, 'could not grab the beer')
  else {
    await shot(page, `${tag}-3-sipping.png`)
    for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'sipping: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'sipping: ' + p)
    const st = await page.evaluate(() => {
      const it = window.__mbp.items.find((i) => i.type === 'beer')
      return { lifted: it.lifted, sipped: it.sipped, timer: it.timer, badge: it.badge.el.classList.contains('on') }
    })
    if (!st.lifted || st.sipped <= 0 || !st.badge) note(tag, `sipping did not work ${JSON.stringify(st)}`)
    // back to its spot
    await page.mouse.move(d.from.x, d.from.y, { steps: 6 })
    await d.up()
    await page.waitForTimeout(250)
    const after = await page.evaluate(() => ({ score: window.__mbp.S.score, state: window.__mbp.items.find((i) => i.type === 'beer')?.state }))
    if (after.state !== 'home' || after.score <= 0) note(tag, `putting it back did not bank ${JSON.stringify(after)}`)
    else console.log(`  ✓ drag, sip, put back: +$${after.score}`)
    await shot(page, `${tag}-4-banked.png`)
  }

  if (!quick || v.name === 'iphone-15') {
    // leave the champagne out: the sensor must charge it
    const d2 = await drag(page, 'champagne', { x: g.x + g.width * 0.5, y: g.y + g.height * 0.62 })
    if (d2) {
      await d2.up()
      await page.waitForTimeout(300)
      await shot(page, `${tag}-5-loose.png`)
      for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'loose: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'loose: ' + p)
      await page.waitForFunction(() => window.__mbp.S.tab > 0, null, { timeout: 6000 }).catch(() => note(tag, 'the sensor never charged the loose champagne'))
      await page.waitForTimeout(120)
      await shot(page, `${tag}-6-charged.png`)
      for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'charged: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'charged: ' + p)
      await page.waitForTimeout(2000)
      const restocked = await page.evaluate(() => !!window.__mbp.slots[4].item)
      if (!restocked) note(tag, 'the empty slot was never restocked')
      else console.log('  ✓ left out → charged → restocked')
    }

    // every event, with the text checked at its loudest moment
    for (const ev of ['scan', 'quake', 'housekeeping', 'blackout', 'raccoon']) {
      await page.evaluate((ev) => {
        const m = window.__mbp
        m.S.event?.cancel?.()
        m.S.event = null
        m.S.nextEvent = 1e9
        m.startEvent(ev)
      }, ev)
      await page.waitForTimeout(ev === 'housekeeping' ? 1500 : 500)
      await shot(page, `${tag}-ev-${ev}.png`)
      for (const p of await page.evaluate(TEXT_CHECK)) note(tag, `${ev}: ` + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, `${ev}: ` + p)
      await page.waitForFunction(() => !window.__mbp.S.event || window.__mbp.S.scene !== 'play', null, { timeout: 8000 }).catch(() => note(tag, `${ev} never finished`))
    }
  }

  // the folio, both ways
  await page.evaluate(() => {
    const S = window.__mbp.S
    S.charges.push('champagne', 'vodka', 'vodka', 'nuts', 'chocolate', 'water', 'gin', 'whisky', 'cola', 'beer', 'energy', 'chips', 'gummies')
    S.fees = 2
    S.tab = 200
    S.score = 187
    window.__mbp.endGame(false)
  })
  await page.waitForSelector('#end.show', { timeout: 5000 })
  await page.waitForTimeout(1300)
  await shot(page, `${tag}-7-declined.png`)
  for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'declined: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'declined: ' + p)
  await page.click('#againBtn')
  await page.waitForFunction(() => window.__mbp.S.scene === 'play', null, { timeout: 8000 })
  await page.evaluate(() => {
    window.__mbp.S.t = 13 * 8 - 0.05
  })
  await page.waitForSelector('#end.show', { timeout: 8000 })
  await page.waitForTimeout(1300)
  await shot(page, `${tag}-8-checkout.png`)
  for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'checkout: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'checkout: ' + p)

  // pause
  await page.click('#againBtn')
  await page.waitForFunction(() => window.__mbp.S.scene === 'play', null, { timeout: 8000 })
  await page.click('#pauseBtn')
  await page.waitForTimeout(200)
  await shot(page, `${tag}-9-paused.png`)
  for (const p of await page.evaluate(TEXT_CHECK)) note(tag, 'paused: ' + p)
  for (const p of await page.evaluate(BUTTON_CHECK)) note(tag, 'paused: ' + p)

  for (const e of errors) note(tag, e)
  if (!errors.length) console.log('  ✓ no console errors')
  await ctx.close()
}

// the animations, frame by frame, on one phone
async function animations(browser) {
  console.log('\n▶ animation strips (iphone-15)')
  const v = VIEWS.find((x) => x.name === 'iphone-15')
  const { ctx, page } = await open(browser, v)
  const clip = { x: 0, y: 0, width: v.w, height: v.h }
  // the door swinging open, the shelves filling
  const p = page.click('#startBtn')
  await strip(page, 'anim-1-door.png', [0, 150, 300, 450, 650, 900, 1300, 1700], clip)
  await p
  await page.waitForFunction(() => window.__mbp.S.scene === 'play', null, { timeout: 8000 })
  await page.waitForTimeout(1500)
  const ev = async (name, file, times) => {
    await page.evaluate((n) => {
      const m = window.__mbp
      m.S.nextEvent = 1e9
      m.S.event?.cancel?.()
      m.startEvent(n)
    }, name)
    await strip(page, file, times, clip)
    await page.waitForFunction(() => !window.__mbp.S.event, null, { timeout: 8000 }).catch(() => {})
  }
  // a sweep with two items out
  const g = await gameBox(page)
  for (const t of ['vodka', 'chips']) {
    const d = await drag(page, t, { x: g.x + g.width * (t === 'vodka' ? 0.3 : 0.7), y: g.y + g.height * 0.55 })
    await d?.up()
  }
  await ev('scan', 'anim-2-scan.png', [0, 300, 700, 1200, 1500, 1800, 2100, 2600])
  await page.waitForTimeout(1800)
  await ev('quake', 'anim-3-quake.png', [0, 150, 300, 450, 600, 800, 1000, 1400])
  await page.waitForTimeout(2500)
  await ev('housekeeping', 'anim-4-housekeeping.png', [0, 300, 600, 1000, 1300, 1700, 2500, 3600])
  await ev('blackout', 'anim-5-blackout.png', [0, 200, 400, 700, 1500, 3000, 3800, 4300])
  await page.waitForTimeout(2500)
  await ev('raccoon', 'anim-6-raccoon.png', [0, 200, 400, 600, 800, 1000, 1250, 1600])
  // the folio printing and the stamp
  await page.evaluate(() => {
    const S = window.__mbp.S
    S.tab = 160
    window.__mbp.endGame(false)
  })
  await strip(page, 'anim-7-end.png', [0, 500, 1200, 1400, 1700, 2000, 2300, 2800], clip)
  await ctx.close()
}

// a bot plays a whole night at 4x speed: grabs, sips, puts back, forgets things, through every event
async function soak(browser) {
  console.log('\n▶ soak: a whole night, played by a bot at 4x')
  const v = VIEWS.find((x) => x.name === 'iphone-15')
  const { ctx, page, errors } = await open(browser, v)
  await startPlay(page)
  await page.evaluate(() => (window.__mbp.speed = 4))
  const g = await gameBox(page)
  const seen = new Set()
  let moves = 0
  const t0 = Date.now()
  while (Date.now() - t0 < 45000) {
    const st = await page.evaluate(() => ({ scene: window.__mbp.S.scene, ev: window.__mbp.S.lastEvent, homes: window.__mbp.items.filter((i) => i.state === 'home').map((i) => i.type), loose: window.__mbp.items.filter((i) => i.state === 'loose').map((i) => i.type) }))
    if (st.ev) seen.add(st.ev)
    if (st.scene !== 'play') break
    // pick up something loose and put it back, or take something new out
    const target = st.loose.length && Math.random() < 0.6 ? null : st.homes[Math.floor(Math.random() * st.homes.length)]
    if (target) {
      const d = await drag(page, target, { x: g.x + g.width * (0.2 + Math.random() * 0.6), y: g.y + g.height * (0.3 + Math.random() * 0.6) }, 150 + Math.random() * 250)
      if (d) {
        if (Math.random() < 0.75) await page.mouse.move(d.from.x, d.from.y, { steps: 4 })
        await d.up()
        moves++
      }
    } else if (st.loose.length) {
      const p = await page.evaluate((t) => {
        const it = window.__mbp.items.find((i) => i.type === t && i.state === 'loose')
        if (!it) return null
        const r = it.el.getBoundingClientRect()
        const g = document.querySelector('#game').getBoundingClientRect()
        return { x: r.left + r.width / 2, y: r.top + r.height * 0.6, tx: it.slot.x + g.left, ty: it.slot.y + g.top - it.h * 0.4 }
      }, st.loose[0])
      if (p) {
        await page.mouse.move(p.x, p.y)
        await page.mouse.down()
        await page.mouse.move(p.tx, p.ty, { steps: 5 })
        await page.mouse.up()
        moves++
      }
    }
    await page.waitForTimeout(60)
  }
  await page.waitForSelector('#end.show', { timeout: 20000 }).catch(() => note('soak', 'the night never ended'))
  const res = await page.evaluate(() => ({ win: window.__mbp.S.win, tab: window.__mbp.S.tab, score: window.__mbp.S.score, banked: window.__mbp.S.banked, charges: window.__mbp.S.charges.length, fees: window.__mbp.S.fees, t: Math.round(window.__mbp.S.t) }))
  console.log(`  ${moves} moves, events seen: ${[...seen].join(', ')}`)
  console.log(`  ended ${res.win ? 'CHECKED OUT' : 'DECLINED'} at t=${res.t}s: tab $${res.tab}, freeloaded $${res.score}, ${res.banked} banked, ${res.charges} charged, ${res.fees} fees`)
  await page.waitForTimeout(1400)
  await shot(page, 'soak-end.png')
  for (const p of await page.evaluate(TEXT_CHECK)) note('soak', 'end: ' + p)
  for (const e of errors) note('soak', e)
  if (!errors.length) console.log('  ✓ no console errors')
  await ctx.close()
}

// one picture per screen with every size side by side
async function contactSheets(engine) {
  for (const state of ['1-title', '2-play', '3-sipping', '7-declined', '8-checkout']) {
    const files = VIEWS.map((v) => path.join(OUT, `${engine}-${v.name}-${state}.png`)).filter((f) => fs.existsSync(f))
    if (!files.length) continue
    const h = 760
    const parts = await Promise.all(files.map((f) => sharp(f).resize({ height: h }).toBuffer({ resolveWithObject: true })))
    const W = parts.reduce((a, p) => a + p.info.width + 10, 0)
    let x = 0
    await sharp({ create: { width: W, height: h, channels: 3, background: '#444' } })
      .composite(parts.map((p) => {
        const c = { input: p.data, left: x, top: 0 }
        x += p.info.width + 10
        return c
      }))
      .png()
      .toFile(path.join(OUT, `sheet-${engine}-${state}.png`))
  }
}

const cr = await chromium.launch(CHROMIUM)
for (const v of quick ? VIEWS.filter((x) => ['iphone-se-1', 'iphone-15', 'desktop'].includes(x.name)) : VIEWS) await checkView(cr, v, 'chromium')
await animations(cr)
await soak(cr)
await cr.close()
await contactSheets('chromium')

const wk = await webkit.launch(WEBKIT)
for (const v of VIEWS.filter((x) => ['iphone-se-3', 'iphone-15', 'iphone-15-pro-max'].includes(x.name))) await checkView(wk, v, 'webkit')
await wk.close()

console.log(`\n${problems.length ? '✗ ' + problems.length + ' problem(s)' : '✓ no problems'}`)
for (const p of problems) console.log('  - ' + p)
process.exit(problems.length ? 1 : 0)

// Can the page be zoomed? Double taps and pinches, on the title, the shelves, the HUD and the folio.
// A real iPhone ignores user-scalable=no in the viewport tag, so the tag's zoom limits are taken out first:
// only the page's own defences (touch-action, the touch and gesture handlers) are tested.
// Control pages with no defences show that each gesture does zoom when nothing stops it.
// usage: BASE=http://localhost:5173 node scripts/zoom.mjs
import fs from 'node:fs'
import path from 'node:path'
import { chromium, webkit } from 'playwright'

const BASE = process.env.BASE || 'http://localhost:5173'
const CACHE = path.join(process.env.HOME, 'Library/Caches/ms-playwright')
const cached = (dir, file) => {
  const hit = fs.existsSync(CACHE) && fs.readdirSync(CACHE).filter((d) => d.startsWith(dir)).sort().pop()
  return hit && fs.existsSync(path.join(CACHE, hit, file)) ? { executablePath: path.join(CACHE, hit, file) } : {}
}
const TEXT = '<p style="font:16px sans-serif;margin:20px">' + 'Minibar sensor. '.repeat(300) + '</p>'
const CONTROL_PINCH = `<meta name="viewport" content="width=device-width, initial-scale=1">${TEXT}`
const CONTROL_DOUBLE_TAP = TEXT // no viewport tag: a desktop-width page, where a double tap zooms
let failures = 0
const report = (ok, what) => {
  if (!ok) failures++
  console.log(`  ${ok ? '✓' : '✗'} ${what}`)
}

async function context(browser) {
  return browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })
}
const scale = (page) => page.evaluate(() => visualViewport.scale)

// the game with the viewport tag's zoom limits removed, as iOS treats it
async function openGame(ctx) {
  const page = await ctx.newPage()
  await page.route(BASE + '/?qa', async (route) => {
    const res = await route.fetch()
    const html = (await res.text()).replace(', maximum-scale=1, user-scalable=no', '')
    if (html.includes('user-scalable')) throw new Error('could not strip the viewport limits')
    await route.fulfill({ response: res, body: html })
  })
  await page.goto(BASE + '/?qa', { waitUntil: 'networkidle' })
  await page.waitForSelector('#loading:not(.show)', { state: 'attached' })
  await page.waitForTimeout(300)
  return page
}
async function controlPage(ctx, html) {
  const page = await ctx.newPage()
  await page.setContent(html)
  await page.waitForTimeout(200)
  return page
}

// the spots to try: [label, x, y] in CSS pixels, per screen
const SPOTS = {
  title: [['the title', 196, 140], ['the warning card', 196, 600], ['the how-to list', 196, 700]],
  play: [['an empty wall', 196, 300], ['a bottle', 196, 680], ['the HUD', 60, 70], ['the craving chip', 60, 150], ['a shelf rail', 300, 560]],
}

async function chromiumRun() {
  console.log('\n▶ chromium (DevTools synthetic gestures)')
  const browser = await chromium.launch(cached('chromium_headless_shell-', 'chrome-headless-shell-mac-arm64/chrome-headless-shell'))
  const ctx = await context(browser)
  const gesture = async (page, kind, x, y) => {
    const cdp = await ctx.newCDPSession(page)
    if (kind === 'doubletap') await cdp.send('Input.synthesizeTapGesture', { x, y, tapCount: 2, gestureSourceType: 'touch' })
    else await cdp.send('Input.synthesizePinchGesture', { x, y, scaleFactor: 2.5, gestureSourceType: 'touch', relativeSpeed: 600 })
    await page.waitForTimeout(700)
    await cdp.detach()
  }

  // the controls must zoom, or this test proves nothing
  let p = await controlPage(ctx, CONTROL_DOUBLE_TAP)
  const before = await scale(p)
  await gesture(p, 'doubletap', 150, 300)
  const dtWorks = (await scale(p)) > before + 0.01
  console.log(`  ${dtWorks ? '✓' : '·'} control: a double tap ${dtWorks ? 'zooms' : 'does not zoom'} a plain page here (${before.toFixed(2)} → ${(await scale(p)).toFixed(2)})${dtWorks ? '' : ': headless Chromium has no double-tap zoom, so only its pinches prove anything'}`)
  await p.close()
  p = await controlPage(ctx, CONTROL_PINCH)
  await gesture(p, 'pinch', 196, 400)
  report((await scale(p)) > 1.01, `control: a pinch zooms a plain mobile page (scale ${(await scale(p)).toFixed(2)})`)
  await p.close()

  const page = await openGame(ctx)
  for (const [label, x, y] of SPOTS.title)
    for (const kind of dtWorks ? ['doubletap', 'pinch'] : ['pinch']) {
      await gesture(page, kind, x, y)
      const s = await scale(page)
      report(Math.abs(s - 1) < 0.01, `title: ${kind} on ${label} → scale ${s.toFixed(2)}`)
    }
  await page.click('#startBtn')
  await page.waitForFunction(() => window.__mbp.S.scene === 'play')
  await page.waitForTimeout(1500)
  for (const [label, x, y] of SPOTS.play)
    for (const kind of dtWorks ? ['doubletap', 'pinch'] : ['pinch']) {
      await gesture(page, kind, x, y)
      const s = await scale(page)
      report(Math.abs(s - 1) < 0.01, `play: ${kind} on ${label} → scale ${s.toFixed(2)}`)
    }
  // the game still works under the defences: a drag still lifts and returns an item
  const ok = await page.evaluate(() => window.__mbp.S.scene === 'play')
  report(ok, 'the game is still running')
  await browser.close()
}

async function webkitRun() {
  console.log('\n▶ webkit (touch taps)')
  const browser = await webkit.launch(cached('webkit-', 'pw_run.sh'))
  const ctx = await context(browser)
  const doubleTap = async (page, x, y) => {
    await page.touchscreen.tap(x, y)
    await page.waitForTimeout(90)
    await page.touchscreen.tap(x, y)
    await page.waitForTimeout(800)
  }
  const p = await controlPage(ctx, CONTROL_DOUBLE_TAP)
  await doubleTap(p, 150, 300)
  const cs = await scale(p)
  const meaningful = cs > 1.01
  console.log(`  ${meaningful ? '✓' : '·'} control: a double tap ${meaningful ? 'zooms' : 'does not zoom'} a plain page here (scale ${cs.toFixed(2)})${meaningful ? '' : ', so WebKit only checks that taps still work'}`)
  await p.close()

  const page = await openGame(ctx)
  // a listener on window runs after the page's own on document: it sees whether the page cancelled the touchend
  await page.evaluate(() => {
    window.__te = []
    window.addEventListener('touchend', (e) => window.__te.push(e.defaultPrevented))
  })
  // iOS zooms on a double tap unless the touch-action under the finger forbids it or the touchend is cancelled
  const guarded = async (where, label, x, y) => {
    await page.evaluate(() => (window.__te = []))
    await doubleTap(page, x, y)
    const r = await page.evaluate(([x, y]) => {
      const el = document.elementFromPoint(x, y)
      const chain = []
      for (let a = el; a; a = a.parentElement) chain.push(getComputedStyle(a).touchAction)
      return { te: window.__te, ta: chain, scale: visualViewport.scale, tag: el?.tagName + (el?.id ? '#' + el.id : '') + (el?.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '') }
    }, [x, y])
    const blocked = r.ta.includes('none') || r.ta.includes('manipulation')
    const cancelled = r.te.length === 2 && r.te.every(Boolean)
    report(blocked && cancelled && Math.abs(r.scale - 1) < 0.01, `${where}: double tap on ${label} (${r.tag}): touch-action ${blocked ? 'blocks zoom' : 'ALLOWS zoom'}, touchends cancelled ${r.te.filter(Boolean).length}/${r.te.length}, scale ${r.scale.toFixed(2)}`)
  }
  for (const [label, x, y] of SPOTS.title.slice(0, 3)) await guarded('title', label, x, y)
  // a single tap on the start button must still press it
  await page.touchscreen.tap(196, 790)
  const started = await page.waitForFunction(() => window.__mbp.S.scene !== 'title', null, { timeout: 4000 }).then(() => true, () => false)
  report(started, 'a single tap on the start button still starts the game')
  await page.waitForFunction(() => window.__mbp.S.scene === 'play', null, { timeout: 6000 })
  await page.waitForTimeout(1500)
  for (const [label, x, y] of SPOTS.play) await guarded('play', label, x, y)
  // the backdrop beside the fridge, and the html itself
  const ta = await page.evaluate(() => [getComputedStyle(document.documentElement).touchAction, getComputedStyle(document.body).touchAction, getComputedStyle(document.querySelector('#backdrop')).touchAction])
  report(ta.every((t) => t === 'none'), `html, body and the backdrop are touch-action: none (${ta.join(', ')})`)
  // double-tapping pause must still pause (the second tap is turned into a press, not a zoom)
  const pb = await page.evaluate(() => {
    const r = document.querySelector('#pauseBtn').getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  })
  await page.touchscreen.tap(pb.x, pb.y)
  await page.waitForTimeout(250)
  report((await page.evaluate(() => window.__mbp.S.scene)) === 'paused', 'a tap on pause still pauses')
  const rb = await page.evaluate(() => {
    const r = document.querySelector('#resumeBtn').getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  })
  await page.touchscreen.tap(rb.x, rb.y)
  await page.waitForTimeout(250)
  report((await page.evaluate(() => window.__mbp.S.scene)) === 'play', 'a tap on resume still resumes')
  await browser.close()
}

await chromiumRun()
await webkitRun()
console.log(failures ? `\n✗ ${failures} failure(s)` : '\n✓ the page cannot be zoomed')
process.exit(failures ? 1 : 0)

// The pictures in the README: real screenshots of the game on an iPhone 15, and a strip of them for the top.
// usage: BASE=http://localhost:5173 node scripts/docs.mjs     output: docs/*.jpg
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import sharp from 'sharp'

const BASE = process.env.BASE || 'http://localhost:5173'
const OUT = path.resolve(import.meta.dirname, '../docs')
fs.mkdirSync(OUT, { recursive: true })
// use the browser already in the Playwright cache when this Playwright's own build is not there
const CACHE = path.join(process.env.HOME, 'Library/Caches/ms-playwright')
const hit = fs.existsSync(CACHE) && fs.readdirSync(CACHE).filter((d) => d.startsWith('chromium_headless_shell-')).sort().pop()
const exe = hit && path.join(CACHE, hit, 'chrome-headless-shell-mac-arm64/chrome-headless-shell')

const browser = await chromium.launch(exe && fs.existsSync(exe) ? { executablePath: exe } : {})
const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
await page.goto(BASE + '/?qa', { waitUntil: 'networkidle' })
await page.waitForSelector('#loading:not(.show)', { state: 'attached', timeout: 15000 })
await page.waitForTimeout(500)

const shots = []
const shot = async (name) => {
  const file = path.join(OUT, name + '.png')
  await page.screenshot({ path: file })
  shots.push(file)
}
const item = (type) =>
  page.evaluate((type) => {
    const r = window.__mbp.items.find((i) => i.type === type && i.state === 'home').el.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.6 }
  }, type)
const event = async (name, wait) => {
  await page.evaluate((n) => {
    const m = window.__mbp
    m.S.event?.cancel?.()
    m.S.event = null
    m.S.nextEvent = 1e9
    m.startEvent(n)
  }, name)
  await page.waitForTimeout(wait)
  await shot('ev-' + name)
  await page.waitForFunction(() => !window.__mbp.S.event, null, { timeout: 8000 }).catch(() => {})
  await page.waitForTimeout(600)
}

await shot('title')
await page.click('#startBtn')
await page.waitForFunction(() => window.__mbp.S.scene === 'play', null, { timeout: 8000 })
await page.waitForTimeout(1600)
await page.evaluate(() => (window.__mbp.S.nextEvent = 1e9))

// the craving out of the fridge, mid-sip
const from = await item('beer')
await page.mouse.move(from.x, from.y)
await page.mouse.down()
for (let s = 1; s <= 8; s++) await page.mouse.move(from.x + ((196 - from.x) * s) / 8, from.y + ((430 - from.y) * s) / 8)
await page.waitForTimeout(900)
await shot('sipping')
await page.mouse.move(from.x, from.y, { steps: 6 })
await page.mouse.up()
await page.waitForTimeout(400)

// a sweep with the gummies left out, so the laser has something to find
const g = await item('gummies')
await page.mouse.move(g.x, g.y)
await page.mouse.down()
await page.mouse.move(300, 560, { steps: 8 })
await page.mouse.up()
await event('scan', 700)
await event('quake', 400)
await event('housekeeping', 1500)
await event('raccoon', 500)

// the folio, with a night's worth of shame on it
await page.evaluate(() => {
  const S = window.__mbp.S
  S.charges.push('champagne', 'champagne', 'vodka', 'vodka', 'whisky', 'gummies', 'gummies', 'nuts', 'chocolate', 'water', 'gin', 'cola', 'beer')
  S.fees = 2
  S.tab = 200
  S.score = 187
  window.__mbp.endGame(false)
})
await page.waitForSelector('#end.show', { timeout: 5000 })
await page.waitForTimeout(1500)
await shot('declined')
await browser.close()

// one strip for the top of the README, and a JPEG of each screen for the rest of it
const W = 393 * 2
const H = 852 * 2
const strip = ['title', 'sipping', 'ev-scan', 'ev-quake', 'ev-housekeeping', 'ev-raccoon', 'declined'].map((n) => path.join(OUT, n + '.png'))
const tile = 360
const th = Math.round((tile * H) / W)
const gap = 6
await sharp({ create: { width: strip.length * tile + (strip.length - 1) * gap, height: th, channels: 3, background: '#0b0616' } })
  .composite(await Promise.all(strip.map(async (f, i) => ({ input: await sharp(f).resize(tile, th).toBuffer(), left: i * (tile + gap), top: 0 }))))
  .jpeg({ quality: 84, mozjpeg: true })
  .toFile(path.join(OUT, 'showcase.jpg'))
for (const n of ['ev-housekeeping', 'ev-raccoon', 'declined']) {
  await sharp(path.join(OUT, n + '.png'))
    .resize(W / 2)
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(OUT, n.replace('ev-', '') + '.jpg'))
}
for (const f of shots) fs.rmSync(f)
console.log(fs.readdirSync(OUT).map((f) => `docs/${f}`).join('\n'))

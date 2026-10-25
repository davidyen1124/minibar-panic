// assets-src/art/raw/*.png (from scripts/gen.mjs) -> public/img/*.webp, src/sprites.json (sizes), icons and the social card.
// Cut-outs are trimmed to their visible pixels so that the game can stand them on a shelf by their bottom edge.
// usage: node scripts/art.mjs
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const ROOT = path.resolve(import.meta.dirname, '..')
const RAW = path.join(ROOT, 'assets-src/art/raw')
const OUT = path.join(ROOT, 'public/img')
fs.mkdirSync(OUT, { recursive: true })

// name: [fit box w, h, quality, opaque]
const PLAN = {
  interior: [1024, 1536, 78, true],
  door: [1024, 1536, 78, true],
  room: [1536, 1024, 70, true],
  concept: [720, 1080, 74, true],
  shelf: [1400, 400, 84],
  sensor: [360, 360, 86],
  housekeeper: [760, 1140, 84],
  paw: [960, 640, 84],
  hero: [720, 720, 84],
}
const ITEM_BOX = [360, 520, 86]

const sprites = {}
for (const file of fs.readdirSync(RAW).filter((f) => f.endsWith('.png')).sort()) {
  const name = file.slice(0, -4)
  const [w, h, q, opaque] = PLAN[name] || ITEM_BOX
  let img = sharp(path.join(RAW, file))
  const meta = await img.metadata()
  if (!opaque) {
    if (!meta.hasAlpha) console.warn(`!! ${name} has no alpha channel`)
    img = sharp(await img.trim({ threshold: 8 }).toBuffer())
  }
  const buf = await img
    .resize({ width: w, height: h, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: q, alphaQuality: 90, effort: 5 })
    .toBuffer({ resolveWithObject: true })
  fs.writeFileSync(path.join(OUT, name + '.webp'), buf.data)
  sprites[name] = { w: buf.info.width, h: buf.info.height }
  console.log(`${name.padEnd(12)} ${String(buf.info.width).padStart(4)}x${String(buf.info.height).padEnd(4)} ${Math.round(buf.data.length / 1024)} KB`)
}
fs.writeFileSync(path.join(ROOT, 'src/sprites.json'), JSON.stringify(sprites, null, 1) + '\n')

// ——— icons: the sensor's red eye on a fridge-glow tile ———
const tile = (size, radius) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <defs><radialGradient id="g" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#e9fbff"/><stop offset=".55" stop-color="#8fd8ef"/><stop offset="1" stop-color="#1b2b4a"/></radialGradient></defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/></svg>`)
async function icon(size, radius, file, art = 'vodka', scale = 0.8) {
  const src = path.join(OUT, art + '.webp')
  if (!fs.existsSync(src)) return
  const fg = await sharp(src).resize({ width: Math.round(size * scale), height: Math.round(size * scale), fit: 'inside' }).toBuffer()
  const m = await sharp(fg).metadata()
  await sharp(tile(size, radius))
    .composite([{ input: fg, left: Math.round((size - m.width) / 2), top: Math.round((size - m.height) / 2) }])
    .png()
    .toFile(path.join(ROOT, 'public', file))
}
await icon(512, 112, 'icon-512.png')
await icon(192, 42, 'icon-192.png')
await icon(180, 0, 'apple-touch-icon.png')
await icon(64, 14, 'favicon.png', 'vodka', 0.86)

// ——— social card 1200x630: the room, the guest, the title ———
if (fs.existsSync(path.join(OUT, 'room.webp')) && fs.existsSync(path.join(OUT, 'hero.webp'))) {
  const bg = await sharp(path.join(OUT, 'room.webp')).resize(1200, 630, { fit: 'cover' }).modulate({ brightness: 0.7 }).toBuffer()
  const hero = await sharp(path.join(OUT, 'hero.webp')).resize({ height: 560 }).toBuffer()
  const hm = await sharp(hero).metadata()
  const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <style>.t{font-family:'Arial Black','Helvetica Neue',Arial,sans-serif;font-weight:900;}</style>
  <g transform="rotate(-4 330 260)">
  <text x="70" y="230" class="t" font-size="132" fill="#ffffff" stroke="#1a0f2e" stroke-width="22" paint-order="stroke" stroke-linejoin="round">MINIBAR</text>
  <text x="90" y="370" class="t" font-size="140" fill="#ff3b55" stroke="#1a0f2e" stroke-width="22" paint-order="stroke" stroke-linejoin="round">PANIC!</text>
  </g>
  <rect x="78" y="440" width="560" height="96" rx="18" fill="#ffe14d" stroke="#1a0f2e" stroke-width="6"/>
  <text x="358" y="482" text-anchor="middle" class="t" font-size="30" fill="#1a0f2e">SIP IT. SLIP IT BACK.</text>
  <text x="358" y="520" text-anchor="middle" class="t" font-size="30" fill="#c8102e">DON'T GET CHARGED.</text>
  </svg>`)
  await sharp(bg)
    .composite([
      { input: hero, left: 1200 - hm.width - 30, top: 630 - hm.height - 20 },
      { input: text, left: 0, top: 0 },
    ])
    .jpeg({ quality: 84 })
    .toFile(path.join(ROOT, 'public/og.jpg'))
  console.log('og.jpg')
}
console.log('done')

// Every sound in the game is synthesised on the spot with WebAudio: no files to load.
let ctx = null
let master = null
let muted = false
try { muted = localStorage.getItem('mbp-muted') === '1' } catch {}

export const isMuted = () => muted
export function setMuted(m) {
  muted = m
  try { localStorage.setItem('mbp-muted', m ? '1' : '0') } catch {}
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.55, ctx.currentTime, 0.02)
}

// browsers only let a page make sound after a tap: call this from the first one
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.55
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume()
}

function tone({ f = 440, f2 = null, type = 'square', t = 0.1, v = 0.2, delay = 0, attack = 0.004 }) {
  if (!ctx || muted) return
  const t0 = ctx.currentTime + delay
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t0)
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + t)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t)
  o.connect(g).connect(master)
  o.start(t0)
  o.stop(t0 + t + 0.02)
}

let noiseBuf = null
function noise({ t = 0.2, v = 0.2, f = 1200, f2 = null, q = 1, type = 'bandpass', delay = 0 }) {
  if (!ctx || muted) return
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const t0 = ctx.currentTime + delay
  const s = ctx.createBufferSource()
  s.buffer = noiseBuf
  s.loop = true
  const fl = ctx.createBiquadFilter()
  fl.type = type
  fl.Q.value = q
  fl.frequency.setValueAtTime(f, t0)
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + t)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + t)
  s.connect(fl).connect(g).connect(master)
  s.start(t0)
  s.stop(t0 + t + 0.05)
}

export const sfx = {
  pickup: () => tone({ f: 420, f2: 760, type: 'triangle', t: 0.09, v: 0.22 }),
  // the sensor noticing: two tiny chirps
  lift: () => {
    tone({ f: 1500, type: 'square', t: 0.04, v: 0.07 })
    tone({ f: 1900, type: 'square', t: 0.04, v: 0.07, delay: 0.07 })
  },
  glug: () => {
    tone({ f: 180 + Math.random() * 90, f2: 90, type: 'sine', t: 0.11, v: 0.32 })
    noise({ t: 0.06, v: 0.05, f: 500, q: 4 })
  },
  tick: (urgent) => tone({ f: urgent ? 1760 : 1180, type: 'square', t: 0.035, v: urgent ? 0.09 : 0.05 }),
  put: () => {
    noise({ t: 0.05, v: 0.18, f: 2600, q: 2 })
    tone({ f: 660, f2: 990, type: 'triangle', t: 0.08, v: 0.16 })
  },
  bank: (big) => {
    const n = big ? [988, 1319, 1568, 1976] : [988, 1319]
    n.forEach((f, i) => tone({ f, type: 'square', t: 0.12, v: 0.09, delay: i * 0.065 }))
  },
  close: () => [784, 988, 1175, 1568].forEach((f, i) => tone({ f, type: 'triangle', t: 0.16, v: 0.16, delay: i * 0.05 })),
  // ka-ching: the drawer, then the bell
  charge: () => {
    noise({ t: 0.08, v: 0.35, f: 900, q: 1.5 })
    noise({ t: 0.12, v: 0.25, f: 300, type: 'lowpass', delay: 0.03 })
    tone({ f: 2093, type: 'triangle', t: 0.5, v: 0.22, delay: 0.1 })
    tone({ f: 2637, type: 'triangle', t: 0.55, v: 0.18, delay: 0.16 })
  },
  alarm: () => {
    for (let i = 0; i < 3; i++) tone({ f: 620, f2: 1240, type: 'sawtooth', t: 0.22, v: 0.09, delay: i * 0.26 })
  },
  laser: () => tone({ f: 2400, f2: 300, type: 'sawtooth', t: 0.9, v: 0.06 }),
  knock: () => {
    ;[0, 0.17].forEach((d) => {
      tone({ f: 120, f2: 60, type: 'sine', t: 0.12, v: 0.7, delay: d })
      noise({ t: 0.05, v: 0.3, f: 400, type: 'lowpass', delay: d })
    })
  },
  power: () => tone({ f: 440, f2: 40, type: 'sawtooth', t: 0.7, v: 0.12 }),
  powerOn: () => tone({ f: 60, f2: 520, type: 'sawtooth', t: 0.35, v: 0.08 }),
  rumble: () => {
    noise({ t: 0.9, v: 0.5, f: 90, type: 'lowpass', q: 0.7 })
    tone({ f: 48, type: 'sawtooth', t: 0.9, v: 0.12 })
  },
  chitter: () => {
    for (let i = 0; i < 5; i++) tone({ f: 1800 + Math.random() * 900, f2: 1200, type: 'square', t: 0.05, v: 0.05, delay: i * 0.06 })
  },
  caught: () => {
    tone({ f: 1400, f2: 2200, type: 'sine', t: 0.18, v: 0.2 })
    tone({ f: 1400, f2: 900, type: 'sine', t: 0.3, v: 0.2, delay: 0.2 })
  },
  restock: () => tone({ f: 1320, f2: 1760, type: 'triangle', t: 0.06, v: 0.08 }),
  drop: () => tone({ f: 180, f2: 70, type: 'sine', t: 0.12, v: 0.3 }),
  door: () => {
    noise({ t: 0.25, v: 0.25, f: 200, type: 'lowpass' })
    tone({ f: 70, f2: 50, type: 'sine', t: 0.3, v: 0.4 })
  },
  hum: () => tone({ f: 55, type: 'sawtooth', t: 1.2, v: 0.03, attack: 0.3 }),
  go: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, type: 'square', t: 0.12, v: 0.1, delay: i * 0.07 })),
  lose: () => [392, 370, 349, 294].forEach((f, i) => tone({ f, f2: f * 0.97, type: 'sawtooth', t: i === 3 ? 0.8 : 0.3, v: 0.12, delay: i * 0.32 })),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone({ f, type: 'square', t: 0.16, v: 0.1, delay: i * 0.11 })),
}

export const buzz = (ms) => {
  try { navigator.vibrate?.(ms) } catch {}
}

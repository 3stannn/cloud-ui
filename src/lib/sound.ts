// Sound engine: one shared Web Audio context, the global on/off + volume, and helpers
// for writing sounds. Sounds are synthesized, so there are no audio files to ship.
//
// A sound is a recipe that schedules audio nodes into any AudioContext (live or offline):
//
//   export const pop = defineSound({
//     duration: 0.08,
//     schedule(ac, destination, when) { ... },
//   })
//   playSound(pop)
//
// See src/sounds/click/click.ts for a full example. The sounds are foley: modelled on real
// materials with `ring` (how an object resonates) and `burst` (the noise of its surface),
// and each one plays from where it happens on screen, between the speakers (`SoundPlace`).

export interface Sound<O = undefined> {
  /** Length in seconds, tail included. Used to render it offline (waveforms, .wav export). */
  duration: number
  /** Build the sound into `destination`, starting at `when`. */
  schedule(ac: BaseAudioContext, destination: AudioNode, when: number, options?: O): void
}

export function defineSound<O = undefined>(sound: Sound<O>): Sound<O> {
  return sound
}

/* ───────── Preferences (global on/off + volume, persisted) ───────── */

export interface SoundPrefs {
  enabled: boolean
  volume: number
}

const PREFS_KEY = 'thock-ui:sound'
const DEFAULT_PREFS: SoundPrefs = { enabled: true, volume: 0.6 }

function loadPrefs(): SoundPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (raw) return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<SoundPrefs>) }
  } catch {
    /* private mode or blocked storage */
  }
  return DEFAULT_PREFS
}

let prefs: SoundPrefs = typeof window === 'undefined' ? DEFAULT_PREFS : loadPrefs()
const listeners = new Set<() => void>()

export const soundStore = {
  get: (): SoundPrefs => prefs,
  getServer: (): SoundPrefs => DEFAULT_PREFS,
  set(patch: Partial<SoundPrefs>) {
    prefs = { ...prefs, ...patch, volume: clamp(patch.volume ?? prefs.volume, 0, 1) }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
    } catch {
      /* ignore */
    }
    listeners.forEach((fn) => fn())
  },
  subscribe(fn: () => void) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
}

/* ───────── Playback ───────── */

let ctx: AudioContext | null = null
let master: GainNode | null = null
const lastPlayed = new WeakMap<object, number>()

function liveContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) {
    ctx = new AC({ latencyHint: 'interactive' })
    master = ctx.createGain()
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/**
 * Play a sound now. Call it from a user gesture (click, key press) the first time,
 * since browsers keep audio locked until then. Repeats of the same sound closer than
 * 18 ms apart are dropped so fast keyboard repeats don't pile up.
 *
 * The sound comes from where it happens on screen: left of the page plays from the left
 * speaker, right from the right. Leave `at` out and it follows the pointer (or, from the
 * keyboard, the focused element). See `SoundPlace` to set it yourself.
 */
export function playSound<O>(sound: Sound<O>, options?: O, at?: SoundPlace) {
  if (!prefs.enabled || prefs.volume <= 0) return
  const now = performance.now()
  if (now - (lastPlayed.get(sound) ?? 0) < 18) return
  lastPlayed.set(sound, now)
  const ac = liveContext()
  if (!ac || !master) return
  master.gain.setValueAtTime(prefs.volume, ac.currentTime)

  let destination: AudioNode = master
  const pan = panFor(at)
  if (pan !== 0 && typeof ac.createStereoPanner === 'function') {
    // Equal-power panning, so a sound is just as loud at the edge as in the middle.
    const panner = ac.createStereoPanner()
    panner.pan.value = pan
    panner.connect(master)
    destination = panner
    setTimeout(() => panner.disconnect(), (sound.duration + 0.2) * 1000)
  }
  sound.schedule(ac, destination, ac.currentTime + 0.002, options)
}

/* ───────── Place: where on screen a sound comes from ───────── */

/**
 * Where a sound plays from, between the speakers:
 * - a number: the pan itself, −1 (left) to 1 (right), 0 for the middle
 * - `{ x }`: a horizontal position on screen in px, e.g. `{ x: event.clientX }`
 * - an element: its middle
 * - `{ element, fraction }`: a point along an element, 0 at its left edge and 1 at its right,
 *   e.g. how far a slider's value has gone
 */
export type SoundPlace = number | { x: number } | Element | { element: Element; fraction: number }

/** How far toward a speaker the screen's edge goes, 0–1. Not all the way, so nothing sounds like it is in one ear. */
const SPREAD = 0.8

let pointerX: number | null = null
let lastInput: 'pointer' | 'key' = 'pointer'

if (typeof window !== 'undefined') {
  const opts = { capture: true, passive: true } as const
  const track = (e: PointerEvent) => {
    pointerX = e.clientX
    lastInput = 'pointer'
  }
  window.addEventListener('pointermove', track, opts)
  window.addEventListener('pointerdown', track, opts)
  window.addEventListener('keydown', () => (lastInput = 'key'), opts)
}

/** The pan (−1 to 1) for a place on screen. With no place, wherever the user is acting. */
export function panFor(at?: SoundPlace): number {
  if (typeof window === 'undefined') return 0
  if (typeof at === 'number') return clamp(at, -1, 1)
  // Elements first: some (an <img>) have an `x` of their own.
  if (at instanceof Element) return panForX(xOf(at, 0.5))
  if (at && 'element' in at) return panForX(xOf(at.element, at.fraction))
  if (at && typeof at.x === 'number') return panForX(at.x)

  const active = document.activeElement
  const focused = active && active !== document.body ? active : null
  if (lastInput === 'key' && focused) return panForX(xOf(focused, 0.5))
  if (pointerX !== null) return panForX(pointerX)
  return 0
}

function panForX(x: number) {
  const width = window.innerWidth || 1
  return clamp((x / width) * 2 - 1, -1, 1) * SPREAD
}

function xOf(el: Element, fraction: number) {
  const r = el.getBoundingClientRect()
  return r.left + r.width * clamp(fraction, 0, 1)
}

/** Render a sound offline, e.g. to draw its waveform or export it. */
export async function renderSound<O>(sound: Sound<O>, options?: O, sampleRate = 48000): Promise<AudioBuffer> {
  const ac = new OfflineAudioContext(1, Math.ceil((sound.duration + 0.02) * sampleRate), sampleRate)
  sound.schedule(ac, ac.destination, 0, options)
  return ac.startRendering()
}

/** Encode a mono AudioBuffer as a 16-bit PCM WAV file. */
export function encodeWav(buffer: AudioBuffer): Blob {
  const data = buffer.getChannelData(0)
  const bytes = new ArrayBuffer(44 + data.length * 2)
  const v = new DataView(bytes)
  const str = (offset: number, s: string) => [...s].forEach((c, i) => v.setUint8(offset + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + data.length * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, buffer.sampleRate, true)
  v.setUint32(28, buffer.sampleRate * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, data.length * 2, true)
  data.forEach((s, i) => v.setInt16(44 + i * 2, clamp(s, -1, 1) * 0x7fff, true))
  return new Blob([bytes], { type: 'audio/wav' })
}

/* ───────── Helpers for writing sounds ───────── */

/** Fast linear attack to `peak`, then an exponential fade that is silent by `end`. */
export function envelope(param: AudioParam, start: number, attack: number, peak: number, end: number) {
  // Silent before `start` too. A new gain is 1, and when `start` isn't a whole sample (0.05 × 3 is
  // 0.15000000000000002) a source can begin a sample before this ramp does and click at full level.
  param.value = 0
  param.setValueAtTime(0, start)
  param.linearRampToValueAtTime(peak, start + attack)
  param.exponentialRampToValueAtTime(Math.max(peak * 0.001, 1e-5), end)
  param.linearRampToValueAtTime(0, end + 0.004)
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>()

/** 80 ms of white noise, cached per context. */
export function noiseBuffer(ac: BaseAudioContext): AudioBuffer {
  let buf = noiseCache.get(ac)
  if (!buf) {
    buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.08), ac.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    noiseCache.set(ac, buf)
  }
  return buf
}

/* ───────── Foley: modelled on real materials ───────── */

/**
 * A random factor around 1, e.g. `vary(0.02)` is 0.98–1.02. Nothing real sounds exactly
 * the same twice, so foley shifts pitch and level a hair on every play.
 */
export function vary(amount: number) {
  return 1 + (Math.random() * 2 - 1) * amount
}

/** One resonance of a struck object: its frequency as a multiple of the lowest, how hard it rings, and how long (to −60 dB). */
export interface Mode {
  ratio: number
  gain: number
  decay: number
}

/** Mode ratios of real objects, from their physics. Higher modes die out faster in all of them. */
export const MATERIALS = {
  /** A free wooden bar, like a key or a block: the 1 : 2.76 : 5.40 of a beam, heavily damped. */
  wood: [1, 2.76, 5.4],
  /** A small metal part, like a pawl or a spring: inharmonic and bright. */
  metal: [1, 2.32, 4.25],
} as const

/**
 * Modal synthesis: the ring of a struck object as a set of sines, each fading on its own.
 * Returns the longest one, to hook `onended` on.
 */
export function ring(ac: BaseAudioContext, destination: AudioNode, when: number, frequency: number, modes: Mode[], attack = 0.0004) {
  let longest: OscillatorNode | null = null
  let longestEnd = 0
  for (const m of modes) {
    if (m.gain <= 0) continue
    const osc = ac.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = frequency * m.ratio
    const gain = ac.createGain()
    envelope(gain.gain, when, attack, m.gain, when + m.decay)
    osc.connect(gain).connect(destination)
    osc.start(when)
    osc.stop(when + m.decay + 0.01)
    if (m.decay > longestEnd) {
      longest = osc
      longestEnd = m.decay
    }
  }
  return longest
}

export interface Burst {
  /** Filter shape for the noise. */
  type: BiquadFilterType
  frequency: number
  Q?: number
  gain: number
  /** Seconds to full level. Default 0.3 ms (a hard contact). */
  attack?: number
  /** Seconds to silence. */
  decay: number
}

/** Filtered noise: the contact, scrape or rustle of a surface. Starts at a random point in the noise, so no two are alike. */
export function burst(ac: BaseAudioContext, destination: AudioNode, when: number, b: Burst) {
  const noise = ac.createBufferSource()
  noise.buffer = noiseBuffer(ac)
  const filter = ac.createBiquadFilter()
  filter.type = b.type
  filter.frequency.value = b.frequency
  filter.Q.value = b.Q ?? 0.7
  const gain = ac.createGain()
  envelope(gain.gain, when, b.attack ?? 0.0003, b.gain, when + b.decay)
  noise.connect(filter).connect(gain).connect(destination)
  const length = noise.buffer.duration
  const span = Math.min(length, b.decay + 0.01)
  noise.start(when, Math.random() * (length - span), span)
  return noise
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

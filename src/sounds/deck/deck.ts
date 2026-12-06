// Deck: a cassette deck's transport keys. The heavy piano key going down with a clunk as the head
// block slides in, the lighter clack of it springing back up, and rewind: the key, then the motor
// winding the spools back, speeding up and braking with them, and the key popping up as it stops.
//
//   key       the key's plastic shell bottoming out: modes at 1 : 2.76 : 5.40 of 300 Hz, damped by its spring
//   latch     a metal catch snapping over, a bright tick at 2.1 kHz, 18 ms after the key
//   carriage  low-passed noise under 260 Hz and a sine falling from 130 to 70 Hz, the head block landing
//   release   for stop: the catch letting go, then the key's lighter clack at its top stop, 380 Hz
//   motor     for rewind: a buzz at 90 to 360 Hz and back, following the spools' speed, through the gears
//   tape      band-passed noise at 3 kHz, the tape rushing over the guides while it runs
//
// Every play shifts pitch by up to 2% and level by up to 8%, as a real mechanism would.
import { burst, defineSound, envelope, MATERIALS, noiseBuffer, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export type DeckKey = 'play' | 'stop' | 'rewind'

export interface DeckOptions {
  /** The key: 'play' goes down and engages, 'stop' springs back up, 'rewind' goes down and winds the tape back. Default 'play'. */
  key?: DeckKey
  /** For rewind: seconds from the press until the tape stops, up to 1.2. Under 0.2 the key just pops back up. Default 0.8. */
  run?: number
  /** Gain for this press, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const DECK_DEFAULTS: Required<DeckOptions> = {
  key: 'play',
  run: 0.8,
  volume: 1,
  pitch: 0,
}

/** The longest rewind in one play. */
const LONGEST = 1.2
/** When the motor starts after the key: once the carriage is in. */
const ENGAGE = 0.05

type Last = OscillatorNode | null

/** The key going down: the shell, the catch, and the head block landing. Returns the node that ends last. */
function press(ac: BaseAudioContext, out: AudioNode, when: number, shift: number): Last {
  const [w1, w2, w3] = MATERIALS.wood
  const [m1, m2] = MATERIALS.metal

  // Key
  burst(ac, out, when, { type: 'bandpass', frequency: 2400, Q: 1, gain: 0.06, decay: 0.005 })
  ring(
    ac,
    out,
    when,
    300 * shift,
    [
      { ratio: w1, gain: 0.24, decay: 0.05 },
      { ratio: w2, gain: 0.07, decay: 0.02 },
      { ratio: w3, gain: 0.025, decay: 0.01 },
    ],
    0.001,
  )

  // Latch
  const latch = when + 0.018
  ring(ac, out, latch, 2100 * shift, [
    { ratio: m1, gain: 0.05, decay: 0.014 },
    { ratio: m2, gain: 0.025, decay: 0.008 },
  ])
  burst(ac, out, latch, { type: 'highpass', frequency: 4000, gain: 0.04, decay: 0.004 })

  // Carriage
  const land = when + 0.03
  burst(ac, out, land, { type: 'lowpass', frequency: 260, gain: 0.4, attack: 0.002, decay: 0.06 })
  return drop(ac, out, land, 130 * shift, 70 * shift, 0.26, 0.07)
}

/** The key springing back up: the catch letting go, then the clack at its top stop. Returns the node that ends last. */
function release(ac: BaseAudioContext, out: AudioNode, when: number, shift: number): Last {
  const [w1, w2, w3] = MATERIALS.wood
  const [m1, m2] = MATERIALS.metal

  // Catch
  ring(ac, out, when, 2600 * shift, [
    { ratio: m1, gain: 0.04, decay: 0.01 },
    { ratio: m2, gain: 0.02, decay: 0.006 },
  ])
  burst(ac, out, when, { type: 'highpass', frequency: 4500, gain: 0.03, decay: 0.003 })

  // Clack
  const top = when + 0.014
  burst(ac, out, top, { type: 'bandpass', frequency: 1800, Q: 1, gain: 0.08, decay: 0.006 })
  burst(ac, out, top, { type: 'lowpass', frequency: 420, gain: 0.16, attack: 0.001, decay: 0.03 })
  return ring(
    ac,
    out,
    top,
    380 * shift,
    [
      { ratio: w1, gain: 0.16, decay: 0.04 },
      { ratio: w2, gain: 0.05, decay: 0.016 },
      { ratio: w3, gain: 0.02, decay: 0.008 },
    ],
    0.0008,
  )
}

/** A sine falling in pitch: the weight of a part landing, felt more than heard. */
function drop(ac: BaseAudioContext, out: AudioNode, when: number, from: number, to: number, gain: number, length: number) {
  const osc = ac.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(from, when)
  osc.frequency.exponentialRampToValueAtTime(to, when + length * 0.7)
  const g = ac.createGain()
  envelope(g.gain, when, 0.002, gain, when + length)
  osc.connect(g).connect(out)
  osc.start(when)
  osc.stop(when + length + 0.01)
  return osc
}

/**
 * The spools' speed over a rewind, 0 to 1: they speed up, then brake, like the reels on screen
 * (the rate of an ease-in-out cubic, which peaks halfway).
 */
function spinCurve(points: number, map: (speed: number) => number) {
  const curve = new Float32Array(points)
  for (let i = 0; i < points; i++) {
    const k = i / (points - 1)
    const rate = k < 0.5 ? 12 * k * k : 12 * (1 - k) * (1 - k)
    curve[i] = map(rate / 3)
  }
  return curve
}

/** The motor and tape running from `start` for `length` seconds. */
function wind(ac: BaseAudioContext, out: AudioNode, start: number, length: number, shift: number) {
  const end = start + length

  // Motor: one buzzing tone, its body under 600 Hz and its whine through the gears around 1.6 kHz.
  const motor = ac.createOscillator()
  motor.type = 'sawtooth'
  motor.frequency.value = 90 * shift
  motor.frequency.setValueCurveAtTime(
    spinCurve(48, (s) => (90 + 270 * s) * shift),
    start,
    length,
  )
  const body = ac.createBiquadFilter()
  body.type = 'lowpass'
  body.frequency.value = 600
  const hum = ac.createGain()
  hum.gain.value = 0
  hum.gain.setValueCurveAtTime(spinCurve(48, (s) => 0.07 * s ** 0.6), start, length)
  const gears = ac.createBiquadFilter()
  gears.type = 'bandpass'
  gears.frequency.value = 1600
  gears.Q.value = 3
  const whine = ac.createGain()
  whine.gain.value = 0
  whine.gain.setValueCurveAtTime(spinCurve(48, (s) => 0.05 * s), start, length)
  motor.connect(body).connect(hum).connect(out)
  motor.connect(gears).connect(whine).connect(out)
  motor.start(start)
  motor.stop(end + 0.01)

  // Tape
  const noise = ac.createBufferSource()
  noise.buffer = noiseBuffer(ac)
  noise.loop = true
  const guides = ac.createBiquadFilter()
  guides.type = 'bandpass'
  guides.frequency.value = 3000
  guides.Q.value = 0.8
  const rush = ac.createGain()
  rush.gain.value = 0
  rush.gain.setValueCurveAtTime(spinCurve(48, (s) => 0.04 * s), start, length)
  noise.connect(guides).connect(rush).connect(out)
  noise.start(start, Math.random() * noise.buffer.duration)
  noise.stop(end + 0.01)
}

export const deck = defineSound<DeckOptions>({
  duration: LONGEST + 0.08,
  schedule(ac, destination, when, options) {
    const o = { ...DECK_DEFAULTS, ...options }
    const shift = 2 ** (o.pitch / 12) * vary(0.02)

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.08)
    out.connect(destination)

    let last: Last
    if (o.key === 'stop') {
      last = release(ac, out, when, shift)
    } else if (o.key === 'play') {
      last = press(ac, out, when, shift)
    } else {
      press(ac, out, when, shift)
      // Nothing to wind back (already at the start): the key goes down and pops straight up.
      const run = Math.min(o.run, LONGEST)
      if (run >= 0.2) wind(ac, out, when + ENGAGE, run - ENGAGE, shift)
      last = release(ac, out, when + Math.max(run, 0.12), shift)
    }
    if (last) last.onended = () => out.disconnect()
  },
})

/**
 * Play a deck key. Use 'play' as playback starts, 'stop' as it stops, and 'rewind' with the run's
 * length as the tape winds back. It plays from where it happens on screen; pass `at` to place it yourself.
 */
export function playDeck(options?: DeckOptions, at?: SoundPlace) {
  playSound(deck, options, at)
}

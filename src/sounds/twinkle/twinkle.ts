// Twinkle: the steel tines of a music box plucked one after another, a rising run with one note
// per star. The rating sound: how many stars you give is how far the run climbs, so one star is a
// single short, dark pluck and five is the whole run, brighter and ringing longer, with a glint on top.
//
//   tine    a steel tongue clamped at one end, like a music box comb: a clamped bar's modes at
//           1 : 6.27 : 17.55 of 784 Hz (G5), the stiff overtones gone in a few ms, the lowest ringing
//           up to 600 ms
//   pluck   high-passed noise above 6 kHz for 2 ms, the drum's pin letting go of the tine
//   run     one note per star, 50 ms apart, up a major pentatonic: G5 B5 D6 E6 G6 for stars 1–5 of 5
//   glint   at full marks only, two faint plucks an octave and a twelfth above the last note
//
// Fewer stars sound darker and shorter: the overtones, the ring and the level all grow with the
// rating. Zero (a rating cleared) is one soft pluck below the run, with no ring. Every run shifts
// pitch by up to 0.6% and every note's level by up to 8%, as a real pluck would.
import { burst, defineSound, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface TwinkleOptions {
  /** The rating: how many stars, 0 to `max`. One note per star; 0 is a soft pluck for a cleared rating. Default 5. */
  stars?: number
  /** Stars in a full rating. The run spreads over an octave whatever the count (two above 6). Default 5. */
  max?: number
  /** The first star's tine in Hz. Default 784 (G5). */
  frequency?: number
  /** Seconds between notes. More than 5 stars go faster, so a full run always takes 4 gaps. Default 0.05 (50 ms). */
  gap?: number
  /** How long the last note rings at full marks, in seconds. Fewer stars ring shorter. Default 0.6 (600 ms). */
  duration?: number
  /** Gain for this run, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset for the whole run. Default 0. */
  pitch?: number
}

export const TWINKLE_DEFAULTS: Required<TwinkleOptions> = {
  stars: 5,
  max: 5,
  frequency: 784,
  gap: 0.05,
  duration: 0.6,
  volume: 1,
  pitch: 0,
}

/** A clamped bar (one end held, like a tine or a tuning fork's prong): modes at 1 : 6.27 : 17.55. */
const TINE = [1, 6.27, 17.55] as const

/** The major pentatonic: no two notes clash, so a run of any length sounds sweet. */
const PENTATONIC = [0, 2, 4, 7, 9]

/**
 * Semitones above the first star for each of `max` stars: spread evenly over an octave (two octaves
 * above 6 stars), each on the nearest pentatonic step, ties going up, always rising.
 * For 5 stars: 0, 4, 7, 9, 12.
 */
export function twinkleNotes(max: number): number[] {
  const count = Math.max(1, Math.round(max))
  const span = count > 6 ? 24 : 12
  const scale: number[] = []
  for (let octave = 0; octave <= span / 12; octave++) for (const s of PENTATONIC) if (s + 12 * octave <= span) scale.push(s + 12 * octave)

  const notes: number[] = []
  for (let i = 0; i < count; i++) {
    const target = count === 1 ? 0 : (i / (count - 1)) * span
    let k = 0
    scale.forEach((s, j) => {
      if (Math.abs(s - target) <= Math.abs(scale[k] - target)) k = j
    })
    const last = notes[notes.length - 1]
    let note = scale[k]
    if (last !== undefined && note <= last) note = scale.find((s) => s > last) ?? last + 2
    notes.push(note)
  }
  return notes
}

/** Seconds between notes for a rating out of `max`: `gap` up to 5 stars, faster above, so a full run takes 4 gaps. */
export function twinkleGap(max: number, gap = TWINKLE_DEFAULTS.gap) {
  return max > 5 ? (gap * 4) / (max - 1) : gap
}

export const twinkle = defineSound<TwinkleOptions>({
  duration: 0.86,
  schedule(ac, destination, when, options) {
    const o = { ...TWINKLE_DEFAULTS, ...options }
    const max = Math.max(1, Math.round(o.max))
    const stars = Math.min(max, Math.max(0, Math.round(o.stars)))
    const base = o.frequency * 2 ** (o.pitch / 12) * vary(0.006)
    // How good the rating is, 0–1. Brightness, ring and level all follow it.
    const t = stars / max
    // Modes past this would alias, so they are left out.
    const limit = ac.sampleRate * 0.45

    const out = ac.createGain()
    out.gain.value = o.volume
    out.connect(destination)

    const pluck = (at: number, frequency: number, level: number, decay: number, bright: number) => {
      const [m1, m2, m3] = TINE
      // Tine
      const last = ring(
        ac,
        out,
        at,
        frequency,
        [
          { ratio: m1, gain: 0.08 * level, decay },
          { ratio: m2, gain: frequency * m2 < limit ? (0.006 + 0.016 * bright) * level : 0, decay: 0.025 + 0.035 * bright },
          { ratio: m3, gain: frequency * m3 < limit ? 0.005 * bright * level : 0, decay: 0.008 },
        ],
        0.0008,
      )
      // Pluck
      burst(ac, out, at, { type: 'highpass', frequency: 6000, gain: (0.012 + 0.02 * bright) * level, decay: 0.002 })
      return last
    }

    // A cleared rating: one soft, dark pluck a fourth below the first star, gone almost at once.
    if (stars === 0) {
      const last = pluck(when, base * 2 ** (-5 / 12), 0.6 * vary(0.08), 0.09, 0)
      if (last) last.onended = () => out.disconnect()
      return
    }

    // Run
    const notes = twinkleNotes(max)
    const gap = twinkleGap(max, o.gap)
    const ringFor = o.duration * (0.4 + 0.6 * t)
    let last: OscillatorNode | null = null
    for (let i = 0; i < stars; i++) {
      const final = i === stars - 1
      // Each note a little louder than the one before, and the last one, your rating, the loudest.
      const level = (final ? 1 : 0.7 + (0.2 * i) / Math.max(1, stars - 1)) * vary(0.08)
      last = pluck(when + i * gap, base * 2 ** (notes[i] / 12), level, final ? ringFor : ringFor * 0.5, t)
    }

    // Glint
    if (stars === max && max > 1) {
      const top = base * 2 ** (notes[stars - 1] / 12)
      const at = when + (stars - 1) * gap
      for (const [ratio, delay] of [
        [2, 0.6],
        [3, 1.2],
      ] as const) {
        const f = top * ratio
        if (f < limit) ring(ac, out, at + gap * delay, f, [{ ratio: 1, gain: 0.016 * vary(0.1), decay: 0.12 }], 0.0008)
      }
    }

    if (last) last.onended = () => out.disconnect()
  },
})

/**
 * Play the twinkle for a rating: pass how many `stars` were given (and `max`, if not 5). It plays
 * from where it happens on screen; pass `at` to place it yourself.
 */
export function playTwinkle(options?: TwinkleOptions, at?: SoundPlace) {
  playSound(twinkle, options, at)
}

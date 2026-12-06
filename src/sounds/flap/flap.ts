// Flap: a split-flap card landing, like a leaf of an old flip clock dropping onto the one below.
// The sound for a value that flips over. It comes every second on a running clock, so it is short,
// dry and quiet: a papery clack, not a knock.
//
//   latch   a faint high tick as the leaf slips off its catch, 14 ms before it lands
//   slap    band-passed noise at 2.6 kHz for 12 ms, the leaf's edge striking the one below
//   card    a stiff card's ring at 1 : 2.76 : 5.40 of 1500 Hz, damped within 22 ms
//   drum    low-passed noise under 700 Hz, the housing taking the knock
//
// Every play shifts pitch by up to 3% and level by up to 12%, so a run of flips never sounds stamped.
import { burst, defineSound, MATERIALS, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface FlapOptions {
  /** Lowest mode of the card in Hz. Default 1500: a thin, stiff leaf. */
  frequency?: number
  /** How long the card rings, in seconds. Default 0.022 (22 ms). */
  duration?: number
  /** The latch tick before the landing, 0–1. Default 1. */
  latch?: number
  /** Gain for this flap, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const FLAP_DEFAULTS: Required<FlapOptions> = {
  frequency: 1500,
  duration: 0.022,
  latch: 1,
  volume: 1,
  pitch: 0,
}

/** How long after the start the leaf lands, in seconds: the latch tick comes first. */
const LAND = 0.014

export const flap = defineSound<FlapOptions>({
  duration: 0.07,
  schedule(ac, destination, when, options) {
    const o = { ...FLAP_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.03)
    const d = o.duration
    const land = when + LAND
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.12)
    out.connect(destination)

    // Latch
    if (o.latch > 0) burst(ac, out, when, { type: 'highpass', frequency: 5000, gain: 0.05 * o.latch, decay: 0.004 })

    // Slap
    burst(ac, out, land, { type: 'bandpass', frequency: 2600, Q: 1.2, gain: 0.32, decay: 0.012 })

    // Card
    const last = ring(ac, out, land, f, [
      { ratio: m1, gain: 0.1, decay: d },
      { ratio: m2, gain: 0.05, decay: d * 0.5 },
      { ratio: m3, gain: 0.02, decay: d * 0.3 },
    ])
    if (last) last.onended = () => out.disconnect()

    // Drum
    burst(ac, out, land, { type: 'lowpass', frequency: 700, gain: 0.14, attack: 0.001, decay: 0.03 })
  },
})

/** Play the flap. Use it when a split-flap card lands. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playFlap(options?: FlapOptions, at?: SoundPlace) {
  playSound(flap, options, at)
}

// Ding: two light strikes on a small tuned aluminium bar, the second a fifth above the first.
// The accept sound for a code, a form or anything that just went right. It lifts, so it reads
// as "yes", and it rings longer than the taps so it feels like an arrival, not a press.
//
//   bar     a free bar, like a glockenspiel key: modes at 1 : 2.76 : 5.40 (the same beam physics
//           as the wood), but metal barely damps, so the lowest mode rings for 320 ms
//   lift    the second strike 70 ms later, 7 semitones up (C6 then G6) and a touch louder
//   mallet  band-passed noise at 4 kHz for 3 ms, a hard rubber mallet meeting the bar
//
// Every play shifts pitch by up to 0.8% and level by up to 8%, as a real strike would.
import { burst, defineSound, MATERIALS, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface DingOptions {
  /** Lowest mode of the first strike in Hz. Default 1046.5 (C6). */
  frequency?: number
  /** Semitones from the first strike to the second. Default 7, a fifth. 0 for one note twice. */
  interval?: number
  /** Seconds between the two strikes. Default 0.07 (70 ms). */
  gap?: number
  /** How long the bar rings, in seconds. Default 0.32 (320 ms). */
  duration?: number
  /** Gain for this ding, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset for both strikes. Default 0. */
  pitch?: number
}

export const DING_DEFAULTS: Required<DingOptions> = {
  frequency: 1046.5,
  interval: 7,
  gap: 0.07,
  duration: 0.32,
  volume: 1,
  pitch: 0,
}

export const ding = defineSound<DingOptions>({
  duration: 0.42,
  schedule(ac, destination, when, options) {
    const o = { ...DING_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.008)
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.08)
    out.connect(destination)

    const strike = (at: number, frequency: number, level: number) => {
      // Bar
      const last = ring(
        ac,
        out,
        at,
        frequency,
        [
          { ratio: m1, gain: 0.11 * level, decay: d },
          { ratio: m2, gain: 0.03 * level, decay: d * 0.28 },
          { ratio: m3, gain: 0.012 * level, decay: d * 0.1 },
        ],
        0.0006,
      )
      // Mallet
      burst(ac, out, at, { type: 'bandpass', frequency: 4000, Q: 0.9, gain: 0.05 * level, decay: 0.003 })
      return last
    }

    strike(when, f, 0.85)
    // Lift
    const last = strike(when + o.gap, f * 2 ** (o.interval / 12), 1)
    if (last) last.onended = () => out.disconnect()
  },
})

/** Play the ding. Use it when something is accepted. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playDing(options?: DingOptions, at?: SoundPlace) {
  playSound(ding, options, at)
}

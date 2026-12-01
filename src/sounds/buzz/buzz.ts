// Buzz: two dull knocks into a padded stop, the second a little lower and softer, like a drawer
// hitting its rubber bumper and settling back. The reject sound for a wrong code or a move that
// isn't allowed. It falls instead of lifting, so it reads as "no", and it is low and soft so it
// never scolds.
//
//   body    the panel behind the pad, a wooden board: modes at 1 : 2.76 : 5.40 of 210 Hz,
//           damped hard by the rubber within 60 ms
//   squash  the rubber pad slows the strike to 2 ms, so there is no hard edge at all
//   drop    a sine falling from 150 to 90 Hz over 50 ms, the weight of the knock
//   thud    low-passed noise under 350 Hz, the pad squashing
//   settle  the second knock 75 ms later, 2 semitones lower at 60% of the level
//
// Every play shifts pitch by up to 1.5% and level by up to 10%, as a real knock would.
import { burst, defineSound, envelope, MATERIALS, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface BuzzOptions {
  /** Lowest mode of the board in Hz. Default 210. */
  frequency?: number
  /** How many knocks, 1 or 2. Default 2: the buzz and its settle. */
  knocks?: 1 | 2
  /** Seconds between the knocks. Default 0.075 (75 ms). */
  gap?: number
  /** How long the board rings, in seconds. Default 0.06 (60 ms). */
  duration?: number
  /** Gain for this buzz, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset for both knocks. Default 0. */
  pitch?: number
}

export const BUZZ_DEFAULTS: Required<BuzzOptions> = {
  frequency: 210,
  knocks: 2,
  gap: 0.075,
  duration: 0.06,
  volume: 1,
  pitch: 0,
}

export const buzz = defineSound<BuzzOptions>({
  duration: 0.2,
  schedule(ac, destination, when, options) {
    const o = { ...BUZZ_DEFAULTS, ...options }
    const shift = 2 ** (o.pitch / 12) * vary(0.015)
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    const knock = (at: number, s: number, level: number) => {
      // Body, through the squash of the pad
      const last = ring(
        ac,
        out,
        at,
        o.frequency * s,
        [
          { ratio: m1, gain: 0.34 * level, decay: d },
          { ratio: m2, gain: 0.07 * level, decay: d * 0.35 },
          { ratio: m3, gain: 0.015 * level, decay: d * 0.15 },
        ],
        0.002,
      )

      // Drop
      const osc = ac.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(150 * s, at)
      osc.frequency.exponentialRampToValueAtTime(90 * s, at + 0.05)
      const gain = ac.createGain()
      envelope(gain.gain, at, 0.003, 0.28 * level, at + 0.06)
      osc.connect(gain).connect(out)
      osc.start(at)
      osc.stop(at + 0.07)

      // Thud
      burst(ac, out, at, { type: 'lowpass', frequency: 350, gain: 0.36 * level, attack: 0.002, decay: 0.022 })
      return last
    }

    const first = knock(when, shift, 1)
    // Settle
    const last = o.knocks > 1 ? knock(when + o.gap, shift * 2 ** (-2 / 12), 0.6) : first
    if (last) last.onended = () => out.disconnect()
  },
})

/** Play the buzz. Use it when something is rejected. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playBuzz(options?: BuzzOptions, at?: SoundPlace) {
  playSound(buzz, options, at)
}

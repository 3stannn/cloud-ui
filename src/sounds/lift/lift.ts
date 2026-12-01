// Lift: a light, rounded knock, like a felt-tipped peg picked up off a wooden table.
// The press sound for picking something up to drag, such as a thumb on a color area. It is
// the thud's partner and made the same way, so the two sound like one object: the lift picks
// it up, the thud sets it down.
//
//   body    the same felt-on-wood ring as the thud: modes at 1 : 2.76 : 5.40, but of 320 Hz,
//           shorter, with the pitch rising 6% as it lets go of the table
//   felt    a 2 ms strike, so the upper modes barely sound and it stays soft
//   weight  a lighter touch of low-passed noise under 700 Hz, the peg leaving the felt
//
// Every play shifts pitch and level a hair, as a real knock would.
import { burst, defineSound, envelope, MATERIALS, playSound, vary, type SoundPlace } from '@/lib/sound'

export interface LiftOptions {
  /** Lowest mode of the wood in Hz. Default 320: above the thud, so press and release are told apart. */
  frequency?: number
  /** How long the body rings, in seconds. Default 0.05 (50 ms). */
  duration?: number
  /** Gain for this lift, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** The peg leaving the felt, 0–1. Default 0.5. */
  weight?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const LIFT_DEFAULTS: Required<LiftOptions> = {
  frequency: 320,
  duration: 0.05,
  volume: 1,
  weight: 0.5,
  pitch: 0,
}

export const lift = defineSound<LiftOptions>({
  duration: 0.07,
  schedule(ac, destination, when, options) {
    const o = { ...LIFT_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.02)
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    // Body, with its pitch rising as it comes away. Built here rather than with `ring` for the rise.
    const modes = [
      { ratio: m1, gain: 0.3, decay: d },
      { ratio: m2, gain: 0.09, decay: d * 0.4 },
      { ratio: m3, gain: 0.03, decay: d * 0.18 },
    ]
    let last: OscillatorNode | null = null
    for (const m of modes) {
      const osc = ac.createOscillator()
      osc.frequency.setValueAtTime(f * m.ratio, when)
      osc.frequency.exponentialRampToValueAtTime(f * m.ratio * 1.06, when + m.decay)
      const gain = ac.createGain()
      envelope(gain.gain, when, 0.002, m.gain, when + m.decay)
      osc.connect(gain).connect(out)
      osc.start(when)
      osc.stop(when + m.decay + 0.01)
      last ??= osc
    }
    if (last) last.onended = () => out.disconnect()

    // Weight
    if (o.weight > 0) burst(ac, out, when, { type: 'lowpass', frequency: 700, gain: 0.18 * o.weight, attack: 0.0015, decay: 0.02 })
  },
})

/** Play the lift. Use it on press. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playLift(options?: LiftOptions, at?: SoundPlace) {
  playSound(lift, options, at)
}

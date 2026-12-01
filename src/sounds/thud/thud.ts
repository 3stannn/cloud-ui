// Thud: a soft, low knock, like a felt-tipped peg set down on a wooden table.
// The release sound for letting go of something dragged, such as a thumb on a color area.
// It is the lift's partner: the lift picks it up, the thud sets it down.
//
//   body    the table's ring, modelled as a free wooden bar: modes at 1 : 2.76 : 5.40 of 190 Hz,
//           heavily damped, with the pitch sagging 12% as it settles
//   felt    a 2 ms strike, slow enough that the upper modes barely sound. That is what makes
//           it a thud and not a knock
//   weight  low-passed noise under 450 Hz, the peg's weight pressing into the felt
//
// Every play shifts pitch and level a hair, as a real knock would.
import { burst, defineSound, envelope, MATERIALS, playSound, vary, type SoundPlace } from '@/lib/sound'

export interface ThudOptions {
  /** Lowest mode of the wood in Hz. Default 190. */
  frequency?: number
  /** How long the body rings, in seconds. Default 0.09 (90 ms). */
  duration?: number
  /** Gain for this thud, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** The weight pressing into the felt, 0–1. Default 0.6. */
  weight?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const THUD_DEFAULTS: Required<ThudOptions> = {
  frequency: 190,
  duration: 0.09,
  volume: 1,
  weight: 0.6,
  pitch: 0,
}

export const thud = defineSound<ThudOptions>({
  duration: 0.11,
  schedule(ac, destination, when, options) {
    const o = { ...THUD_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.02)
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    // Body, with its pitch sagging as it settles. Built here rather than with `ring` for the sag.
    const modes = [
      { ratio: m1, gain: 0.36, decay: d },
      { ratio: m2, gain: 0.1, decay: d * 0.4 },
      { ratio: m3, gain: 0.04, decay: d * 0.18 },
    ]
    let last: OscillatorNode | null = null
    for (const m of modes) {
      const osc = ac.createOscillator()
      osc.frequency.setValueAtTime(f * m.ratio, when)
      osc.frequency.exponentialRampToValueAtTime(f * m.ratio * 0.88, when + m.decay)
      const gain = ac.createGain()
      envelope(gain.gain, when, 0.002, m.gain, when + m.decay)
      osc.connect(gain).connect(out)
      osc.start(when)
      osc.stop(when + m.decay + 0.01)
      last ??= osc
    }
    if (last) last.onended = () => out.disconnect()

    // Weight
    if (o.weight > 0) burst(ac, out, when, { type: 'lowpass', frequency: 450, gain: 0.22 * o.weight, attack: 0.0015, decay: 0.03 })
  },
})

/** Play the thud. Use it on release. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playThud(options?: ThudOptions, at?: SoundPlace) {
  playSound(thud, options, at)
}

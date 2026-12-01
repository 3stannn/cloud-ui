// Hover: a soft wooden tap through felt, like a fingertip landing lightly on a felt-covered key.
// The hover sound for pointing at something you can press. It plays often, so it is low,
// rounded and quiet, with no hard edge, and sits well under the click.
//
//   wood  the key's ring, modelled as a free wooden bar: modes at 1 : 2.76 : 5.40 of 880 Hz,
//         lower and shorter than the click's maple
//   felt  the felt slows the strike to ~3 ms, which barely excites the higher modes. That
//         missing brightness is what makes it soft rather than hard
//   puff  a little low-passed noise under 1.2 kHz, the felt pressing down
//
// Every play shifts pitch and level a hair, as a real tap would.
import { burst, defineSound, MATERIALS, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface HoverOptions {
  /** Lowest mode of the wood in Hz. Default 880: lower than the click, so the two never blur. */
  frequency?: number
  /** How long the wood rings, in seconds. Default 0.045 (45 ms). */
  duration?: number
  /** Gain for this hover, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** How soft the strike is, 0–1. More felt is a slower attack and fewer overtones. Default 0.7. */
  felt?: number
  /** Semitone offset, e.g. −2 for a secondary or ghost control. Default 0. */
  pitch?: number
}

export const HOVER_DEFAULTS: Required<HoverOptions> = {
  frequency: 880,
  duration: 0.045,
  volume: 1,
  felt: 0.7,
  pitch: 0,
}

export const hover = defineSound<HoverOptions>({
  duration: 0.06,
  schedule(ac, destination, when, options) {
    const o = { ...HOVER_DEFAULTS, ...options }
    const felt = Math.min(1, Math.max(0, o.felt))
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.015)
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.12)
    out.connect(destination)

    // Wood, through felt
    const last = ring(
      ac,
      out,
      when,
      f,
      [
        { ratio: m1, gain: 0.09, decay: d },
        { ratio: m2, gain: 0.03 * (1 - felt * 0.7), decay: d * 0.4 },
        { ratio: m3, gain: 0.012 * (1 - felt * 0.85), decay: d * 0.15 },
      ],
      0.0008 + 0.003 * felt,
    )
    if (last) last.onended = () => out.disconnect()

    // Puff
    burst(ac, out, when, { type: 'lowpass', frequency: 1200, gain: 0.04, attack: 0.001, decay: 0.01 })
  },
})

/** Play the hover. Use it when the pointer enters something pressable. It plays from under the pointer. */
export function playHover(options?: HoverOptions, at?: SoundPlace) {
  playSound(hover, options, at)
}

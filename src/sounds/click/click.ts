// Click: a quiet tap on hardwood, like a fingertip pressing a small maple key.
// The select sound for picking an item from a list or grid.
//
//   wood     the key's ring, modelled as a free wooden bar: modes at 1 : 2.76 : 5.40 of 1250 Hz,
//            each higher one dying out faster (wood swallows its overtones, so it "tocks", not "pings")
//   contact  band-passed noise at 3 kHz for 6 ms, the hard edge of the fingertip landing
//   weight   low-passed noise under 600 Hz, the press itself, felt more than heard
//
// Every play shifts pitch by up to 1.5% and level by up to 12%, as a real tap would.
import { burst, defineSound, MATERIALS, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface ClickOptions {
  /** Lowest mode of the wood in Hz. Default 1250: a small, dense key. */
  frequency?: number
  /** How long the wood rings, in seconds. Default 0.05 (50 ms). */
  duration?: number
  /** Gain for this click, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** The fingertip's contact noise, 0–1. Default 0.5. */
  contact?: number
  /** Semitone offset, e.g. +2 for toggle on, −3 for toggle off. Default 0. */
  pitch?: number
}

export const CLICK_DEFAULTS: Required<ClickOptions> = {
  frequency: 1250,
  duration: 0.05,
  volume: 1,
  contact: 0.5,
  pitch: 0,
}

export const click = defineSound<ClickOptions>({
  duration: 0.07,
  schedule(ac, destination, when, options) {
    const o = { ...CLICK_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.015)
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.12)
    out.connect(destination)

    // Wood
    const last = ring(ac, out, when, f, [
      { ratio: m1, gain: 0.3, decay: d },
      { ratio: m2, gain: 0.13, decay: d * 0.42 },
      { ratio: m3, gain: 0.05, decay: d * 0.18 },
    ])
    if (last) last.onended = () => out.disconnect()

    // Contact
    if (o.contact > 0) {
      burst(ac, out, when, { type: 'bandpass', frequency: 3000, Q: 0.8, gain: 0.2 * o.contact, decay: 0.006 })
      // Weight
      burst(ac, out, when, { type: 'lowpass', frequency: 600, gain: 0.16 * o.contact, attack: 0.0008, decay: 0.014 })
    }
  },
})

/** Play the click. Use it on select. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playClick(options?: ClickOptions, at?: SoundPlace) {
  playSound(click, options, at)
}

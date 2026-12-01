// Thock: a deep, muted keystroke, like a lubed switch bottoming out on a foam-filled keyboard.
// The step sound for counters and steppers. Lower and rounder than the click, so it reads as
// a heavier press, and it rises or falls a semitone with the step so up and down sound apart.
//
//   case   the keycap and case, a hollow plastic shell: modes at 1 : 2.76 : 5.40 of 340 Hz,
//          damped hard by the foam so it "thocks" instead of ringing
//   thump  low-passed noise under 420 Hz, the stem hitting the bottom of the housing
//   drop   a sine falling from 170 to 105 Hz over 40 ms, the weight of the press, felt more than heard
//   tick   a little band-passed noise at 2.2 kHz for 4 ms, the cap's edge meeting the plate, muted
//
// Every play shifts pitch by up to 1.5% and level by up to 10%, as a real keystroke would.
import { burst, defineSound, envelope, MATERIALS, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface ThockOptions {
  /** Lowest mode of the case in Hz. Default 340: a full-size cap on a dense case. */
  frequency?: number
  /** How long the case rings, in seconds. Default 0.045 (45 ms). */
  duration?: number
  /** Gain for this thock, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Weight of the low drop under the press, 0–1. Default 0.6. */
  depth?: number
  /** Semitone offset, e.g. +1 for a step up, −1 for a step down. Default 0. */
  pitch?: number
}

export const THOCK_DEFAULTS: Required<ThockOptions> = {
  frequency: 340,
  duration: 0.045,
  volume: 1,
  depth: 0.6,
  pitch: 0,
}

export const thock = defineSound<ThockOptions>({
  duration: 0.08,
  schedule(ac, destination, when, options) {
    const o = { ...THOCK_DEFAULTS, ...options }
    const shift = 2 ** (o.pitch / 12) * vary(0.015)
    const f = o.frequency * shift
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    // Case
    const last = ring(
      ac,
      out,
      when,
      f,
      [
        { ratio: m1, gain: 0.34, decay: d },
        { ratio: m2, gain: 0.1, decay: d * 0.38 },
        { ratio: m3, gain: 0.03, decay: d * 0.16 },
      ],
      0.0012,
    )
    if (last) last.onended = () => out.disconnect()

    // Thump
    burst(ac, out, when, { type: 'lowpass', frequency: 420, gain: 0.42, attack: 0.0008, decay: 0.024 })

    // Drop
    if (o.depth > 0) {
      const osc = ac.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(170 * shift, when)
      osc.frequency.exponentialRampToValueAtTime(105 * shift, when + 0.04)
      const gain = ac.createGain()
      envelope(gain.gain, when, 0.002, 0.3 * Math.min(1, o.depth), when + 0.05)
      osc.connect(gain).connect(out)
      osc.start(when)
      osc.stop(when + 0.06)
    }

    // Tick
    burst(ac, out, when, { type: 'bandpass', frequency: 2200, Q: 1, gain: 0.07, decay: 0.004 })
  },
})

/** Play the thock. Use it for a step up or down. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playThock(options?: ThockOptions, at?: SoundPlace) {
  playSound(thock, options, at)
}

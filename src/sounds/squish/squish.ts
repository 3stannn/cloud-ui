// Squish: a soft silicone key, like a button on a TV remote, giving under a fingertip.
// The toggle sound for icons that morph from one state to another: round and muted, with a
// little bend in pitch that rises as something turns on and sinks as it turns off.
//
//   dome   a sine at 330 Hz that bends by `bend` semitones over 50 ms as the silicone dome gives,
//          swelling in over 4 ms (rubber has no hard edge) and gone in 80 ms
//   skin   a faint second mode at 2.76× the dome, damped within 20 ms, the surface of the key
//   air    low-passed noise under 1.2 kHz, the air pushed out from under the dome
//
// Every play shifts pitch by up to 2% and level by up to 10%, as a real press would.
import { burst, defineSound, envelope, MATERIALS, playSound, vary, type SoundPlace } from '@/lib/sound'

export interface SquishOptions {
  /** Pitch of the dome in Hz. Default 330. */
  frequency?: number
  /** Semitones the pitch bends as the dome gives: up for on, down for off. Default 3. */
  bend?: number
  /** How long it takes to fade out, in seconds. Default 0.08 (80 ms). */
  duration?: number
  /** Gain for this squish, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset, e.g. −2 for off. Default 0. */
  pitch?: number
}

export const SQUISH_DEFAULTS: Required<SquishOptions> = {
  frequency: 330,
  bend: 3,
  duration: 0.08,
  volume: 1,
  pitch: 0,
}

export const squish = defineSound<SquishOptions>({
  duration: 0.11,
  schedule(ac, destination, when, options) {
    const o = { ...SQUISH_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.02)
    const end = f * 2 ** (o.bend / 12)
    const d = o.duration

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    const voice = (ratio: number, peak: number, decay: number) => {
      const osc = ac.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f * ratio, when)
      osc.frequency.exponentialRampToValueAtTime(end * ratio, when + 0.05)
      const gain = ac.createGain()
      envelope(gain.gain, when, 0.004, peak, when + decay)
      osc.connect(gain).connect(out)
      osc.start(when)
      osc.stop(when + decay + 0.01)
      return osc
    }

    // Dome
    const last = voice(1, 0.22, d)
    last.onended = () => out.disconnect()
    // Skin
    voice(MATERIALS.wood[1], 0.025, d * 0.25)
    // Air
    burst(ac, out, when, { type: 'lowpass', frequency: 1200, gain: 0.08, attack: 0.002, decay: 0.02 })
  },
})

/** Play the squish. Use it when an icon toggles. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playSquish(options?: SquishOptions, at?: SoundPlace) {
  playSound(squish, options, at)
}

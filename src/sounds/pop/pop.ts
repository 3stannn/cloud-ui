// Pop: a small air bubble bursting at the surface of water, soft and round, then fading away.
// The like sound for a heart or any toggle that should feel light and pleased, not mechanical.
//
//   bubble  a sine that climbs from 520 Hz to an octave above in 30 ms, the way a bubble's resonance
//           rises as it shrinks and closes, then fades out over 160 ms
//   shine   a quieter sine an octave above the bubble, gone in a third of the time, so it reads as wet
//   skin    band-passed noise at 2.4 kHz for 4 ms, the film of water breaking, barely there
//
// Every play shifts pitch by up to 2% and level by up to 10%, as a real bubble would.
import { burst, defineSound, envelope, playSound, vary, type SoundPlace } from '@/lib/sound'

export interface PopOptions {
  /** Pitch of the bubble when it starts, in Hz. Default 520. */
  frequency?: number
  /** Semitones the bubble climbs as it closes. Default 12, an octave. 0 for a flat pop. */
  rise?: number
  /** How long it takes to fade out, in seconds. Default 0.16 (160 ms). */
  duration?: number
  /** Gain for this pop, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset, e.g. −3 for unlike. Default 0. */
  pitch?: number
}

export const POP_DEFAULTS: Required<PopOptions> = {
  frequency: 520,
  rise: 12,
  duration: 0.16,
  volume: 1,
  pitch: 0,
}

export const pop = defineSound<PopOptions>({
  duration: 0.2,
  schedule(ac, destination, when, options) {
    const o = { ...POP_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.02)
    const top = f * 2 ** (o.rise / 12)
    const d = o.duration

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    const voice = (ratio: number, peak: number, decay: number) => {
      const osc = ac.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f * ratio, when)
      osc.frequency.exponentialRampToValueAtTime(top * ratio, when + 0.03)
      const gain = ac.createGain()
      // A 6 ms swell instead of a hard start, so it blooms rather than clicks.
      envelope(gain.gain, when, 0.006, peak, when + decay)
      osc.connect(gain).connect(out)
      osc.start(when)
      osc.stop(when + decay + 0.01)
      return osc
    }

    // Bubble
    const last = voice(1, 0.13, d)
    last.onended = () => out.disconnect()
    // Shine
    voice(2, 0.015, d * 0.33)
    // Skin
    burst(ac, out, when, { type: 'bandpass', frequency: 2400, Q: 1, gain: 0.012, attack: 0.001, decay: 0.004 })
  },
})

/** Play the pop. Use it on like. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playPop(options?: PopOptions, at?: SoundPlace) {
  playSound(pop, options, at)
}

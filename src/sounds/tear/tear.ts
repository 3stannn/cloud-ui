// Tear: a ticket ripping along its perforation, the stub coming off in one quick pull.
// It plays once, at the moment the paper gives, so it can be a little fuller than a click:
// a crisp, dry rip that speeds up as it goes and ends on a snap.
//
//   bridges  the paper left between the holes snapping one after another: tiny band-passed
//            clicks between 2.4 and 6 kHz, sparse at first and closer together as the rip runs
//   rustle   looped noise band-passed around 3 kHz, sweeping up as the sheet flexes and pulls apart
//   fwip     low-passed noise under 600 Hz, the stub swinging free through the air
//   snap     a last, louder bridge as the corner lets go
//
// Every play shifts pitch by up to 4%, level by up to 10%, and scatters the bridges anew,
// so no two tears sound alike.
import { burst, defineSound, envelope, noiseBuffer, playSound, vary, type SoundPlace } from '@/lib/sound'

export interface TearOptions {
  /** How long the rip takes, in seconds, up to 0.4. Default 0.2. */
  duration?: number
  /** How many bridges of paper snap along the way. Default 18. */
  bridges?: number
  /** Gain for this tear, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const TEAR_DEFAULTS: Required<TearOptions> = {
  duration: 0.2,
  bridges: 18,
  volume: 1,
  pitch: 0,
}

/** The longest rip in one play. */
const LONGEST = 0.4

export const tear = defineSound<TearOptions>({
  duration: LONGEST + 0.08,
  schedule(ac, destination, when, options) {
    const o = { ...TEAR_DEFAULTS, ...options }
    const run = Math.min(Math.max(o.duration, 0.06), LONGEST)
    const end = when + run
    const tune = 2 ** (o.pitch / 12) * vary(0.04)

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    // Bridges: spaced on a curve that bunches them toward the end, each nudged a little off it.
    const n = Math.max(2, Math.round(o.bridges))
    for (let i = 0; i < n; i++) {
      const t = Math.sqrt((i + 0.3 + Math.random() * 0.4) / n)
      burst(ac, out, when + t * run, {
        type: 'bandpass',
        frequency: (2400 + Math.random() * 3600) * tune,
        Q: 2.4,
        gain: (0.16 + Math.random() * 0.14) * (0.6 + 0.4 * t),
        decay: 0.003 + Math.random() * 0.004,
      })
    }

    // Rustle
    const noise = ac.createBufferSource()
    noise.buffer = noiseBuffer(ac)
    noise.loop = true
    const band = ac.createBiquadFilter()
    band.type = 'bandpass'
    band.Q.value = 0.9
    band.frequency.setValueAtTime(2200 * tune, when)
    band.frequency.exponentialRampToValueAtTime(4200 * tune, end)
    const rustle = ac.createGain()
    rustle.gain.value = 0
    rustle.gain.setValueAtTime(0, when)
    rustle.gain.linearRampToValueAtTime(0.08, when + run * 0.2)
    rustle.gain.linearRampToValueAtTime(0.2, end - 0.01)
    rustle.gain.linearRampToValueAtTime(0, end + 0.02)
    noise.connect(band).connect(rustle).connect(out)
    noise.start(when, Math.random() * noise.buffer.duration)
    noise.stop(end + 0.03)

    // Fwip: the stub's swing, rising out of the end of the rip.
    const air = ac.createBufferSource()
    air.buffer = noiseBuffer(ac)
    air.loop = true
    const low = ac.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 600 * tune
    const swing = ac.createGain()
    envelope(swing.gain, end - 0.02, 0.012, 0.16, end + 0.05)
    air.connect(low).connect(swing).connect(out)
    air.start(end - 0.02, Math.random() * air.buffer.duration)
    air.stop(end + 0.06)
    // The swing is the last thing to finish.
    air.onended = () => out.disconnect()

    // Snap
    burst(ac, out, end, { type: 'bandpass', frequency: 3200 * tune, Q: 1.4, gain: 0.3, decay: 0.01 })
  },
})

/** Play the tear. Use it when something is torn off, like a ticket's stub. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playTear(options?: TearOptions, at?: SoundPlace) {
  playSound(tear, options, at)
}

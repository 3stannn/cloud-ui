// Whirr: a receipt printer feeding paper, its small stepper motor spinning up, running and stopping
// while the paper slides out over the print head. One push of the feed; a receipt is a few in a row.
// It plays again and again while a receipt prints, so it is quiet and soft-edged: a purr, not a whine.
//
//   steps   the motor's pulses, 520 a second at full speed, each a tiny knock rung through the
//           plastic gear housing (a band around 2.2 kHz); they speed up and slow down with the paper
//   motor   the same pulses low-passed under 700 Hz, the body of the motor
//   paper   band-passed noise around 4.2 kHz, the paper sliding over the head, only while it moves
//   gears   a faint metal tick as the gears mesh, and a duller one as the motor stops on a step
//
// Every play shifts speed by up to 3% and level by up to 10%, so a run of pushes never sounds looped.
import { burst, defineSound, MATERIALS, noiseBuffer, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface WhirrOptions {
  /** How long the motor runs, in seconds, up to 0.56. Default 0.32: one push of a 2.4 s receipt. */
  duration?: number
  /** Motor steps a second at full speed, which sets the pitch. Default 520. */
  rate?: number
  /** Gain for this push, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const WHIRR_DEFAULTS: Required<WhirrOptions> = {
  duration: 0.32,
  rate: 520,
  volume: 1,
  pitch: 0,
}

/** The longest the motor runs in one play. A longer push still stops it here. */
const LONGEST = 0.56

const pulseWaves = new WeakMap<BaseAudioContext, PeriodicWave>()

/** A train of narrow pulses: nearly every harmonic at the same level, so each period lands as a short knock, the way a stepper moves. */
function pulses(ac: BaseAudioContext) {
  let wave = pulseWaves.get(ac)
  if (!wave) {
    const n = 40
    const width = 0.06
    const real = new Float32Array(n)
    for (let k = 1; k < n; k++) real[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * width)
    wave = ac.createPeriodicWave(real, new Float32Array(n))
    pulseWaves.set(ac, wave)
  }
  return wave
}

export const whirr = defineSound<WhirrOptions>({
  duration: LONGEST + 0.04,
  schedule(ac, destination, when, options) {
    const o = { ...WHIRR_DEFAULTS, ...options }
    const run = Math.min(Math.max(o.duration, 0.08), LONGEST)
    const end = when + run
    const top = o.rate * 2 ** (o.pitch / 12) * vary(0.03)
    const [m1, m2] = MATERIALS.metal

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    // Speed, like the paper: spins up over the first third, runs, and slows over the last part.
    const spin = (param: AudioParam) => {
      param.setValueAtTime(top * 0.45, when)
      param.exponentialRampToValueAtTime(top, when + run * 0.35)
      param.setValueAtTime(top, when + run * 0.7)
      param.exponentialRampToValueAtTime(top * 0.5, end)
    }
    // Level: quieter while slow, in quick and out soft, silent by the end.
    const swell = (param: AudioParam, peak: number) => {
      param.value = 0
      param.setValueAtTime(0, when)
      param.linearRampToValueAtTime(peak * 0.5, when + 0.012)
      param.linearRampToValueAtTime(peak, when + run * 0.35)
      param.setValueAtTime(peak, when + run * 0.7)
      param.linearRampToValueAtTime(0, end)
    }

    // Steps and motor
    const motor = ac.createOscillator()
    motor.setPeriodicWave(pulses(ac))
    spin(motor.frequency)
    const housing = ac.createBiquadFilter()
    housing.type = 'bandpass'
    housing.frequency.value = 2200
    housing.Q.value = 2.5
    const steps = ac.createGain()
    swell(steps.gain, 0.28)
    const body = ac.createBiquadFilter()
    body.type = 'lowpass'
    body.frequency.value = 700
    const hum = ac.createGain()
    swell(hum.gain, 0.07)
    motor.connect(housing).connect(steps).connect(out)
    motor.connect(body).connect(hum).connect(out)
    motor.start(when)
    motor.stop(end + 0.01)

    // Paper
    const noise = ac.createBufferSource()
    noise.buffer = noiseBuffer(ac)
    noise.loop = true
    const slide = ac.createBiquadFilter()
    slide.type = 'bandpass'
    slide.frequency.value = 4200
    slide.Q.value = 0.8
    const paper = ac.createGain()
    swell(paper.gain, 0.03)
    noise.connect(slide).connect(paper).connect(out)
    noise.start(when, Math.random() * noise.buffer.duration)
    noise.stop(end + 0.01)

    // Gears: meshing as it starts, then settling on a step as it stops
    ring(ac, out, when, 1800 * vary(0.03), [
      { ratio: m1, gain: 0.05, decay: 0.012 },
      { ratio: m2, gain: 0.025, decay: 0.008 },
    ])
    burst(ac, out, when, { type: 'bandpass', frequency: 3000, Q: 1, gain: 0.06, decay: 0.006 })
    const last = ring(ac, out, end, 1400 * vary(0.03), [
      { ratio: m1, gain: 0.03, decay: 0.02 },
      { ratio: m2, gain: 0.012, decay: 0.01 },
    ])
    burst(ac, out, end, { type: 'lowpass', frequency: 600, gain: 0.08, attack: 0.001, decay: 0.02 })
    if (last) last.onended = () => out.disconnect()
  },
})

/** Play one push of the whirr. Use it each time a printer feeds paper. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playWhirr(options?: WhirrOptions, at?: SoundPlace) {
  playSound(whirr, options, at)
}

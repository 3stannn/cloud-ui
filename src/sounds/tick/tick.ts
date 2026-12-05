// Tick: a soft, rounded lift, like a small felt-tipped peg raised off a wooden table. The step
// sound for something checked off: a task, a step of an agent's work. Made like the lift, but
// softer and lighter, so a run of finished steps reads as small things set aside, not knocks.
//
//   body    a felt-on-wood ring at 1 : 2.76 of 420 Hz, a little above the lift, the upper mode
//           kept faint, with the pitch rising 8% as it comes away
//   felt    a 5 ms swell rather than a strike, so there is no click at the front
//   air     a breath of low-passed noise under 500 Hz, the peg leaving the felt
//
// Every play shifts pitch by up to 2% and level by up to 10%, as a real hand would.
import { burst, defineSound, envelope, MATERIALS, playSound, vary, type SoundPlace } from '@/lib/sound'

export interface TickOptions {
  /** Lowest mode of the wood in Hz. Default 420: above the lift, for a smaller, lighter thing. */
  frequency?: number
  /** How long the body rings, in seconds. Default 0.06 (60 ms). */
  duration?: number
  /** Gain for this tick, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const TICK_DEFAULTS: Required<TickOptions> = {
  frequency: 420,
  duration: 0.06,
  volume: 1,
  pitch: 0,
}

export const tick = defineSound<TickOptions>({
  duration: 0.08,
  schedule(ac, destination, when, options) {
    const o = { ...TICK_DEFAULTS, ...options }
    const f = o.frequency * 2 ** (o.pitch / 12) * vary(0.02)
    const d = o.duration
    const [m1, m2] = MATERIALS.wood

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    // Body, with its pitch rising as it comes away
    const modes = [
      { ratio: m1, gain: 0.22, decay: d },
      { ratio: m2, gain: 0.04, decay: d * 0.35 },
    ]
    let last: OscillatorNode | null = null
    for (const m of modes) {
      const osc = ac.createOscillator()
      osc.frequency.setValueAtTime(f * m.ratio, when)
      osc.frequency.exponentialRampToValueAtTime(f * m.ratio * 1.08, when + m.decay)
      const gain = ac.createGain()
      envelope(gain.gain, when, 0.005, m.gain, when + m.decay)
      osc.connect(gain).connect(out)
      osc.start(when)
      osc.stop(when + m.decay + 0.01)
      last ??= osc
    }
    if (last) last.onended = () => out.disconnect()

    // Air
    burst(ac, out, when, { type: 'lowpass', frequency: 500, gain: 0.06, attack: 0.004, decay: 0.02 })
  },
})

/** Play the tick. Use it when a step is checked off. It plays from where it happens on screen; pass `at` to place it yourself. */
export function playTick(options?: TickOptions, at?: SoundPlace) {
  playSound(tick, options, at)
}

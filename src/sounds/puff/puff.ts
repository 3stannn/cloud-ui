// Puff: a soft breath of air, like blowing out a candle, or a handful of flour tossed up.
// The sound of something light scattering or gathering: blown out, it bursts and falls away;
// drawn in, it swells, rises and stops short, as things rush back together.
//
//   breath  band-passed noise around 1.6 kHz that sweeps down 18 semitones as it blows out,
//           or up as it draws in, so it moves like air rather than hissing in place
//   body    low-passed noise under 500 Hz, the weight of the air, fading at twice the speed
//
// Every play shifts pitch by up to 4%, length by up to 5% and level by up to 10%, as a real breath would.
import { defineSound, playSound, vary, type SoundPlace } from '@/lib/sound'

export interface PuffOptions {
  /** out: a quick burst that falls away. in: a swell that rises and stops short. Default 'out'. */
  direction?: 'out' | 'in'
  /** Where the breath starts blowing out, or ends drawing in, in Hz. Default 1600. */
  frequency?: number
  /** How far the breath sweeps, in semitones. Default 18. */
  sweep?: number
  /** How long it lasts, in seconds. Default 0.28 (280 ms). */
  duration?: number
  /** Gain for this puff, 0–1, on top of the global volume. Default 1. */
  volume?: number
  /** Semitone offset. Default 0. */
  pitch?: number
}

export const PUFF_DEFAULTS: Required<PuffOptions> = {
  direction: 'out',
  frequency: 1600,
  sweep: 18,
  duration: 0.28,
  volume: 1,
  pitch: 0,
}

// A breath is longer than the shared 80 ms noise, and looping that would flutter. Half a second, cached per context.
const breathCache = new WeakMap<BaseAudioContext, AudioBuffer>()
function breathNoise(ac: BaseAudioContext) {
  let buf = breathCache.get(ac)
  if (!buf) {
    buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.5), ac.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    breathCache.set(ac, buf)
  }
  return buf
}

export const puff = defineSound<PuffOptions>({
  duration: 0.5,
  schedule(ac, destination, when, options) {
    const o = { ...PUFF_DEFAULTS, ...options }
    const top = o.frequency * 2 ** (o.pitch / 12) * vary(0.04)
    const low = top * 2 ** (-o.sweep / 12)
    const d = Math.min(o.duration * vary(0.05), 0.48)
    const drawIn = o.direction === 'in'

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    const noise = ac.createBufferSource()
    noise.buffer = breathNoise(ac)

    const layer = (type: BiquadFilterType, from: number, to: number, Q: number, peak: number, length: number) => {
      const filter = ac.createBiquadFilter()
      filter.type = type
      filter.Q.value = Q
      filter.frequency.setValueAtTime(from, when)
      filter.frequency.exponentialRampToValueAtTime(to, when + length)
      const gain = ac.createGain()
      const g = gain.gain
      if (drawIn) {
        // Swell in, then stop short: the pieces arriving.
        g.setValueAtTime(0.0001, when)
        g.exponentialRampToValueAtTime(peak, when + length * 0.88)
        g.linearRampToValueAtTime(0, when + length)
      } else {
        // Out in 12 ms, then fall away.
        g.setValueAtTime(0, when)
        g.linearRampToValueAtTime(peak, when + 0.012)
        g.exponentialRampToValueAtTime(peak * 0.001, when + length)
        g.linearRampToValueAtTime(0, when + length + 0.004)
      }
      noise.connect(filter).connect(gain).connect(out)
    }

    // Breath
    layer('bandpass', drawIn ? low : top, drawIn ? top : low, 0.9, 0.42, d)
    // Body: drawn in, it comes in under the breath at full length; blown out, it is gone at half.
    layer('lowpass', 500, 260, 0.5, 0.14, drawIn ? d : d * 0.5)

    noise.onended = () => out.disconnect()
    noise.start(when, Math.random() * (0.5 - d - 0.01))
    noise.stop(when + d + 0.01)
  },
})

/** Play the puff. Use it when something light scatters (out) or gathers (in). It plays from where it happens on screen; pass `at` to place it yourself. */
export function playPuff(options?: PuffOptions, at?: SoundPlace) {
  playSound(puff, options, at)
}

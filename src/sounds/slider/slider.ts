// Slider: a small brass detent, like the crown of a watch clicking round, one notch per bar.
// The drag sound for a stepped slider. It plays in quick runs, so it is the shortest sound
// in the set, and it travels between the speakers with the value as you drag.
//
//   metal  the pawl's ring, modelled as a small metal part: inharmonic modes at 1 : 2.32 : 4.25
//          of 2100 Hz, damped within 18 ms
//   snap   high-passed noise above 5 kHz for 3 ms, the pawl dropping into its notch
//   seat   a little band-passed noise at 900 Hz, the notch's housing taking the knock
//
// The pitch follows `position` (0–1), climbing `range` semitones from one end to the other,
// so you can hear where you are while dragging without looking.
import { burst, defineSound, MATERIALS, playSound, ring, vary, type SoundPlace } from '@/lib/sound'

export interface SliderOptions {
  /** Where the slider is, 0–1. Sets the pitch inside `range`. Default 0. */
  position?: number
  /** Lowest mode of the metal in Hz at position 0. Default 2100: a small brass part. */
  frequency?: number
  /** Semitones the pitch climbs from position 0 to 1. Default 2. 0 for a flat tick. */
  range?: number
  /** How long the metal rings, in seconds. Default 0.018 (18 ms). */
  duration?: number
  /** Gain for this tick, 0–1, on top of the global volume. Default 0.6. */
  volume?: number
  /** The pawl's snap into the notch, 0–1. Default 0.5. */
  snap?: number
  /** Extra semitone offset, e.g. −2 for a secondary slider. Default 0. */
  pitch?: number
}

export const SLIDER_DEFAULTS: Required<SliderOptions> = {
  position: 0,
  frequency: 2100,
  range: 2,
  duration: 0.018,
  volume: 0.6,
  snap: 0.5,
  pitch: 0,
}

export const slider = defineSound<SliderOptions>({
  duration: 0.03,
  schedule(ac, destination, when, options) {
    const o = { ...SLIDER_DEFAULTS, ...options }
    const position = Math.min(1, Math.max(0, o.position))
    const f = o.frequency * 2 ** ((o.pitch + position * o.range) / 12) * vary(0.008)
    const d = o.duration
    const [m1, m2, m3] = MATERIALS.metal

    const out = ac.createGain()
    out.gain.value = o.volume * vary(0.1)
    out.connect(destination)

    // Metal
    const last = ring(ac, out, when, f, [
      { ratio: m1, gain: 0.16, decay: d },
      { ratio: m2, gain: 0.09, decay: d * 0.7 },
      { ratio: m3, gain: 0.04, decay: d * 0.45 },
    ])
    if (last) last.onended = () => out.disconnect()

    // Snap
    if (o.snap > 0) burst(ac, out, when, { type: 'highpass', frequency: 5000, gain: 0.3 * o.snap, decay: 0.003 })

    // Seat
    burst(ac, out, when, { type: 'bandpass', frequency: 900, Q: 1.2, gain: 0.12, attack: 0.0005, decay: 0.007 })
  },
})

/**
 * Play one slider tick. Pass `position` (0–1) so the pitch follows the value. It plays from
 * the point on screen the value has reached, so it travels between the speakers as you drag;
 * pass `at` to place it yourself.
 */
export function playSlider(options?: SliderOptions, at?: SoundPlace) {
  playSound(slider, options, at ?? placeOnSlider(options?.position ?? 0))
}

/**
 * The point `position` has reached along the focused slider's track (its first child, the
 * row of bars). Taken from `position`, not the DOM, which hasn't re-rendered yet mid-drag.
 */
function placeOnSlider(position: number): SoundPlace | undefined {
  if (typeof document === 'undefined') return undefined
  const el = document.activeElement
  if (el?.getAttribute('role') !== 'slider') return undefined
  return { element: el.firstElementChild ?? el, fraction: position }
}

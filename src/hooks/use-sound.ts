import { useCallback, useSyncExternalStore } from 'react'
import { playSound, soundStore, type Sound, type SoundPlace } from '@/lib/sound'
import { playClick, type ClickOptions } from '@/sounds/click/click'

/**
 * Play sounds and read or change the global sound preferences.
 *
 *   const { click, play, enabled, setEnabled } = useSound()
 *   <li onClick={() => { select(item); click() }}>
 *   click({ pitch: 2 })  // a little higher, e.g. for "on"
 *   play(mySound)        // any sound made with defineSound()
 *   play(mySound, undefined, -0.5)  // placed left of centre (it follows the pointer otherwise)
 */
export function useSound() {
  const prefs = useSyncExternalStore(soundStore.subscribe, soundStore.get, soundStore.getServer)
  const click = useCallback((options?: ClickOptions, at?: SoundPlace) => playClick(options, at), [])
  const play = useCallback(<O,>(sound: Sound<O>, options?: O, at?: SoundPlace) => playSound(sound, options, at), [])
  const setEnabled = useCallback((enabled: boolean) => soundStore.set({ enabled }), [])
  const setVolume = useCallback((volume: number) => soundStore.set({ volume }), [])
  return { click, play, enabled: prefs.enabled, volume: prefs.volume, setEnabled, setVolume }
}

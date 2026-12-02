# CloudUI

Synthesized UI sounds for React, built on the Web Audio API. No audio files: every sound is a few lines of code you copy into your project and own.

Components are being added one at a time, monochrome, starting with Button. Components have no sound unless one is added on purpose.

## Install

CloudUI needs React 19 and Tailwind CSS v4.

```sh
npm i cloud-ui
# or: pnpm add cloud-ui / yarn add cloud-ui / bun add cloud-ui
```

Add the styles to your main CSS file, right after Tailwind:

```css
@import "tailwindcss";
@import "cloud-ui/styles";
```

Use the components:

```tsx
import { Button } from 'cloud-ui'

function App() {
  return <Button>My Button</Button>
}
```

## Publish the package

```sh
npm run build:lib   # builds lib/ (index.js, types, styles.css)
npm pack            # optional: a .tgz to install into a test app first
npm publish         # runs typecheck and build:lib first
```

`src/index.ts` lists everything the package exports. `lib/styles.css` is made from `src/styles/cloud-ui.css` plus any component CSS, with an `@source` line so the user's Tailwind builds the classes the components use.

## Run the playground

```sh
npm install
npm run dev
```

- **Icons** (`/icons`): every Lucide icon as a Soft Icon (soft or line), then the hand-made Soft Icon set, then a maker that turns any two icons into a pair with the code to copy. Press any icon to see it morph.
- **Components** (`/`): a grid of live component cards, then get started. Each card works in place and plays its sound (press the button, move down the menu, drag the slider). Its background or name opens `/components/<id>`: live preview (light or dark, full screen), options, usage and source. Add a component as its own folder in `src/components` (see Folder layout).

## Folder layout

Every component and every sound has its own folder, named after it, holding only the files it needs:

```
src/components/button/
  button.tsx         the component (what gets copied)
  button.docs.tsx    its demo and Components-page entry (docs site only)

src/sounds/click/
  click.ts           the sound (what gets copied)
  click.docs.tsx     its docs entry (docs site only)
```

If a component needs its own CSS, put `<name>.css` in its folder and import it from `<name>.tsx`; the code viewer and `npm run add` pick it up. No empty files: a folder only has what that piece uses.

The docs site finds new folders by itself (`src/docs/registry.ts` globs every `*.docs` file), so adding one is just adding its folder.

## Use a component or sound in your project

```sh
npm run add -- button --to ../my-app/src
npm run add -- click --to ../my-app/src
npm run add -- all --to ../my-app/src
npm run add -- --list
```

The script copies the folder (without its `.docs` file) and follows imports, so `click` also brings `lib/sound.ts`. Imports use the `@/` alias for `src/`: add `"paths": { "@/*": ["./src/*"] }` to tsconfig and the same alias to your bundler.

## Sounds

Sounds are synthesized with the Web Audio API, so there are no audio files. `src/lib/sound.ts` is the engine (shared context, global mute and volume, stereo placement, offline rendering, `.wav` export, and the envelope, noise and material helpers). Each sound is a folder in `src/sounds/`.

Add a sound:

1. Create `src/sounds/<name>/<name>.ts`:
   ```ts
   import { defineSound, envelope } from '@/lib/sound'

   export const pop = defineSound({
     duration: 0.08, // seconds, tail included
     schedule(ac, destination, when) {
       const osc = ac.createOscillator()
       const gain = ac.createGain()
       envelope(gain.gain, when, 0.002, 0.5, when + 0.07)
       osc.connect(gain).connect(destination)
       osc.start(when)
       osc.stop(when + 0.08)
     },
   })
   ```
2. Create `src/sounds/<name>/<name>.docs.tsx` that default-exports a `SoundEntry` (name, category, description and specs; see `click.docs.tsx`). Wire it into a component's card on the Components page so people can hear it.
3. Play it anywhere with `playSound(pop)` or `useSound().play(pop)`.

### Foley and placement

Every sound is quiet foley, modelled on a real material rather than drawn as a beep. Two helpers in `src/lib/sound.ts` do the modelling:

- `ring(ac, out, when, frequency, modes)`: modal synthesis, the way a struck object resonates. Each mode is a sine with its own level and decay, using the mode ratios of real objects (`MATERIALS.wood`, `MATERIALS.metal`). Higher modes always die out first.
- `burst(ac, out, when, { type, frequency, Q, gain, decay })`: filtered noise for the surface: a contact, a scrape, a rustle.

Each play also shifts pitch and level by a hair (`vary()`), because nothing real sounds the same twice.

Every sound plays from where it happens on screen, between your speakers: a button on the left of the page sounds from the left, and the slider's tick travels left to right with its value as you drag. By default `playSound` follows the pointer, or from the keyboard the focused element; `playSlider` follows the point the value has reached along the track. Pass a place as the last argument to set it yourself:

```ts
playClick(undefined, -0.5)              // a pan, -1 (left) to 1 (right)
playClick(undefined, { x: e.clientX })  // a point on screen, in px
playClick(undefined, buttonRef.current) // an element's middle
playClick(undefined, { element: trackRef.current, fraction: 0.25 })  // a quarter of the way along it
playClick(undefined, 0)                 // dead centre
```

The edges of the screen go 80% of the way to each speaker, so nothing sounds like it is in one ear.

### The click

`src/sounds/click/click.ts` is the select sound: a quiet tap on hardwood, like a fingertip pressing a small maple key.

| Layer | What it is |
|---|---|
| Wood | The key's ring, modelled as a free wooden bar: modes at **1 : 2.76 : 5.40** of **1250 Hz**, each higher one dying out faster, so it "tocks" rather than "pings". |
| Contact | Band-passed noise at 3 kHz for 6 ms, the hard edge of the fingertip landing. |
| Weight | Low-passed noise under 600 Hz, the press itself. |

The wood rings for **50 ms**.

```ts
import { playClick } from '@/sounds/click/click'

playClick()                      // the default select click
playClick({ pitch: 2 })          // a little higher, e.g. toggle on
playClick({ frequency: 900, duration: 0.07, contact: 0.3 })  // a bigger, softer block
```

`useSound()` gives you `click()` plus the global `enabled` and `volume`, saved in localStorage.

### The hover

`src/sounds/hover/hover.ts` plays when the pointer enters something pressable: a soft wooden tap through felt, like a fingertip landing lightly on a felt-covered key. It fires far more often than the click, so it is lower, rounder and quieter, with no hard edge:

| Layer | What it is |
|---|---|
| Wood | The key's ring, modelled as a free wooden bar: modes at **1 : 2.76 : 5.40** of **880 Hz**, ringing for **45 ms**. |
| Felt | The felt slows the strike to about 3 ms, which barely excites the higher modes. That missing brightness is what makes it soft. |
| Puff | A little low-passed noise under 1.2 kHz, the felt pressing down. |

```ts
import { playHover } from '@/sounds/hover/hover'

<Button onPointerEnter={(e) => e.pointerType === 'mouse' && playHover()}>Hover me</Button>
playHover({ pitch: -2 })         // a little lower, e.g. for a ghost button
playHover({ felt: 1 })           // softer still
```

Browsers keep audio locked until the first click or key press, so hover is silent until then. Only play it for `pointerType === 'mouse'`: touch has no hover, and a tap would play it on top of the click.

### The slider

`src/sounds/slider/slider.ts` is a detent for dragging a stepped slider: a small brass pawl, like a watch crown clicking round, one notch each time a bar lights up. It comes in quick runs, so it is the shortest sound in the set:

| Layer | What it is |
|---|---|
| Metal | The pawl's ring, modelled as a small metal part: inharmonic modes at **1 : 2.32 : 4.25** of **2100 Hz**, damped within **18 ms**. |
| Snap | High-passed noise above 5 kHz for 3 ms, the pawl dropping into its notch. |
| Seat | A little band-passed noise at 900 Hz, the housing taking the knock. |

The pitch follows `position` (0–1), climbing **2 semitones** from one end of the range to the other, and the sound moves between the speakers with the value, so you can hear where you are without looking. During a fast drag, ticks closer than 18 ms apart are dropped by the engine, which keeps a sweep from turning into a buzz.

```ts
import { playSlider } from '@/sounds/slider/slider'

<Slider onTickChange={(lit, ticks) => playSlider({ position: lit / ticks })} />
playSlider({ position: 0.5, range: 0 })   // a flat tick, same pitch everywhere
```

`npm run add -- slider` copies both the Slider component and this sound.

### The thock

`src/sounds/thock/thock.ts` is the step sound for counters: a deep, muted keystroke, like a lubed switch bottoming out on a foam-filled keyboard. It is lower and rounder than the click, so a step reads as a heavier press:

| Layer | What it is |
|---|---|
| Case | The keycap and case, a hollow plastic shell: modes at **1 : 2.76 : 5.40** of **340 Hz**, damped hard by the foam within **45 ms**. |
| Thump | Low-passed noise under 420 Hz, the stem hitting the bottom of the housing. |
| Drop | A sine falling from 170 to 105 Hz over 40 ms, the weight of the press. |
| Tick | Band-passed noise at 2.2 kHz for 4 ms, the cap's edge meeting the plate, muted. |

Pass the step's direction as `pitch` so up sounds a semitone higher than down:

```ts
import { playThock } from '@/sounds/thock/thock'

<RollingCounter onValueChange={(value, direction) => playThock({ pitch: direction })} />
playThock({ depth: 0 })          // no low drop, a lighter switch
```

`npm run add -- rolling-counter thock` copies the counter and this sound.

### The ding and the buzz

`src/sounds/ding/ding.ts` is the accept sound and `src/sounds/buzz/buzz.ts` the reject sound, a pair: one lifts, one falls.

| Ding | What it is |
|---|---|
| Bar | Two strikes on a small aluminium bar, a free bar's modes at **1 : 2.76 : 5.40** of **1046.5 Hz** (C6), ringing for **320 ms**. |
| Lift | The second strike **70 ms** later, **7 semitones** up (G6), a touch louder. |
| Mallet | Band-passed noise at 4 kHz for 3 ms, a hard rubber mallet. |

| Buzz | What it is |
|---|---|
| Body | A wooden board behind a rubber pad: modes at **1 : 2.76 : 5.40** of **210 Hz**, damped within **60 ms**. |
| Squash | The pad slows the strike to 2 ms, so there is no hard edge. |
| Drop and thud | A sine falling from 150 to 90 Hz, and low-passed noise under 350 Hz. |
| Settle | A second knock **75 ms** later, 2 semitones lower at 60% level. |

```ts
import { playDing } from '@/sounds/ding/ding'
import { playBuzz } from '@/sounds/buzz/buzz'

<OtpInput verify={checkCode} onResult={(accepted) => (accepted ? playDing() : playBuzz())} />
playDing({ interval: 4 })        // a major third instead of a fifth
playBuzz({ knocks: 1 })          // one knock, no settle
```

`npm run add -- otp-input ding buzz` copies the OTP input and both sounds.

### The pop

`src/sounds/pop/pop.ts` is the like sound: a small air bubble bursting at the surface of water, soft and round, then fading away. It is the softest sound in the set, with a 6 ms swell instead of a hard start, so a like blooms rather than clicks:

| Layer | What it is |
|---|---|
| Bubble | A sine that climbs from **520 Hz** to an octave above in **30 ms**, as a bubble's resonance rises while it closes, then fades out over **160 ms**. |
| Shine | A quieter sine an octave above, gone in a third of the time, so it reads as wet. |
| Skin | Band-passed noise at 2.4 kHz for 4 ms, the film of water breaking. |

Play it as is on like, and lower and softer on unlike:

```ts
import { playPop } from '@/sounds/pop/pop'

<LikeButton count={128} onLikedChange={(liked) => playPop(liked ? undefined : { pitch: -3, volume: 0.6 })}>Like</LikeButton>
playPop({ rise: 0 })             // a flat pop, no climb
```

`npm run add -- like-button pop` copies the like button and this sound.

### The twinkle

`src/sounds/twinkle/twinkle.ts` is the rating sound: the steel tines of a music box plucked one after another, a rising run with one note per star. How many stars you give is how far the run climbs, so one star is a single short, dark pluck and five is the whole run, brighter and ringing longer, with a glint on top:

| Layer | What it is |
|---|---|
| Tine | A steel tongue clamped at one end: a clamped bar's modes at **1 : 6.27 : 17.55** of **784 Hz** (G5), the stiff overtones gone in a few ms. |
| Pluck | High-passed noise above 6 kHz for 2 ms, the pin letting go of the tine. |
| Run | One note per star, **50 ms** apart, up a major pentatonic: G5 B5 D6 E6 G6 for stars 1 to 5. |
| Glint | At full marks only, two faint plucks an octave and a twelfth above the last note. |

The rating sets more than the length of the run. The overtones, the ring (**310 to 600 ms** for a last note) and the level all grow with it, so a low rating sounds muted and a high one bright. Zero, a cleared rating, is one soft pluck below the run. The Rating's stars pop at the same pace as the notes, so each star lands with its note:

```ts
import { playTwinkle } from '@/sounds/twinkle/twinkle'

<Rating label="Rate this" onValueChange={(stars) => playTwinkle({ stars })} />
<Rating max={10} onValueChange={(stars) => playTwinkle({ stars, max: 10 })} />   // still one octave, played faster
playTwinkle({ stars: 5, pitch: -5 })   // the whole run a fourth lower
```

`npm run add -- rating twinkle` copies the rating and this sound.

### The squish

`src/sounds/squish/squish.ts` is the toggle sound for Soft Icon: a soft silicone key giving under a fingertip, like a button on a TV remote. It bends in pitch as the dome gives, up as an icon turns on and down as it turns off, so the sound moves the same way the shape does:

| Layer | What it is |
|---|---|
| Dome | A sine at **330 Hz** that bends by **3 semitones** over **50 ms**, swelling in over 4 ms and gone in **80 ms**. |
| Skin | A faint second mode at 2.76x the dome, damped within 20 ms. |
| Air | Low-passed noise under 1.2 kHz, the air pushed out from under the dome. |

```ts
import { SoftIcon, softIcons } from '@/components/soft-icon/soft-icon'
import { playSquish } from '@/sounds/squish/squish'

<SoftIcon icon={softIcons.play} aria-label="Play" onPressedChange={(on) => playSquish(on ? undefined : { bend: -3, pitch: -2 })} />
```

Soft Icon ships nine pairs in `softIcons` (menu, play, theme, spark, lock, expand, music, add, volume). Make your own with `{ from: [...paths], to: [...paths] }` on a 24 x 24 grid: path n of `from` morphs into path n of `to`, and extras on either side shrink away. Add `match: 'nearest'` for two icons that weren't drawn to go together, so each part pairs with the closest part of a similar size. The morph runs on a spring and jumps straight to the end state when reduced motion is on.

The soft look (the default `variant`) works out how to draw any icon solid:

| Part | Soft look |
|---|---|
| A closed shape | Filled, with corners rounded by a thick stroke. |
| Anything lying inside a filled shape | Cut out of it: the check in a circle, the lines on a page, the pupil of an eye (as a ring, so the pupil stays solid). |
| A line that runs into a filled shape | Drawn with a gap cut around it, like the slash of an "off" icon. A line that only touches the edge, like a lock's shackle, is left alone. |
| Any other line | A line. |

`variant="line"` draws everything as outlines at Lucide's weight. `pressedVariant` changes the look when pressed, so the same icon can fill in like a star or a bookmark: `<SoftIcon icon={{ from: star, to: star }} variant="line" pressedVariant="soft" />`.

The **Icons** page (`/icons`) shows all 2,000+ Lucide icons as Soft Icons. Pressing one turns it into its other state, found from Lucide's names: a known opposite (sun and moon, play and pause), its other state (bell and bell-off, lock and lock-open, circle and circle-check), or one word swapped (arrow-up and arrow-down, zoom-in and zoom-out). Icons without one fill in or empty out. Lucide leaves a gap in a shape where a badge or slash crosses it, so for the soft look the page swaps those pieces for the whole shape of the icon they come from (bell-check uses bell's outline), and the soft look cuts the gap itself. Tiles become live as they scroll into view. Below the set, **Make your own** turns any two icons into a pair: pick a start and an end, press the preview to watch it morph, and copy a snippet with the paths inlined (in the soft or line style you picked), so it needs nothing else installed.

`npm run add -- soft-icon squish` copies the icons and this sound.

## What's inside

**Engine** (`src/lib/sound.ts`): shared AudioContext, global mute and volume, stereo placement, offline rendering, `.wav` export, envelope, noise and material helpers.

**Components** (`src/components/<name>/`): Accordion, Alert, Avatar, Badge, Button, Checkbox, Color Picker, Copy Button, Dropdown, Input, Kbd, Like Button, Modal, Number Field, OTP Input, Pagination, Popover, Progress Bar, Radio Group, Rating, Rim Button, Rolling Counter, Segmented Control, Select, Separator, Skeleton, Slider, Soft Icon, Spinner, Status Dot, Tabs, Textarea, Toast, Toggle, Tooltip.

**Sounds** (`src/sounds/<name>/`): Buzz, Click, Ding, Hover, Pop, Slider, Squish, Thock, Twinkle.

**Hooks** (`src/hooks`): useSound, plus the small helpers the playground uses.

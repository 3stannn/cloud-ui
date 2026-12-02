// Docs for Rating: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { playTwinkle } from '@/sounds/twinkle/twinkle'
import { Rating, type RatingProps } from './rating'

/** The run climbs as far as the stars given; clearing plays one soft pluck. */
const onValueChange = (stars: number) => playTwinkle({ stars })

const AVERAGE = 4.5

function RatingDemo({ options }: { options: OptionValues }) {
  const size = options.size as RatingProps['size']
  const color = options.color as RatingProps['color']
  if (options.readOnly === 'on') return <Rating readOnly value={AVERAGE} size={size} color={color} />
  return <Rating label="Rate this" defaultValue={3} size={size} color={color} onValueChange={onValueChange} />
}

/** The card on the Components page: the one you can pick from, in yellow with its glow, and with its sound. */
function RatingThumb() {
  return <Rating label="Rate this" defaultValue={3} color="yellow" onValueChange={onValueChange} />
}

const rating: ComponentEntry = {
  id: 'rating',
  name: 'Rating',
  category: 'Forms',
  file: 'components/rating/rating.tsx',
  description:
    'A row of stars to rate something. Picking one fills the row in a ripple while a music box plucks a note per star, so more stars climb higher and ring brighter.',
  options: [
    {
      id: 'size',
      label: 'Size',
      default: 'md',
      choices: [
        { value: 'sm', label: 'Small' },
        { value: 'md', label: 'Medium' },
        { value: 'lg', label: 'Large' },
      ],
    },
    {
      id: 'color',
      label: 'Color',
      default: 'neutral',
      choices: [
        { value: 'neutral', label: 'Neutral' },
        { value: 'yellow', label: 'Yellow' },
      ],
    },
    {
      id: 'readOnly',
      label: 'Read only',
      default: 'off',
      choices: [
        { value: 'off', label: 'Off' },
        { value: 'on', label: 'On' },
      ],
    },
  ],
  sound: 'twinkle',
  Demo: RatingDemo,
  Thumb: RatingThumb,
  usage: (values) => {
    const size = values.size && values.size !== 'md' ? ` size="${values.size}"` : ''
    const color = values.color && values.color !== 'neutral' ? ` color="${values.color}"` : ''
    if (values.readOnly === 'on')
      return `import { Rating } from '@/components/rating/rating'

<Rating readOnly value={${AVERAGE}}${size}${color} />`
    return `import { Rating } from '@/components/rating/rating'
import { playTwinkle } from '@/sounds/twinkle/twinkle'

<Rating
  label="Rate this"
  defaultValue={3}${[size, color].filter(Boolean).map((a) => `\n ${a}`).join('')}
  onValueChange={(stars) => playTwinkle({ stars })}
/>`
  },
}

export default rating

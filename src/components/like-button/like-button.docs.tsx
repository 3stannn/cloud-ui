// Docs for Like Button: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { playPop } from '@/sounds/pop/pop'
import { LikeButton, type LikeButtonProps } from './like-button'

const COUNT = 128

/** A pop on like, lower and softer on unlike. */
const onLikedChange = (liked: boolean) => playPop(liked ? undefined : { pitch: -3, volume: 0.6 })

/** The picked options as props for the pill beside the heart. */
function props(options: OptionValues) {
  return {
    size: options.size as LikeButtonProps['size'],
    label: options.label === 'on',
    count: options.count === 'on',
  }
}

function LikeButtonDemo({ options }: { options: OptionValues }) {
  const p = props(options)
  return (
    <div className="flex items-center gap-3">
      <LikeButton aria-label="Like" size={p.size} onLikedChange={onLikedChange} />
      {(p.label || p.count) && (
        <LikeButton
          aria-label={p.label ? undefined : 'Like'}
          size={p.size}
          count={p.count ? COUNT : undefined}
          onLikedChange={onLikedChange}
        >
          {p.label ? 'Like' : undefined}
        </LikeButton>
      )}
    </div>
  )
}

const onOff = [
  { value: 'on', label: 'On' },
  { value: 'off', label: 'Off' },
]

const likeButton: ComponentEntry = {
  id: 'like-button',
  name: 'Like Button',
  category: 'Actions',
  file: 'components/like-button/like-button.tsx',
  description: 'A heart that toggles like on and off, on its own or as a pill with a label and count. Liking fills it and pops it out with a fading ring.',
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
    { id: 'label', label: 'Label', default: 'on', choices: onOff },
    { id: 'count', label: 'Count', default: 'on', choices: onOff },
  ],
  sound: 'pop',
  Demo: LikeButtonDemo,
  usage: (values) => {
    const p = props(values)
    const size = p.size && p.size !== 'md' ? ` size="${p.size}"` : ''
    const sound = 'onLikedChange={(liked) => playPop(liked ? undefined : { pitch: -3, volume: 0.6 })}'
    const icon = `<LikeButton aria-label="Like"${size} ${sound} />`
    let pill = ''
    if (p.label || p.count) {
      const attrs = `${p.label ? '' : ' aria-label="Like"'}${size}${p.count ? ` count={${COUNT}}` : ''} ${sound}`
      pill = p.label ? `\n<LikeButton${attrs}>Like</LikeButton>` : `\n<LikeButton${attrs} />`
    }
    return `import { LikeButton } from '@/components/like-button/like-button'
import { playPop } from '@/sounds/pop/pop'

${icon}${pill}`
  },
}

export default likeButton

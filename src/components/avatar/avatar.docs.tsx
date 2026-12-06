// Docs for Avatar: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { InvertTheme } from '@/docs/invert-theme'
import { Avatar, AvatarGroup, type AvatarProps } from './avatar'

const team = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Katherine Johnson', 'Linus Torvalds', 'Margaret Hamilton']

/** In the opposite mode to what's around it: dark avatars on a light page or stage, light on a dark one. */
function AvatarDemo({ options }: { options: OptionValues }) {
  const size = options.size as AvatarProps['size']
  const shape = options.shape as AvatarProps['shape']
  return (
    <InvertTheme>
      {options.layout === 'group' ? (
        <AvatarGroup max={4} size={size} shape={shape} aria-label="Team">
          {team.map((name) => (
            <Avatar key={name} name={name} />
          ))}
        </AvatarGroup>
      ) : (
        <div className="flex items-center gap-4">
          <Avatar name="Ada Lovelace" size={size} shape={shape} />
          <Avatar name="Grace Hopper" size={size} shape={shape} />
          <Avatar size={size} shape={shape} aria-label="Guest" />
        </div>
      )}
    </InvertTheme>
  )
}

const avatar: ComponentEntry = {
  id: 'avatar',
  name: 'Avatar',
  category: 'Display',
  file: 'components/avatar/avatar.tsx',
  description: 'A picture of a person that falls back to initials or an outline. Group them in an overlapping row with a +N.',
  options: [
    {
      id: 'layout',
      label: 'Layout',
      default: 'single',
      choices: [
        { value: 'single', label: 'Single' },
        { value: 'group', label: 'Group' },
      ],
    },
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
      id: 'shape',
      label: 'Shape',
      default: 'circle',
      choices: [
        { value: 'circle', label: 'Circle' },
        { value: 'rounded', label: 'Rounded' },
      ],
    },
  ],
  Demo: AvatarDemo,
  usage: (values) => {
    const a = attrs({ options: avatar.options.filter((o) => o.id !== 'layout') }, values)
    if (values.layout === 'group') {
      return `import { Avatar, AvatarGroup } from '@/components/avatar/avatar'

<AvatarGroup max={4}${a} aria-label="Team">
${team.map((n) => `  <Avatar name="${n}" />`).join('\n')}
</AvatarGroup>`
    }
    return `import { Avatar } from '@/components/avatar/avatar'

<Avatar src="/ada.jpg" name="Ada Lovelace"${a} />`
  },
}

export default avatar

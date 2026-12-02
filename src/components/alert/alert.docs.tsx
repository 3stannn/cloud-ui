// Docs for Alert: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { Button } from '@/components/button/button'
import { Alert, type AlertProps } from './alert'

const copy: Record<string, { title: string; description: string }> = {
  default: { title: 'New version available', description: 'Reload to get the latest fixes and features.' },
  success: { title: 'Domain verified', description: 'cloudui.dev now points to your project.' },
  warning: { title: 'Your trial ends in 3 days', description: 'Add a payment method to keep your projects online.' },
  danger: { title: 'Build failed', description: 'Two type errors in src/app.tsx. Fix them and push again.' },
}

function AlertDemo({ options }: { options: OptionValues }) {
  const [shown, setShown] = useState(true)
  const tone = options.tone as AlertProps['tone']
  const c = copy[tone ?? 'default']
  if (!shown) {
    return (
      <Button variant="soft" onClick={() => setShown(true)}>
        Show again
      </Button>
    )
  }
  return (
    <Alert
      tone={tone}
      variant={options.variant as AlertProps['variant']}
      title={c.title}
      description={c.description}
      action={options.action === 'yes' ? <Button size="sm">Review</Button> : undefined}
      onDismiss={() => setShown(false)}
      className="w-80"
    />
  )
}

const alert: ComponentEntry = {
  id: 'alert',
  name: 'Alert',
  category: 'Status',
  file: 'components/alert/alert.tsx',
  description: 'A message in the flow of the page, with a toned icon, a title, body text and an optional action or dismiss.',
  options: [
    {
      id: 'tone',
      label: 'Tone',
      default: 'default',
      choices: [
        { value: 'default', label: 'Default' },
        { value: 'success', label: 'Success' },
        { value: 'warning', label: 'Warning' },
        { value: 'danger', label: 'Danger' },
      ],
    },
    {
      id: 'variant',
      label: 'Style',
      default: 'soft',
      choices: [
        { value: 'soft', label: 'Soft' },
        { value: 'outline', label: 'Outline' },
      ],
    },
    {
      id: 'action',
      label: 'Action',
      default: 'no',
      choices: [
        { value: 'no', label: 'None' },
        { value: 'yes', label: 'Button' },
      ],
    },
  ],
  Demo: AlertDemo,
  usage: (values) => {
    const c = copy[values.tone]
    const a = attrs({ options: alert.options.filter((o) => o.id !== 'action') }, values)
    const action = values.action === 'yes' ? '\n  action={<Button size="sm">Review</Button>}' : ''
    return `import { Alert } from '@/components/alert/alert'

<Alert${a}
  title="${c.title}"
  description="${c.description}"${action}
  onDismiss={() => setShown(false)}
/>`
  },
}

export default alert

// Docs for Pricing Card: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { playClick } from '@/sounds/click/click'
import { PricingCard } from './pricing-card'

function PricingCardDemo({ options }: { options: OptionValues }) {
  return (
    <PricingCard
      className="w-112 max-w-full"
      featured={options.featured === 'true'}
      name="Pro"
      badge="Popular"
      description="For teams shipping every week."
      price="$19"
      period="per month"
      features={['Unlimited projects', 'Every theme', 'Priority support']}
      action="Get started"
      onAction={() => playClick()}
      note="Cancel any time"
    />
  )
}

const pricingCard: ComponentEntry = {
  id: 'pricing-card',
  name: 'Pricing Card',
  category: 'Display',
  file: 'components/pricing-card/pricing-card.tsx',
  description: 'A plan with its price, what it includes and a Rim Button. Featured cards turn to the opposite theme, with a soft glow along the top.',
  options: [
    {
      id: 'featured',
      label: 'Style',
      default: 'true',
      choices: [
        { value: 'false', label: 'Standard' },
        { value: 'true', label: 'Featured' },
      ],
    },
  ],
  sound: 'click',
  Demo: PricingCardDemo,
  usage: (values) => `import { PricingCard } from '@/components/pricing-card/pricing-card'
import { playClick } from '@/sounds/click/click'

<PricingCard${values.featured === 'true' ? '\n  featured' : ''}
  name="Pro"
  badge="Popular"
  description="For teams shipping every week."
  price="$19"
  period="per month"
  features={['Unlimited projects', 'Every theme', 'Priority support']}
  action="Get started"
  onAction={() => playClick()}
  note="Cancel any time"
/>`,
}

export default pricingCard

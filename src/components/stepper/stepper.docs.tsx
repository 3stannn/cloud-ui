// Docs for Stepper: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { cn } from '@/lib/cn'
import { Button } from '@/components/button/button'
import { Stepper, type StepperProps } from './stepper'

const steps = [
  { title: 'Account', description: 'Name and email' },
  { title: 'Plan', description: 'Pick a tier' },
  { title: 'Confirm', description: 'Review and pay' },
]

function StepperFlow({ size, orientation }: Pick<StepperProps, 'size' | 'orientation'>) {
  const [step, setStep] = useState(1)
  const finished = step >= steps.length
  const vertical = orientation === 'vertical'
  const buttonSize = size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md'

  return (
    // The buttons always sit under the stepper, so the stepper stays centered at every size and direction.
    <div className={cn('flex flex-col items-center gap-6', !vertical && (size === 'sm' ? 'w-80' : 'w-96'))}>
      <Stepper label="Sign up" steps={steps} value={step} onValueChange={setStep} size={size} orientation={orientation} />
      <div className="flex gap-2">
        {finished ? (
          <Button variant="soft" size={buttonSize} onClick={() => setStep(0)}>
            Start over
          </Button>
        ) : (
          <>
            <Button variant="soft" size={buttonSize} disabled={step === 0} onClick={() => setStep(step - 1)}>
              Back
            </Button>
            <Button size={buttonSize} onClick={() => setStep(step + 1)}>
              {step === steps.length - 1 ? 'Finish' : 'Next'}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

function StepperDemo({ options }: { options: OptionValues }) {
  return <StepperFlow size={options.size as StepperProps['size']} orientation={options.orientation as StepperProps['orientation']} />
}

/** The card on the Components page: the small size, so the flow fits. */
function StepperThumb() {
  return <StepperFlow size="sm" orientation="horizontal" />
}

const stepper: ComponentEntry = {
  id: 'stepper',
  name: 'Stepper',
  category: 'Navigation',
  file: 'components/stepper/stepper.tsx',
  description: 'Where someone is in a multi-step flow. Finished steps fill in and draw a check, and the line to the next one fills as they move on.',
  options: [
    {
      id: 'orientation',
      label: 'Direction',
      default: 'horizontal',
      choices: [
        { value: 'horizontal', label: 'Horizontal' },
        { value: 'vertical', label: 'Vertical' },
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
  ],
  Demo: StepperDemo,
  Thumb: StepperThumb,
  usage: (values) => `import { useState } from 'react'
import { Stepper } from '@/components/stepper/stepper'

const steps = [
${steps.map((s) => `  { title: '${s.title}', description: '${s.description}' },`).join('\n')}
]

const [step, setStep] = useState(0)

<Stepper label="Sign up" steps={steps} value={step} onValueChange={setStep}${attrs(stepper, values)} />`,
}

export default stepper

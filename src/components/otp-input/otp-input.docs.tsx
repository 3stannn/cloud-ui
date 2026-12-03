// Docs for OTP Input: the live demo and its entry on the Components page. Not part of what gets copied.
import { useState } from 'react'
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { playBuzz } from '@/sounds/buzz/buzz'
import { playDing } from '@/sounds/ding/ding'
import { OtpInput, type OtpInputProps } from './otp-input'

/** The picked options as props. */
function props(options: OptionValues) {
  return {
    length: Number(options.length),
    variant: options.variant as OtpInputProps['variant'],
    split: options.split === 'on',
  }
}

function OtpInputDemo({ options }: { options: OptionValues }) {
  const p = props(options)
  const code = '123456'.slice(0, p.length)
  // Remounted a moment after a right code, so it can be tried again.
  const [round, setRound] = useState(0)
  return (
    <div className="grid justify-items-center gap-3">
      <OtpInput
        key={`${round}-${p.length}`}
        {...p}
        verify={(c) => c === code}
        onResult={(accepted) => {
          if (accepted) {
            playDing()
            window.setTimeout(() => setRound((r) => r + 1), 2800)
          } else playBuzz()
        }}
      />
      <p className="text-[11px] text-cui-muted">Enter {code} to accept, anything else to reject</p>
    </div>
  )
}

/** The card shows the 4-digit version so it fits. */
function OtpInputThumb() {
  return <OtpInputDemo options={{ length: '4', variant: 'soft', split: 'on' }} />
}

const otpInput: ComponentEntry = {
  id: 'otp-input',
  name: 'OTP Input',
  category: 'Forms',
  file: 'components/otp-input/otp-input.tsx',
  description: 'A one-time code, one digit per slot, with paste and autofill. A right code fills the slots in with a ding and draws them together into a verified check; a wrong one shakes the row clear with a buzz.',
  options: [
    {
      id: 'length',
      label: 'Length',
      default: '6',
      choices: [
        { value: '4', label: '4 digits' },
        { value: '6', label: '6 digits' },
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
      id: 'split',
      label: 'Split',
      default: 'on',
      choices: [
        { value: 'on', label: 'On' },
        { value: 'off', label: 'Off' },
      ],
    },
  ],
  sound: ['ding', 'buzz'],
  Demo: OtpInputDemo,
  Thumb: OtpInputThumb,
  usage: (values) => {
    const p = props(values)
    const extra = [
      p.length !== 6 && `\n  length={${p.length}}`,
      p.variant !== 'soft' && `\n  variant="${p.variant}"`,
      !p.split && `\n  split={false}`,
    ]
      .filter(Boolean)
      .join('')
    return `import { OtpInput } from '@/components/otp-input/otp-input'
import { playBuzz } from '@/sounds/buzz/buzz'
import { playDing } from '@/sounds/ding/ding'

<OtpInput
  label="Verification code"${extra}
  verify={(code) => checkCode(code)}
  onResult={(accepted) => (accepted ? playDing() : playBuzz())}
/>`
  },
}

export default otpInput

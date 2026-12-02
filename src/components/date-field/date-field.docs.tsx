// Docs for Date Field: the live demo and its entry on the Components page. Not part of what gets copied.
import { attrs, type ComponentEntry, type OptionValues } from '@/docs/entries'
import { DateField, type DateFieldProps } from './date-field'

// Picked days sit a few days after today, so the demo always opens on the current month.
const inDays = (n: number) => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

function DateFieldDemo({ options }: { options: OptionValues }) {
  const common = {
    size: options.size as DateFieldProps['size'],
    variant: options.variant as DateFieldProps['variant'],
  }
  return options.mode === 'range' ? (
    <DateField key="range" mode="range" label="Trip" description="Check-in to check-out." defaultValue={{ from: inDays(2), to: inDays(6) }} {...common} />
  ) : (
    <DateField key="single" label="Due date" description="When the invoice is due." defaultValue={inDays(3)} {...common} />
  )
}

const dateField: ComponentEntry = {
  id: 'date-field',
  name: 'Date Field',
  category: 'Forms',
  file: 'components/date-field/date-field.tsx',
  description: 'A date field you can type in or pick from. Type a date any common way, or drop down the Calendar: pick a day and it closes, pick a range and it closes once the end is set.',
  options: [
    {
      id: 'mode',
      label: 'Pick',
      default: 'single',
      choices: [
        { value: 'single', label: 'Day' },
        { value: 'range', label: 'Range' },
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
      id: 'variant',
      label: 'Style',
      default: 'soft',
      choices: [
        { value: 'soft', label: 'Soft' },
        { value: 'outline', label: 'Outline' },
      ],
    },
  ],
  overlay: 304,
  Demo: DateFieldDemo,
  usage: (values) => {
    const a = attrs({ options: dateField.options.filter((o) => o.id !== 'mode') }, values)
    return values.mode === 'range'
      ? `import { useState } from 'react'
import { DateField, type DateRange } from '@/components/date-field/date-field'

const [dates, setDates] = useState<DateRange>({ from: null, to: null })

<DateField
  mode="range"
  label="Trip"
  description="Check-in to check-out."
  value={dates}
  onValueChange={setDates}${a ? `\n ${a}` : ''}
/>`
      : `import { useState } from 'react'
import { DateField } from '@/components/date-field/date-field'

const [date, setDate] = useState<Date | null>(null)

<DateField
  label="Due date"
  description="When the invoice is due."
  value={date}
  onValueChange={setDate}${a ? `\n ${a}` : ''}
/>`
  },
}

export default dateField

// Docs for Calendar: the live demo and its entry on the Components page. Not part of what gets copied.
import type { ComponentEntry, OptionValues } from '@/docs/entries'
import { Calendar, type CalendarProps } from './calendar'

// Picked days sit a few days after today, so the demo always opens on the current month's picks.
const inDays = (n: number) => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
}

function CalendarDemo({ options }: { options: OptionValues }) {
  const common = {
    size: options.size as CalendarProps['size'],
    weekStartsOn: options.week === 'monday' ? 1 : 0,
  } as const
  return options.mode === 'range' ? (
    <Calendar key="range" mode="range" defaultValue={{ from: inDays(2), to: inDays(6) }} {...common} />
  ) : (
    <Calendar key="single" defaultValue={inDays(3)} {...common} />
  )
}

const calendar: ComponentEntry = {
  id: 'calendar',
  name: 'Calendar',
  category: 'Forms',
  file: 'components/calendar/calendar.tsx',
  description: 'Pick a day or a range from a month grid. Click the title to jump by month or year. Months slide in from the side you go, and a range band follows the pointer until you pick its end.',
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
        { value: 'md', label: 'Medium' },
        { value: 'lg', label: 'Large' },
      ],
    },
    {
      id: 'week',
      label: 'Week starts',
      default: 'sunday',
      choices: [
        { value: 'sunday', label: 'Sunday' },
        { value: 'monday', label: 'Monday' },
      ],
    },
  ],
  Demo: CalendarDemo,
  usage: (values) => {
    const range = values.mode === 'range'
    const extra = [values.size !== 'md' && ` size="${values.size}"`, values.week === 'monday' && ' weekStartsOn={1}'].filter(Boolean).join('')
    return range
      ? `import { useState } from 'react'
import { Calendar, type DateRange } from '@/components/calendar/calendar'

const [dates, setDates] = useState<DateRange>({ from: null, to: null })

<Calendar mode="range" value={dates} onValueChange={setDates}${extra} />`
      : `import { useState } from 'react'
import { Calendar } from '@/components/calendar/calendar'

const [date, setDate] = useState<Date | null>(null)

<Calendar value={date} onValueChange={setDate}${extra} />`
  },
}

export default calendar

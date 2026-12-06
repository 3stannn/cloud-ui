import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Calendar, type DateRange } from '@/components/calendar/calendar'
import { useClickOutside } from '@/hooks/use-click-outside'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'

export type { DateRange }

// Heights match Input and Button. The calendar button sits 4px in from the edge, so its radius is the field's minus 4px.
const sizes = {
  sm: { wrap: 'w-56', range: 'w-64', field: 'h-6 rounded-lg p-1', input: 'pl-1 text-[12px]', btn: 'size-4 rounded-sm', label: 'text-[12px]' },
  md: { wrap: 'w-56', range: 'w-64', field: 'h-8 rounded-lg p-1', input: 'pl-2 text-[12px]', btn: 'size-6 rounded-sm', label: 'text-[12px]' },
  lg: { wrap: 'w-64', range: 'w-80', field: 'h-12 rounded-xl p-1', input: 'pl-3 text-[16px]', btn: 'size-10 rounded-lg', label: 'text-[14px]' },
} as const

// Focus shows a faint gray halo outside the field, like Input.
const variants = {
  soft: 'bg-cui-fill hover:bg-cui-fill-hover has-[input:focus]:bg-cui-fill-hover has-[input:focus]:shadow-[0_0_0_2px_color-mix(in_oklab,var(--cui-fg)_9%,transparent)]',
  outline:
    'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)] has-[input:focus]:shadow-[inset_0_0_0_1px_var(--cui-line-strong),0_0_0_2px_color-mix(in_oklab,var(--cui-fg)_9%,transparent)]',
} as const

/* ───────── Reading typed dates ───────── */

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const sameDay = (a: Date | null, b: Date | null) => a === b || (!!a && !!b && a.getTime() === b.getTime())
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** A real day, or null for one that rolls over (like February 30). */
function real(y: number, m: number, d: number) {
  if (y < 100) y += 2000
  const date = new Date(y, m, d)
  return date.getFullYear() === y && date.getMonth() === m && date.getDate() === d ? date : null
}

/** The order the locale writes numeric dates in, e.g. ['month', 'day', 'year'] for en-US. */
function numericOrder(locale?: string) {
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'numeric', day: 'numeric' })
    .formatToParts(new Date(2026, 11, 5))
    .map((p) => p.type)
    .filter((t): t is 'day' | 'month' | 'year' => t === 'day' || t === 'month' || t === 'year')
}

/** A hint like 'mm/dd/yyyy', in the locale's order and separators. */
function dateHint(locale?: string) {
  const names = { day: 'dd', month: 'mm', year: 'yyyy' } as Record<string, string>
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date(2026, 11, 5))
    .map((p) => names[p.type] ?? p.value)
    .join('')
}

/**
 * Reads a typed date: '2026-12-05', numbers in the locale's order ('12/5/2026' in en-US,
 * '5/12/2026' in en-GB, also with . or - between), or with a month name ('Dec 5, 2026', '5 December').
 * A missing year is `year` (this year by default); two-digit years are 20xx. Null if it isn't a real day.
 */
export function parseDate(text: string, locale?: string, year = new Date().getFullYear()): Date | null {
  const t = text.trim().toLowerCase()
  if (!t) return null
  const nums = (t.match(/\d+/g) ?? []).map(Number)
  const words = t.match(/\p{L}+/gu) ?? []

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t)
  if (isoMatch) return real(+isoMatch[1], +isoMatch[2] - 1, +isoMatch[3])

  if (words.length === 0) {
    if (nums.length < 2 || nums.length > 3) return null
    if (nums.length === 3 && String(t.match(/\d+/)![0]).length === 4) return real(nums[0], nums[1] - 1, nums[2])
    const order = numericOrder(locale).filter((p) => nums.length === 3 || p !== 'year')
    const part = (p: string) => nums[order.indexOf(p as never)]
    return real(nums.length === 3 ? part('year') : year, part('month') - 1, part('day'))
  }

  const longNames = new Intl.DateTimeFormat(locale, { month: 'long' })
  const shortNames = new Intl.DateTimeFormat(locale, { month: 'short' })
  const names = Array.from({ length: 12 }, (_, m) => [longNames, shortNames].map((f) => f.format(new Date(2026, m, 1)).toLowerCase().replace('.', '')))
  const month = names.findIndex((pair) => words.some((w) => w.length >= 3 && pair.some((n) => n.startsWith(w) || w.startsWith(n))))
  if (month < 0 || nums.length < 1 || nums.length > 2) return null
  const dayIndex = nums.findIndex((n) => n >= 1 && n <= 31)
  if (dayIndex < 0) return null
  const other = nums.find((_, i) => i !== dayIndex)
  return real(other ?? year, month, nums[dayIndex])
}

/* ───────── Props ───────── */

interface BaseProps {
  /** Shown above the field and used as its accessible name. */
  label: ReactNode
  /** A muted hint under the field. */
  description?: ReactNode
  /** Shown while empty. Defaults to the locale's date pattern, e.g. 'mm/dd/yyyy'. */
  placeholder?: string
  size?: keyof typeof sizes
  variant?: keyof typeof variants
  /** Earliest day that can be picked or typed. */
  min?: Date
  /** Latest day that can be picked or typed. */
  max?: Date
  /** Return true for any other day that can't be picked or typed, e.g. weekends. */
  isDateDisabled?: (date: Date) => boolean
  /** 0 is Sunday, 1 is Monday. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  /** For showing and reading dates and the calendar's names, e.g. 'en-GB'. Defaults to the browser's. */
  locale?: string
  /** Adds hidden inputs (YYYY-MM-DD) so the value submits with a form. A range submits two, start then end. */
  name?: string
  disabled?: boolean
  /** Goes on the wrapper; set a width here, e.g. 'w-full'. */
  className?: string
}

interface SingleProps extends BaseProps {
  mode?: 'single'
  value?: Date | null
  defaultValue?: Date | null
  onValueChange?: (date: Date | null) => void
}

interface RangeProps extends BaseProps {
  mode: 'range'
  value?: DateRange
  defaultValue?: DateRange
  onValueChange?: (range: DateRange) => void
}

export type DateFieldProps = SingleProps | RangeProps

const empty: DateRange = { from: null, to: null }

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d="M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    </svg>
  )
}

/**
 * A labeled date field you can type in or pick from. Typing is read when you press Enter or leave
 * the field ('12/5/2026', 'Dec 5', '2026-12-05'); anything that isn't a real, allowed day goes back
 * to the last good date. The button (or the down arrow) drops down a Calendar: picking a day closes
 * it; with `mode="range"` there are start and end boxes, and the calendar closes once the end is picked.
 */
export function DateField(props: DateFieldProps) {
  const { label, description, placeholder, size = 'md', variant = 'soft', min, max, isDateDisabled, weekStartsOn, locale, name, disabled, className } = props
  const range = props.mode === 'range'
  const s = sizes[size]
  const id = useId()

  const asRange = (v: Date | DateRange | null | undefined): DateRange | undefined =>
    v === undefined ? undefined : v === null ? empty : v instanceof Date ? { from: v, to: v } : v
  const [value, setValue] = useControllableState<DateRange>({
    value: asRange(props.value),
    defaultValue: asRange(props.defaultValue) ?? empty,
    onChange: (next) =>
      range ? (props.onValueChange as RangeProps['onValueChange'])?.(next) : (props.onValueChange as SingleProps['onValueChange'])?.(next.from),
  })

  const format = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }), [locale])
  const show = (r: DateRange) => ({ from: r.from ? format.format(r.from) : '', to: r.to ? format.format(r.to) : '' })

  // What's in the boxes. It follows the value whenever the value changes (picked, typed, or from outside).
  const [text, setText] = useState(() => show(value))
  const shownKey = `${value.from?.getTime()}|${value.to?.getTime()}|${locale}`
  const [syncedKey, setSyncedKey] = useState(shownKey)
  if (syncedKey !== shownKey) {
    setSyncedKey(shownKey)
    setText(show(value))
  }

  const [open, setOpen] = useState(false)
  // A range is drafted in the calendar and only becomes the value once both ends are picked.
  const [draft, setDraft] = useState<DateRange>(value)
  // Bumped on each open, so the calendar comes back on the picked month.
  const [opened, setOpened] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const ref = useClickOutside<HTMLDivElement>(() => setOpen(false), open)

  // Land the keyboard on the picked day (or today) when it opens.
  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')?.focus({ preventScroll: true })
  }, [open, opened])

  const off = (d: Date) => (!!min && d < startOfDay(min)) || (!!max && d > startOfDay(max)) || !!isDateDisabled?.(d)

  /** Reads the boxes into the value, or puts back the last good value. Returns the value it lands on. */
  const commit = (): DateRange => {
    const blankFrom = !text.from.trim()
    const blankTo = !range || !text.to.trim()
    const from = parseDate(text.from, locale)
    const to = range ? parseDate(text.to, locale, from?.getFullYear()) : from
    let next = value
    if (blankFrom && blankTo) next = empty
    else if (from && to && !off(from) && !off(to)) next = to < from ? { from: to, to: from } : { from, to }
    if (!sameDay(next.from, value.from) || !sameDay(next.to, value.to)) setValue(next)
    setText(show(next))
    return next
  }

  const openPanel = () => {
    setDraft(commit())
    setOpened((n) => n + 1)
    setOpen(true)
  }
  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) inputRef.current?.focus()
  }

  const onInputKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commit()
    } else if (e.key === 'ArrowDown' && !open) {
      e.preventDefault()
      openPanel()
    }
  }

  const hint = placeholder ?? dateHint(locale)
  const inputClass = cn(
    'min-w-0 flex-1 bg-transparent font-medium leading-none tabular-nums text-cui-fg outline-none placeholder:font-normal placeholder:text-cui-muted',
    'disabled:pointer-events-none',
    s.input,
  )
  const box = (end: boolean) => (
    <input
      ref={end ? undefined : inputRef}
      type="text"
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      disabled={disabled}
      value={end ? text.to : text.from}
      placeholder={hint}
      onChange={(e) => setText((t) => ({ ...t, [end ? 'to' : 'from']: e.target.value }))}
      onKeyDown={onInputKeyDown}
      aria-labelledby={range ? `${id}-label ${id}-${end ? 'end' : 'start'}` : `${id}-label`}
      aria-describedby={description ? `${id}-desc` : undefined}
      className={cn(inputClass, end && 'pl-0')}
    />
  )

  const calendar = {
    weekStartsOn,
    locale,
    min,
    max,
    isDateDisabled,
    label: typeof label === 'string' ? label : 'Calendar',
    className: 'shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_16px_48px_-16px_rgb(var(--cui-shadow-rgb)/0.24)]',
  }

  return (
    <div
      ref={ref}
      className={cn('relative inline-flex flex-col gap-2', range ? s.range : s.wrap, className)}
      onBlur={(e) => {
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false)
      }}
    >
      <span id={`${id}-label`} className={cn('font-medium leading-none text-cui-fg', s.label, disabled && 'opacity-50')}>
        {label}
      </span>

      <div className="relative">
        <div
          // Typing is read when focus leaves a box, except when it moves between the start and end boxes.
          onBlur={(e) => {
            const to = e.relatedTarget as HTMLElement | null
            if (e.target instanceof HTMLInputElement && !(to instanceof HTMLInputElement && e.currentTarget.contains(to))) commit()
          }}
          // A press on the field's padding puts the caret in the (first) box.
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) {
              e.preventDefault()
              inputRef.current?.focus()
            }
          }}
          className={cn(
            'flex w-full cursor-text items-center gap-2 transition-[background-color,box-shadow] duration-200 ease-cui-glide',
            disabled && 'pointer-events-none opacity-50',
            variants[variant],
            s.field,
          )}
        >
          {box(false)}
          {range && (
            <>
              <span aria-hidden="true" className={cn('text-cui-muted', s.input, 'pl-0')}>
                –
              </span>
              {box(true)}
              <span id={`${id}-start`} hidden>
                start
              </span>
              <span id={`${id}-end`} hidden>
                end
              </span>
            </>
          )}
          <button
            type="button"
            disabled={disabled}
            aria-label={range ? 'Choose dates' : 'Choose date'}
            aria-haspopup="dialog"
            aria-expanded={open}
            aria-controls={`${id}-panel`}
            onClick={() => (open ? close(true) : openPanel())}
            className={cn(
              'inline-flex shrink-0 cursor-pointer items-center justify-center text-cui-muted focus-visible:outline-offset-0',
              'transition-[background-color,color,scale] duration-200 hover:bg-cui-fill hover:text-cui-fg active:scale-[0.92] active:duration-100',
              open && 'bg-cui-fill text-cui-fg',
              s.btn,
            )}
          >
            <CalendarIcon />
          </button>
        </div>

        <div
          ref={panelRef}
          id={`${id}-panel`}
          role="dialog"
          aria-labelledby={`${id}-label`}
          inert={!open}
          data-open={open || undefined}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              close(true)
            }
          }}
          className={cn(
            'absolute left-0 top-full z-50 mt-2 origin-top-left',
            'pointer-events-none -translate-y-1 scale-[0.96] opacity-0 transition-[opacity,scale,translate] duration-150 ease-cui-glide',
            'data-open:pointer-events-auto data-open:translate-y-0 data-open:scale-100 data-open:opacity-100 data-open:duration-300 data-open:ease-cui-spring',
          )}
        >
          {range ? (
            <Calendar
              key={opened}
              mode="range"
              value={draft}
              onValueChange={(next) => {
                setDraft(next)
                if (next.from && next.to) {
                  setValue(next)
                  close(true)
                }
              }}
              {...calendar}
            />
          ) : (
            <Calendar
              key={opened}
              value={value.from}
              onValueChange={(next) => {
                setValue(asRange(next)!)
                close(true)
              }}
              {...calendar}
            />
          )}
        </div>
      </div>

      {description && (
        <span id={`${id}-desc`} className="text-[12px] leading-4 text-cui-muted">
          {description}
        </span>
      )}

      {name && value.from && <input type="hidden" name={name} value={iso(value.from)} />}
      {name && range && value.to && <input type="hidden" name={name} value={iso(value.to)} />}
    </div>
  )
}

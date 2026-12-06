import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import './calendar.css'

export interface DateRange {
  from: Date | null
  to: Date | null
}

// The panel is 24px round with 12px padding, so days, months, years and arrows round at 12px (concentric).
// `page` is the area under the header: a weekday row and six weeks. The month and year grids spread
// their `pick` cells (day height, two days wide) evenly over the same area, so the panel never resizes.
const sizes = {
  md: { cell: 'size-8', pick: 'h-8 w-16', head: 'h-8 w-8', bar: 'h-8', page: 'h-56 w-56', text: 'text-[12px]', title: 'text-[14px]', dot: 'bottom-1' },
  lg: { cell: 'size-12', pick: 'h-12 w-24', head: 'h-8 w-12', bar: 'h-12', page: 'h-80 w-84', text: 'text-[16px]', title: 'text-[16px]', dot: 'bottom-2' },
} as const

type Level = 'days' | 'months' | 'years'

/* ───────── Dates (local time, whole days) ───────── */

const day = (y: number, m: number, d: number) => new Date(y, m, d)
const startOfDay = (d: Date) => day(d.getFullYear(), d.getMonth(), d.getDate())
const startOfMonth = (d: Date) => day(d.getFullYear(), d.getMonth(), 1)
const addDays = (d: Date, n: number) => day(d.getFullYear(), d.getMonth(), d.getDate() + n)
const daysIn = (y: number, m: number) => day(y, m + 1, 0).getDate()
/** Same day of the month, clamped (Jan 31 + 1 month = Feb 28). */
const addMonths = (d: Date, n: number) => {
  const y = d.getFullYear()
  const m = d.getMonth() + n
  return day(y, m, Math.min(d.getDate(), daysIn(y, m)))
}
const sameDay = (a: Date | null, b: Date | null) => !!a && !!b && a.getTime() === b.getTime()
const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** First year of the twelve-year page a year sits on, e.g. 2016 for 2026. */
const yearPage = (y: number) => y - (((y % 12) + 12) % 12)
const chunk = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size))

/* ───────── Props ───────── */

interface BaseProps {
  /** The month shown first. Defaults to the picked date's month, else today's. */
  defaultMonth?: Date
  /** Called when the shown month changes, with its first day. */
  onMonthChange?: (month: Date) => void
  /** Earliest day that can be picked. */
  min?: Date
  /** Latest day that can be picked. */
  max?: Date
  /** Return true for any other day that can't be picked, e.g. weekends. */
  isDateDisabled?: (date: Date) => boolean
  /** 0 is Sunday, 1 is Monday. */
  weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
  /** For month and weekday names, e.g. 'en-GB'. Defaults to the browser's. */
  locale?: string
  size?: keyof typeof sizes
  /** Accessible name for the whole calendar. */
  label?: string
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

export type CalendarProps = SingleProps | RangeProps

const empty: DateRange = { from: null, to: null }
const clean = (r: DateRange): DateRange => ({ from: r.from && startOfDay(r.from), to: r.to && startOfDay(r.to) })

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path d={d} />
    </svg>
  )
}

const noSubscribe = () => () => {}

/**
 * Today on the viewer's clock. Null on a server render and while hydrating it: the server's day
 * can differ from the viewer's (another time zone), so today's mark waits for the browser and the
 * first browser render matches the server's HTML. A page rendered only in the browser has it at once.
 */
function useToday() {
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false)
  return inBrowser ? startOfDay(new Date()) : null
}

/**
 * A month grid to pick one day, or a range with `mode="range"` (click the start, then the end;
 * the band follows the pointer in between). Click the title to jump by month, then by year.
 * Arrow keys move by day and week, Home/End to the week's ends, Page Up/Down by month (with
 * Shift, by year); in the month and year grids, arrows move and Escape goes back a level.
 */
export function Calendar(props: CalendarProps) {
  const { defaultMonth, onMonthChange, min, max, isDateDisabled, weekStartsOn = 0, locale, size = 'md', label = 'Calendar', className } = props
  const range = props.mode === 'range'
  const s = sizes[size]
  const id = useId()

  // Both modes keep a range inside; one day is a range that starts and ends on it.
  const asRange = (v: Date | DateRange | null | undefined): DateRange | undefined =>
    v === undefined ? undefined : v === null ? empty : v instanceof Date ? { from: v, to: v } : v
  const [picked, setPicked] = useControllableState<DateRange>({
    value: props.value === undefined ? undefined : clean(asRange(props.value)!),
    defaultValue: clean(asRange(props.defaultValue) ?? empty),
    onChange: (next) =>
      range ? (props.onValueChange as RangeProps['onValueChange'])?.(next) : (props.onValueChange as SingleProps['onValueChange'])?.(next.from),
  })

  const today = useToday()
  const lo = min && startOfDay(min)
  const hi = max && startOfDay(max)
  const off = (d: Date) => (!!lo && d < lo) || (!!hi && d > hi) || !!isDateDisabled?.(d)

  const [view, setView] = useState(() => startOfMonth(defaultMonth ?? picked.from ?? new Date()))
  const [level, setLevel] = useState<Level>('days')
  const [dir, setDir] = useState<'prev' | 'next' | 'in' | 'out' | null>(null)
  // The keyboard's place: a day in the day grid, a month's first day in the month and year grids.
  // Null until a day is focused: the Tab stop then falls back to the picked day, today, or the 1st.
  const [focused, setFocused] = useState<Date | null>(() => picked.from)
  const [cursor, setCursor] = useState(view)
  const [hover, setHover] = useState<Date | null>(null)
  const focusAfterMove = useRef(false)
  const pageRef = useRef<HTMLDivElement>(null)

  const goTo = (month: Date) => {
    const next = startOfMonth(month)
    if (sameMonth(next, view)) return
    setDir(next > view ? 'next' : 'prev')
    setView(next)
    onMonthChange?.(next)
  }

  const changeLevel = (next: Level, month = view) => {
    const order: Level[] = ['days', 'months', 'years']
    setDir(order.indexOf(next) > order.indexOf(level) ? 'out' : 'in')
    setLevel(next)
    setCursor(startOfMonth(month))
    if (!sameMonth(month, view)) {
      setView(startOfMonth(month))
      onMonthChange?.(startOfMonth(month))
    }
    focusAfterMove.current = true
  }

  // After a key moves the focus (maybe onto another page) or the level changes, focus the new tab stop.
  useEffect(() => {
    if (!focusAfterMove.current) return
    focusAfterMove.current = false
    // preventScroll: a scroll to the cell mid-animation would jolt the page.
    pageRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true })
  }, [focused, cursor, view, level])

  const format = useMemo(
    () => ({
      month: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }),
      monthShort: new Intl.DateTimeFormat(locale, { month: 'short' }),
      year: new Intl.DateTimeFormat(locale, { year: 'numeric' }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
      weekdayLong: new Intl.DateTimeFormat(locale, { weekday: 'long' }),
      full: new Intl.DateTimeFormat(locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
    }),
    [locale],
  )

  /* ───── Days ───── */

  // 2024-01-07 was a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) => day(2024, 0, 7 + ((weekStartsOn + i) % 7)))
  const lead = (view.getDay() - weekStartsOn + 7) % 7
  const first = addDays(view, -lead)
  // Always six rows, so the panel keeps its height from month to month.
  const weeks = Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(first, w * 7 + i)))

  // While a range waits for its end, the band follows the pointer (or the keyboard focus).
  const pending = range && !!picked.from && !picked.to
  const reach = pending ? (hover ?? picked.from) : picked.to
  const [start, end] = picked.from && reach ? (reach < picked.from ? [reach, picked.from] : [picked.from, reach]) : [null, null]

  const pick = (d: Date) => {
    if (off(d)) return
    setFocused(d)
    if (!range) return setPicked({ from: d, to: d })
    if (!picked.from || picked.to) return setPicked({ from: d, to: null })
    setPicked(d < picked.from ? { from: d, to: picked.from } : { from: picked.from, to: d })
    setHover(null)
  }

  const moveDay = (to: Date) => {
    if (lo && to < lo) to = lo
    if (hi && to > hi) to = hi
    focusAfterMove.current = true
    setFocused(to)
    if (pending) setHover(to)
    goTo(to)
  }

  // The one Tab stop: the focused day if it's in view, else the picked day, today, or the 1st.
  const dayStop = [focused, picked.from, today].find((d) => d && sameMonth(d, view)) ?? view

  /* ───── Months and years ───── */

  const year = view.getFullYear()
  const firstYear = yearPage(year)
  const months = Array.from({ length: 12 }, (_, m) => day(year, m, 1))
  const years = Array.from({ length: 12 }, (_, i) => day(firstYear + i, view.getMonth(), 1))
  const monthOff = (m: Date) => (!!lo && day(m.getFullYear(), m.getMonth() + 1, 0) < lo) || (!!hi && m > hi)
  const yearOff = (y: number) => (!!lo && y < lo.getFullYear()) || (!!hi && y > hi.getFullYear())
  const pickedDays = [picked.from, picked.to].filter((d): d is Date => !!d)
  const monthStop = [cursor, picked.from, today].find((d) => d && d.getFullYear() === year) ?? view
  const yearStop = [cursor, picked.from, today].find((d) => d && yearPage(d.getFullYear()) === firstYear) ?? view

  const pickMonth = (m: Date) => {
    if (monthOff(m)) return
    setFocused(day(m.getFullYear(), m.getMonth(), Math.min((focused ?? dayStop).getDate(), daysIn(m.getFullYear(), m.getMonth()))))
    changeLevel('days', m)
  }
  const pickYear = (y: number) => {
    if (yearOff(y)) return
    changeLevel('months', day(y, view.getMonth(), 1))
  }

  /* ───── Keys ───── */

  const onKeyDown = (e: KeyboardEvent) => {
    // Move from the cell that has focus (its data-date), in case focus got there without a focus event.
    const [y, m, d] = ((e.target as HTMLElement).dataset.date ?? '').split('-').map(Number)

    if (level !== 'days') {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        // Back a level without picking: the shown month stays.
        return changeLevel(level === 'years' ? 'months' : 'days')
      }
      const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }
      if (!(e.key in deltas)) return
      e.preventDefault()
      let next = addMonths(y ? day(y, m - 1, 1) : cursor, deltas[e.key] * (level === 'months' ? 1 : 12))
      if (lo && next < startOfMonth(lo)) next = level === 'months' ? startOfMonth(lo) : day(lo.getFullYear(), next.getMonth(), 1)
      if (hi && next > hi) next = level === 'months' ? startOfMonth(hi) : day(hi.getFullYear(), next.getMonth(), 1)
      focusAfterMove.current = true
      setCursor(next)
      const offPage = level === 'months' ? next.getFullYear() !== year : yearPage(next.getFullYear()) !== firstYear
      if (offPage) goTo(day(next.getFullYear(), view.getMonth(), 1))
      return
    }

    const from = y ? day(y, m - 1, d) : (focused ?? dayStop)
    const back = (from.getDay() - weekStartsOn + 7) % 7
    const moves: Record<string, () => Date> = {
      ArrowLeft: () => addDays(from, -1),
      ArrowRight: () => addDays(from, 1),
      ArrowUp: () => addDays(from, -7),
      ArrowDown: () => addDays(from, 7),
      Home: () => addDays(from, -back),
      End: () => addDays(from, 6 - back),
      PageUp: () => addMonths(from, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(from, e.shiftKey ? 12 : 1),
    }
    if (!(e.key in moves)) return
    e.preventDefault()
    moveDay(moves[e.key]())
  }

  /* ───── Header ───── */

  const stepMonths = level === 'days' ? 1 : level === 'months' ? 12 : 144
  const canPrev = !lo || (level === 'days' ? view > startOfMonth(lo) : level === 'months' ? year > lo.getFullYear() : firstYear > lo.getFullYear())
  const canNext = !hi || (level === 'days' ? view < startOfMonth(hi) : level === 'months' ? year < hi.getFullYear() : firstYear + 11 < hi.getFullYear())
  const title = level === 'days' ? format.month.format(view) : level === 'months' ? format.year.format(view) : `${firstYear} – ${firstYear + 11}`

  const button = cn(
    'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-xl focus-visible:outline-offset-0',
    'transition-[background-color,color,scale] duration-200 active:scale-[0.92] active:duration-100',
  )
  const navButton = cn(button, 'text-cui-fg-2 hover:bg-cui-fill hover:text-cui-fg disabled:pointer-events-none disabled:opacity-40', s.cell)
  const cellLook = (edge: boolean, band = false) =>
    cn(
      'relative font-medium leading-none tabular-nums',
      edge ? 'bg-cui-primary text-cui-on-primary' : band ? 'text-cui-fg hover:bg-cui-fill-hover' : 'text-cui-fg-2 hover:bg-cui-fill hover:text-cui-fg',
      'aria-disabled:cursor-default aria-disabled:bg-transparent aria-disabled:text-cui-muted aria-disabled:opacity-50 aria-disabled:active:scale-100',
      s.text,
    )
  const dot = (show: boolean) =>
    show && <span aria-hidden="true" className={cn('absolute left-1/2 size-1 -translate-x-1/2 rounded-full bg-current', s.dot)} />

  const pageKey = level === 'days' ? key(view) : level === 'months' ? `m${year}` : `y${firstYear}`

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex select-none flex-col rounded-cui-card bg-cui-raised p-3 ring-1 ring-cui-line',
        'shadow-[0_1px_4px_rgb(var(--cui-shadow-rgb)/0.05),0_8px_24px_-8px_rgb(var(--cui-shadow-rgb)/0.14)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label={`Previous ${level === 'days' ? 'month' : level === 'months' ? 'year' : 'years'}`} disabled={!canPrev} onClick={() => goTo(addMonths(view, -stepMonths))} className={navButton}>
          <Icon d="m15 18-6-6 6-6" />
        </button>
        <button
          type="button"
          disabled={level === 'years'}
          aria-description={level === 'days' ? 'Choose a month' : level === 'months' ? 'Choose a year' : undefined}
          onClick={() => changeLevel(level === 'days' ? 'months' : 'years')}
          className={cn(button, 'gap-1 px-3 text-cui-fg hover:bg-cui-fill disabled:cursor-default disabled:hover:bg-transparent', s.bar)}
        >
          <span id={`${id}-title`} aria-live="polite" className={cn('font-medium leading-none', s.title)}>
            {title}
          </span>
          {level !== 'years' && <Icon d="m6 9 6 6 6-6" className="text-cui-muted" />}
        </button>
        <button type="button" aria-label={`Next ${level === 'days' ? 'month' : level === 'months' ? 'year' : 'years'}`} disabled={!canNext} onClick={() => goTo(addMonths(view, stepMonths))} className={navButton}>
          <Icon d="m9 18 6-6-6-6" />
        </button>
      </div>

      <div
        ref={pageRef}
        role="grid"
        aria-labelledby={`${id}-title`}
        aria-multiselectable={(range && level === 'days') || undefined}
        onKeyDown={onKeyDown}
        onPointerLeave={() => pending && setHover(null)}
        className={cn('mt-1 overflow-hidden', s.page)}
      >
        {level === 'days' ? (
          <>
            <div role="row" className="flex">
              {weekdays.map((d) => (
                <span
                  key={d.getDay()}
                  role="columnheader"
                  aria-label={format.weekdayLong.format(d)}
                  className={cn('flex items-center justify-center text-[12px] leading-none text-cui-muted', s.head)}
                >
                  {format.weekday.format(d).slice(0, 2)}
                </span>
              ))}
            </div>

            <div key={pageKey} role="rowgroup" className="calendar-page flex flex-col" data-dir={dir ?? undefined}>
              {weeks.map((week, w) => (
                <div key={w} role="row" className="flex">
                  {week.map((d, col) => {
                    if (!sameMonth(d, view)) return <span key={col} role="gridcell" aria-hidden="true" className={s.cell} />

                    const isStart = sameDay(d, start)
                    const isEnd = sameDay(d, end)
                    const inside = !!start && !!end && d >= start && d <= end
                    const band = range && inside && !sameDay(start, end)
                    const disabled = off(d)

                    return (
                      <div
                        key={col}
                        role="gridcell"
                        aria-selected={inside}
                        className={cn(
                          'flex',
                          band && 'bg-cui-fill',
                          band && (isStart || col === 0 || d.getDate() === 1) && 'rounded-l-xl',
                          band && (isEnd || col === 6 || d.getDate() === daysIn(d.getFullYear(), d.getMonth())) && 'rounded-r-xl',
                        )}
                      >
                        <button
                          type="button"
                          data-date={key(d)}
                          tabIndex={sameDay(d, dayStop) ? 0 : -1}
                          aria-label={format.full.format(d)}
                          aria-current={today && sameDay(d, today) ? 'date' : undefined}
                          aria-disabled={disabled || undefined}
                          onClick={() => pick(d)}
                          onFocus={() => setFocused(d)}
                          onPointerEnter={() => pending && !disabled && setHover(d)}
                          className={cn(button, cellLook(isStart || isEnd, band), s.cell)}
                        >
                          {d.getDate()}
                          {dot(!!today && sameDay(d, today))}
                        </button>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </>
        ) : (
          // Twelve months of the shown year, or twelve years, in four rows of three filling the same area.
          <div key={pageKey} role="rowgroup" className="calendar-page flex size-full flex-col justify-evenly" data-dir={dir ?? undefined}>
            {chunk(level === 'months' ? months : years, 3).map((row, r) => (
              <div key={r} role="row" className="flex justify-evenly">
                {row.map((m) => {
                  const isMonths = level === 'months'
                  const picks = pickedDays.some((p) => (isMonths ? sameMonth(p, m) : p.getFullYear() === m.getFullYear()))
                  const now = !!today && (isMonths ? sameMonth(today, m) : today.getFullYear() === m.getFullYear())
                  const stop = isMonths ? sameMonth(m, monthStop) : m.getFullYear() === yearStop.getFullYear()
                  const disabled = isMonths ? monthOff(m) : yearOff(m.getFullYear())
                  return (
                    <div key={m.getTime()} role="gridcell" aria-selected={picks} className="flex">
                      <button
                        type="button"
                        data-date={key(m)}
                        tabIndex={stop ? 0 : -1}
                        aria-label={isMonths ? format.month.format(m) : format.year.format(m)}
                        aria-current={now ? (isMonths ? 'date' : 'true') : undefined}
                        aria-disabled={disabled || undefined}
                        onClick={() => (isMonths ? pickMonth(m) : pickYear(m.getFullYear()))}
                        onFocus={() => setCursor(m)}
                        className={cn(button, cellLook(picks), s.pick)}
                      >
                        {isMonths ? format.monthShort.format(m) : format.year.format(m)}
                        {dot(now)}
                      </button>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

import { useLayoutEffect, useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import { prefersReducedMotion, shake } from '@/lib/motion'

// The active slot is marked inside its own edge, so it never looks bigger than the others.
const variants = {
  soft: { slot: 'bg-cui-fill', active: 'bg-cui-fill shadow-[inset_0_0_0_1px_var(--cui-line-strong)]' },
  outline: {
    slot: 'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-line-strong)]',
    active: 'bg-cui-raised shadow-[inset_0_0_0_1px_var(--cui-muted)]',
  },
} as const

type Status = 'idle' | 'checking' | 'accepted' | 'rejected'

export interface OtpInputProps {
  /** How many digits. Default 6. */
  length?: number
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /**
   * Checks a full code. Return (or resolve) true to accept it, false to reject it.
   * Accepted: the slots fill in and lock. Rejected: the row shakes and clears.
   */
  verify?: (code: string) => boolean | Promise<boolean>
  /** Called after `verify` with the result. Play a sound or move on from here. */
  onResult?: (accepted: boolean, code: string) => void
  variant?: keyof typeof variants
  /** Split the slots into two halves with a dash, e.g. 123–456. Only for 6 digits or more. Default true. */
  split?: boolean
  /** Accessible name, e.g. 'Verification code'. */
  label?: string
  /** What the row turns into once the code is accepted. Default 'Verified'. */
  verifiedLabel?: string
  autoFocus?: boolean
  disabled?: boolean
  className?: string
}

/**
 * A one-time code, one digit per slot. Typing, pasting and the phone's code autofill all go
 * into a single hidden field, so it behaves like one input. Once every slot is filled it
 * checks the code: right fills the slots in, then they merge into one bar that draws in to a
 * check and the verified label; wrong shakes the row and clears it.
 */
export function OtpInput({
  length = 6,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  verify,
  onResult,
  variant = 'soft',
  split = true,
  label = 'Verification code',
  verifiedLabel = 'Verified',
  autoFocus,
  disabled,
  className,
}: OtpInputProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const [status, setStatus] = useState<Status>('idle')
  const [focused, setFocused] = useState(false)
  // Set once the accepted slots have landed: the row becomes the verified pill.
  const [verified, setVerified] = useState(false)
  const rowRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const pillRef = useRef<HTMLSpanElement>(null)
  // Bumped on every check, so a slow answer for an old code is ignored.
  const check = useRef(0)

  const locked = status === 'checking' || status === 'accepted'
  const v = variants[variant]

  async function run(code: string) {
    if (!verify) return
    const id = ++check.current
    setStatus('checking')
    let accepted = false
    try {
      accepted = await verify(code)
    } catch {
      accepted = false
    }
    if (id !== check.current) return
    onResult?.(accepted, code)
    if (accepted) {
      setStatus('accepted')
      land()
      // Timed to Ding: the slots fill on its first strike, merge on its second (70 ms later),
      // and the pill settles as the bar rings out (~420 ms).
      const wait = prefersReducedMotion() ? 0 : 70
      window.setTimeout(() => {
        if (id === check.current) setVerified(true)
      }, wait)
    } else {
      setStatus('rejected')
      shake(rowRef.current)
      // Let the shake play with the digits still there, then clear for another try.
      window.setTimeout(() => {
        if (id !== check.current) return
        setValue('')
        setStatus('idle')
        inputRef.current?.focus()
      }, 420)
    }
  }

  /** Each slot springs as it fills in, left to right. */
  function land() {
    const slots = rowRef.current?.querySelectorAll('[data-slot]')
    if (!slots || prefersReducedMotion()) return
    slots.forEach((el, i) =>
      el.animate([{ transform: 'scale(1)' }, { transform: 'scale(0.9)' }, { transform: 'scale(1)' }], {
        duration: 220,
        delay: i * 12,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      }),
    )
  }

  /**
   * The pill starts as wide as the row, so it reads as the gaps between the filled slots
   * closing up. Then it springs in to fit its label while the check draws and the label rises.
   */
  useLayoutEffect(() => {
    const pill = pillRef.current
    const row = rowRef.current
    if (!verified || !pill || !row || prefersReducedMotion()) return
    // Starts as the whole filled row, ends as a small pill about two slots wide.
    const from = { width: `${row.offsetWidth}px`, height: `${row.offsetHeight}px` }
    const to = { width: `${pill.offsetWidth}px`, height: `${pill.offsetHeight}px` }
    pill.animate(
      [
        { ...from, opacity: 0, easing: 'ease-out' },
        { ...from, opacity: 1, offset: 0.15, easing: 'cubic-bezier(0.34, 1.3, 0.5, 1)' },
        { ...to, opacity: 1 },
      ],
      { duration: 360 },
    )
    pill.querySelector('path')?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: 220,
      delay: 110,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill: 'backwards',
    })
    pill.querySelector('[data-label]')?.animate(
      [
        { opacity: 0, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 200, delay: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' },
    )
  }, [verified])

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    if (locked) return
    const next = e.target.value.replace(/\D/g, '').slice(0, length)
    if (next === value) return
    check.current++
    setStatus('idle')
    setValue(next)
    if (next.length === length) void run(next)
  }

  // The caret always sits at the end, so typing fills the next slot and Backspace clears the last.
  function toEnd(e: SyntheticEvent<HTMLInputElement>) {
    const el = e.currentTarget
    el.setSelectionRange(el.value.length, el.value.length)
  }

  const active = focused && !locked ? Math.min(value.length, length - 1) : -1
  const half = split && length % 2 === 0 && length >= 6 ? length / 2 : -1

  return (
    <div
      ref={rowRef}
      className={cn('relative inline-flex items-center gap-1.5', disabled && 'pointer-events-none opacity-50', className)}
      aria-busy={status === 'checking' || undefined}
    >
      {Array.from({ length }, (_, i) => {
        const digit = value[i]
        const accepted = status === 'accepted'
        return (
          <span key={i} className="contents">
            {i === half && (
              <span
                aria-hidden
                className={cn(
                  'mx-1 h-0.5 w-2.5 rounded-full bg-cui-line-strong transition-opacity duration-150',
                  verified && 'opacity-0',
                )}
              />
            )}
            <span
              data-slot
              aria-hidden
              // While verifying the slots wait under the pill until it has covered them.
              style={verified ? { transitionDelay: '60ms' } : accepted ? { transitionDelay: `${i * 12}ms` } : undefined}
              className={cn(
                'relative grid h-12 w-10 place-items-center rounded-xl text-[20px] font-medium leading-none tabular-nums text-cui-fg',
                'transition-[background-color,box-shadow,color,opacity] duration-200 ease-cui-glide',
                accepted ? 'bg-cui-primary text-cui-on-primary shadow-none' : i === active ? v.active : v.slot,
                status === 'rejected' && 'opacity-60',
                verified && 'opacity-0',
              )}
            >
              {digit ? (
                <span key={digit} className="animate-[cui-fade-up_0.25s_var(--ease-cui-glide)_both]">
                  {digit}
                </span>
              ) : (
                i === active && <span className="h-5 w-0.5 animate-pulse rounded-full bg-cui-fg" />
              )}
            </span>
          </span>
        )
      })}

      {verified && (
        <span
          ref={pillRef}
          aria-hidden
          className="absolute top-1/2 left-1/2 flex h-8 -translate-1/2 items-center justify-center overflow-hidden rounded-xl bg-cui-primary px-3 text-cui-on-primary"
        >
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
            <svg viewBox="0 0 24 24" width={12} height={12} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
              {/* pathLength=1 lets the dash offset draw the mark from 0 to 1. Optically centered, as in Checkbox. */}
              <path d="m5.25 11.75 4.5 4.5 9.5-9.5" pathLength={1} strokeDasharray={1} />
            </svg>
            <span data-label className="text-sm font-medium leading-none">
              {verifiedLabel}
            </span>
          </span>
        </span>
      )}
      <span role="status" className="sr-only">
        {verified ? verifiedLabel : ''}
      </span>

      {/* One real field over the slots: it takes typing, paste and code autofill. */}
      <input
        ref={inputRef}
        aria-label={label}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="\d*"
        maxLength={length}
        value={value}
        onChange={onChange}
        onFocus={(e) => {
          setFocused(true)
          toEnd(e)
        }}
        onBlur={() => setFocused(false)}
        onSelect={toEnd}
        readOnly={locked}
        disabled={disabled}
        autoFocus={autoFocus}
        spellCheck={false}
        className="absolute inset-0 size-full cursor-text appearance-none read-only:cursor-default bg-transparent text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
      />
    </div>
  )
}

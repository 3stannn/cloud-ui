import { useRef, useState, type ChangeEvent, type SyntheticEvent } from 'react'
import { useControllableState } from '@/hooks/use-controllable-state'
import { cn } from '@/lib/cn'
import { prefersReducedMotion, shake } from '@/lib/motion'

// The active slot is marked inside its own edge, so it never looks bigger than the others.
const variants = {
  soft: { slot: 'bg-fill', active: 'bg-fill shadow-[inset_0_0_0_1px_var(--line-strong)]' },
  outline: {
    slot: 'bg-raised shadow-[inset_0_0_0_1px_var(--line-strong)]',
    active: 'bg-raised shadow-[inset_0_0_0_1px_var(--muted)]',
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
  autoFocus?: boolean
  disabled?: boolean
  className?: string
}

/**
 * A one-time code, one digit per slot. Typing, pasting and the phone's code autofill all go
 * into a single hidden field, so it behaves like one input. Once every slot is filled it
 * checks the code: right fills the slots in, wrong shakes the row and clears it.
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
  autoFocus,
  disabled,
  className,
}: OtpInputProps) {
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange })
  const [status, setStatus] = useState<Status>('idle')
  const [focused, setFocused] = useState(false)
  const rowRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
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
        duration: 380,
        delay: i * 35,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      }),
    )
  }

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
            {i === half && <span aria-hidden className="mx-1 h-0.5 w-2.5 rounded-full bg-line-strong" />}
            <span
              data-slot
              aria-hidden
              style={accepted ? { transitionDelay: `${i * 35}ms` } : undefined}
              className={cn(
                'relative grid h-12 w-10 place-items-center rounded-xl text-[20px] font-medium leading-none tabular-nums text-fg',
                'transition-[background-color,box-shadow,color,opacity] duration-200 ease-glide',
                accepted ? 'bg-primary text-on-primary shadow-none' : i === active ? v.active : v.slot,
                status === 'rejected' && 'opacity-60',
              )}
            >
              {digit ? (
                <span key={digit} className="animate-[fade-up_0.25s_var(--ease-glide)_both]">
                  {digit}
                </span>
              ) : (
                i === active && <span className="h-5 w-0.5 animate-pulse rounded-full bg-fg" />
              )}
            </span>
          </span>
        )
      })}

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
        className="absolute inset-0 size-full cursor-text appearance-none bg-transparent text-transparent caret-transparent opacity-0 outline-none selection:bg-transparent"
      />
    </div>
  )
}

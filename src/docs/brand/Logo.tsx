// The CloudUI mark: the cloud buddy's outer puffs as one solid shape, its pill eyes cut out as gaps.
// Takes the colour of the text around it. Source files live in assets/logo.
const CLOUD = 'M12.01 46.67A22 22 0 0 1 36.63 24.16A28 28 0 0 1 89.77 32.4A18 18 0 0 1 103.55 54A18 18 0 0 1 86 76H26A18 18 0 0 1 12.01 46.67Z'
const EYES = 'M45 46.5a3.5 3.5 0 0 1 7 0v7a3.5 3.5 0 0 1-7 0ZM61 46.5a3.5 3.5 0 0 1 7 0v7a3.5 3.5 0 0 1-7 0Z'

export default function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg viewBox="8 8 96 68" width={size} height={(size * 68) / 96} fill="currentColor" aria-hidden="true" className="shrink-0">
      <path fillRule="evenodd" d={CLOUD + EYES} />
    </svg>
  )
}

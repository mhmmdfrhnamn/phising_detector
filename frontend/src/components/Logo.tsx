interface LogoProps {
  variant?: 'light' | 'dark'
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
}

const SIZES = {
  sm: { icon: 'w-7 h-7', text: 'text-lg' },
  md: { icon: 'w-9 h-9', text: 'text-xl' },
  lg: { icon: 'w-12 h-12', text: 'text-2xl' },
}

export function LogoMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M32 4L8 13.5V30.5C8 46.2 18.4 56.8 32 60C45.6 56.8 56 46.2 56 30.5V13.5L32 4Z"
        fill="#4CAF4F"
      />
      <path
        d="M32 4V60C45.6 56.8 56 46.2 56 30.5V13.5L32 4Z"
        fill="#388E3B"
      />
      <path
        d="M32 10.5L14 17.6V30.5C14 42.3 21.8 50.6 32 53.5C42.2 50.6 50 42.3 50 30.5V17.6L32 10.5Z"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="1.5"
      />
      <path
        d="M22.5 32.5L28.8 38.8L42 25.2"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="42.5" cy="24.5" r="2.5" fill="#C8E6C9" />
    </svg>
  )
}

export function Logo({ variant = 'light', size = 'md', showWordmark = true }: LogoProps) {
  const s = SIZES[size]
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <LogoMark className={s.icon} />
      {showWordmark && (
        <span className={`font-bold tracking-tight leading-none ${s.text}`}>
          <span className={variant === 'dark' ? 'text-white' : 'text-charcoal'}>Phish</span>
          <span className="text-brand">Guard</span>
        </span>
      )}
    </span>
  )
}

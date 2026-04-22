'use client'

import { cn } from '@/utils'

// Inverted A with X crossmark (replaces the @ in Org@Flow)
function AtGlyph({ size }: { size: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', marginBottom: '0.08em' }}
    >
      {/* Inverted A — two legs meeting at bottom apex */}
      <line x1="2"  y1="2"  x2="10" y2="22" />
      <line x1="18" y1="2"  x2="10" y2="22" />
      {/* X crossmark — center at (10, 11), spans 6×6 so it reads as X not + */}
      <line x1="7"  y1="8"  x2="13" y2="14" />
      <line x1="7"  y1="14" x2="13" y2="8"  />
    </svg>
  )
}

const SIZE = {
  xs:  { text: 'text-base',  glyph: 14, gap: 'gap-0' },
  sm:  { text: 'text-xl',    glyph: 18, gap: 'gap-0' },
  md:  { text: 'text-2xl',   glyph: 23, gap: 'gap-0' },
  lg:  { text: 'text-4xl',   glyph: 37, gap: 'gap-0' },
  xl:  { text: 'text-5xl',   glyph: 47, gap: 'gap-0' },
} as const

interface LogoProps {
  size?: keyof typeof SIZE
  className?: string
  /** Override glyph + "Flow" colour (defaults to blue-600) */
  accentColor?: string
}

export default function Logo({ size = 'md', className, accentColor }: LogoProps) {
  const { text, glyph, gap } = SIZE[size]
  const accent = accentColor ?? 'text-blue-600'

  return (
    <span
      className={cn(
        'inline-flex items-center font-bold tracking-tight select-none',
        gap,
        className,
      )}
    >
      <span className={cn(text, 'text-slate-800')}>Org</span>
      <span className={cn(accent)}>
        <AtGlyph size={glyph} />
      </span>
      <span className={cn(text, accent)}>Flow</span>
    </span>
  )
}

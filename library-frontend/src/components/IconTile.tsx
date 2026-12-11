import type { LucideIcon } from 'lucide-react'

type Tone = 'gray' | 'cream' | 'onDark'

const TONES: Record<Tone, string> = {
  gray: 'bg-tile-gray text-muted',
  cream: 'bg-tile-cream text-accent-dark',
  onDark: 'bg-white/15 text-white', // on the navy active nav item
}

interface IconTileProps {
  icon: LucideIcon
  tone?: Tone
  className?: string
}

/** 40px rounded square with a soft tint and a darker icon. Decorative only. */
export default function IconTile({ icon: Icon, tone = 'gray', className = '' }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONES[tone]} ${className}`}
    >
      <Icon size={20} />
    </span>
  )
}

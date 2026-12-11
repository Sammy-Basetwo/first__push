import type { ReactNode } from 'react'

export interface HeroStat {
  label: string
  value: string | number
  /** "gold" for key numbers (default), "white" for neutral values. */
  tone?: 'gold' | 'white'
  /** Smaller text for words such as "Up to Date". */
  compact?: boolean
}

interface HeroCardProps {
  /** Small label on the left, e.g. "Library Account". */
  eyebrow: string
  /** Muted brand label on the right, e.g. "KISII UNIVERSITY". */
  brand: string
  stats: HeroStat[]
  /** Show skeletons instead of the numbers while data loads. */
  loading?: boolean
  /** Action buttons row (gold + dark-outline Buttons). */
  children?: ReactNode
}

/** Dark card with a subtle gold arc, a stats row and action buttons. */
export default function HeroCard({
  eyebrow,
  brand,
  stats,
  loading = false,
  children,
}: HeroCardProps) {
  return (
    <section
      aria-label={eyebrow}
      className="relative overflow-hidden rounded-2xl bg-ink p-6 text-white shadow-sm sm:p-8"
    >
      <div className="hero-arc pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative">
        <div className="flex items-center justify-between gap-4">
          <h2 className="card-title">{eyebrow}</h2>
          <p className="label-caps text-subtle">{brand}</p>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label}>
              <dt className="label-caps text-subtle">{stat.label}</dt>
              <dd className="mt-2">
                {loading ? (
                  <span className="skeleton block h-10 w-20 opacity-20" aria-label="Loading" />
                ) : (
                  <span
                    className={`font-bold ${
                      stat.compact ? 'text-2xl leading-10' : 'stat-number'
                    } ${stat.tone === 'white' ? 'text-white' : 'text-accent'}`}
                  >
                    {stat.value}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>

        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  )
}

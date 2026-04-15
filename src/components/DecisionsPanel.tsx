import type { Decision, Priority } from '../types'

interface Props {
  decisions: Decision[]
  animationDelay?: boolean
}

const PRIORITY_ORDER: Record<Priority, number> = { high: 0, medium: 1, low: 2 }

const PRIORITY_STYLES: Record<Priority, { badge: string; bar: string; label: string }> = {
  high: {
    badge: 'bg-priority-high-bg text-priority-high',
    bar: 'bg-priority-high',
    label: 'Priorité haute',
  },
  medium: {
    badge: 'bg-priority-medium-bg text-priority-medium',
    bar: 'bg-priority-medium',
    label: 'Priorité moyenne',
  },
  low: {
    badge: 'bg-priority-low-bg text-priority-low',
    bar: 'bg-priority-low',
    label: 'Priorité basse',
  },
}

export default function DecisionsPanel({ decisions, animationDelay = false }: Props) {
  const sorted = [...decisions].sort(
    (a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]
  )

  return (
    <div className="space-y-3">
      {sorted.map((decision, i) => {
        const styles = PRIORITY_STYLES[decision.priority]
        return (
          <div
            key={i}
            style={animationDelay ? { animationDelay: `${200 + i * 80}ms` } : undefined}
            className={[
              'bg-surface rounded-xl border border-border p-5',
              animationDelay ? 'animate-[fadeIn_0.4s_ease-out_forwards] opacity-0' : '',
            ].join(' ')}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles.badge}`}
                >
                  {styles.label}
                </span>
                {decision.timeframe && (
                  <span className="text-xs text-ink-muted border border-border rounded-full px-2.5 py-0.5">
                    {decision.timeframe}
                  </span>
                )}
              </div>
            </div>

            <p className="font-semibold text-ink mb-1.5">{decision.action}</p>
            <p className="text-sm text-ink-muted leading-relaxed mb-3">{decision.rationale}</p>

            {decision.impact && (
              <p className="text-xs text-ink font-medium mb-3">
                Impact attendu : <span className="text-accent">{decision.impact}</span>
              </p>
            )}

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-xs text-ink-muted">Confiance</span>
                <span className="text-xs font-medium text-ink">{decision.confidence}%</span>
              </div>
              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${styles.bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, decision.confidence))}%` }}
                />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

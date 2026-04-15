import type { Metric } from '../types'

interface Props {
  metrics: Metric[]
  animationDelay?: boolean
}

function formatDelta(delta: number, unit?: string): string {
  const sign = delta > 0 ? '+' : ''
  return `${sign}${delta}${unit === '%' ? '%' : ''}`
}

export default function MetricsGrid({ metrics, animationDelay = false }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {metrics.map((metric, i) => (
        <div
          key={i}
          style={animationDelay ? { animationDelay: `${i * 60}ms` } : undefined}
          className={[
            'bg-surface rounded-xl p-4 border border-border',
            animationDelay ? 'animate-[fadeIn_0.4s_ease-out_forwards] opacity-0' : '',
          ].join(' ')}
        >
          <p className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-2">
            {metric.label}
          </p>
          <p className="text-2xl font-semibold text-ink leading-none mb-1">
            {metric.value}
            {metric.unit && (
              <span className="text-base font-normal text-ink-muted ml-0.5">{metric.unit}</span>
            )}
          </p>
          {metric.delta !== undefined && metric.delta !== null && (
            <p
              className={[
                'text-sm font-medium',
                metric.delta > 0
                  ? 'text-positive'
                  : metric.delta < 0
                  ? 'text-negative'
                  : 'text-ink-muted',
              ].join(' ')}
            >
              {formatDelta(metric.delta, metric.unit)}
            </p>
          )}
          {metric.interpretation && (
            <p className="text-xs text-ink-muted mt-2 leading-snug">{metric.interpretation}</p>
          )}
        </div>
      ))}
    </div>
  )
}

import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { ChartConfig } from '../types'

interface Props {
  config: ChartConfig
  animationDelay?: boolean
}

const DEFAULT_COLORS = ['#3730a3', '#059669', '#D97706', '#DC2626', '#6366f1']

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-surface border border-border rounded-lg shadow-lg px-3 py-2 text-sm">
      <p className="font-medium text-ink mb-1">{label}</p>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {payload.map((entry: any, i: number) => (
        <p key={i} style={{ color: entry.color }} className="text-xs">
          {entry.name}: <span className="font-semibold">{entry.value?.toLocaleString('fr-FR')}</span>
        </p>
      ))}
    </div>
  )
}

export default function ChartBlock({ config, animationDelay = false }: Props) {
  // Only keep keys that actually exist in the data
  const validKeys = config.dataKey.filter(k => config.data.some(d => k in d))

  if (validKeys.length === 0 || config.data.length === 0) {
    return (
      <div className="bg-surface rounded-xl border border-border p-6 flex items-center justify-center h-48">
        <p className="text-sm text-ink-muted">Données insuffisantes pour afficher le graphique.</p>
      </div>
    )
  }

  const colors = config.colors?.length ? config.colors : DEFAULT_COLORS

  const renderSeries = () =>
    validKeys.map((key, i) => {
      const color = colors[i] ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length]
      const isLine =
        config.type === 'line' ||
        (config.type === 'mixed' && i >= Math.ceil(validKeys.length / 2))

      return isLine ? (
        <Line
          key={key}
          type="monotone"
          dataKey={key}
          stroke={color}
          strokeWidth={2}
          dot={false}
          name={key}
        />
      ) : (
        <Bar
          key={key}
          dataKey={key}
          fill={color}
          name={key}
          radius={[4, 4, 0, 0]}
          maxBarSize={48}
        />
      )
    })

  return (
    <div
      style={animationDelay ? { animationDelay: '300ms' } : undefined}
      className={[
        'bg-surface rounded-xl border border-border p-6',
        animationDelay ? 'animate-[fadeIn_0.4s_ease-out_forwards] opacity-0' : '',
      ].join(' ')}
    >
      {config.title && (
        <h3 className="text-sm font-semibold text-ink mb-4">{config.title}</h3>
      )}

      {/* Custom legend */}
      <div className="flex flex-wrap gap-4 mb-4">
        {validKeys.map((key, i) => (
          <div key={key} className="flex items-center gap-1.5">
            <span
              className="inline-block w-3 h-3 rounded-sm"
              style={{ backgroundColor: colors[i] ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length] }}
            />
            <span className="text-xs text-ink-muted">{key}</span>
          </div>
        ))}
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={config.data} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#6B7280' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#6B7280' }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip content={<CustomTooltip />} />
          {renderSeries()}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

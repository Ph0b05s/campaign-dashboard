import type { Source } from '../types'

const SOURCES: { id: Source; label: string; description: string }[] = [
  { id: 'klaviyo', label: 'Klaviyo', description: 'Email marketing' },
  { id: 'ga4', label: 'GA4', description: 'Analytics web' },
  { id: 'meta', label: 'Meta Ads', description: 'Publicité sociale' },
  { id: 'shopify', label: 'Shopify', description: 'E-commerce' },
]

interface Props {
  selected: Source
  onSelect: (source: Source) => void
}

export default function SourceSelector({ selected, onSelect }: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {SOURCES.map(({ id, label, description }) => (
        <button
          key={id}
          onClick={() => onSelect(id)}
          className={[
            'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-150 cursor-pointer',
            selected === id
              ? 'bg-accent text-white shadow-sm'
              : 'bg-surface border border-border text-ink-muted hover:border-accent hover:text-accent',
          ].join(' ')}
        >
          <span>{label}</span>
          <span
            className={[
              'text-xs hidden sm:inline',
              selected === id ? 'text-white/70' : 'text-ink-muted',
            ].join(' ')}
          >
            {description}
          </span>
        </button>
      ))}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Analysis, AnalysisResult, Source } from '../types'

const SOURCE_LABEL: Record<Source, string> = {
  klaviyo: 'Klaviyo',
  ga4: 'GA4',
  meta: 'Meta Ads',
  shopify: 'Shopify',
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function scoreLabel(score: number): string {
  if (score >= 75) return 'text-positive'
  if (score >= 50) return 'text-priority-medium'
  return 'text-negative'
}

interface Props {
  open: boolean
  onClose: () => void
  onSelect: (result: AnalysisResult, source: Source) => void
}

export default function HistoryDrawer({ open, onClose, onSelect }: Props) {
  const [analyses, setAnalyses] = useState<Analysis[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    supabase
      .from('analyses')
      .select('id, source, created_at, result')
      .order('created_at', { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setAnalyses((data as Analysis[]) ?? [])
        setLoading(false)
      })
  }, [open])

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/20 z-40 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      {/* Drawer */}
      <div
        className={[
          'fixed top-0 right-0 h-full w-80 md:w-96 bg-surface border-l border-border z-50',
          'flex flex-col shadow-xl transition-transform duration-300',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-ink">Historique</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-background transition-colors cursor-pointer text-ink-muted"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <svg className="w-5 h-5 animate-spin text-ink-muted" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : analyses.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 gap-2 text-center px-6">
              <p className="text-sm text-ink-muted">Aucune analyse enregistrée.</p>
              <p className="text-xs text-ink-muted">Vos analyses apparaîtront ici après connexion.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {analyses.map(analysis => (
                <button
                  key={analysis.id}
                  onClick={() => {
                    onSelect(analysis.result, analysis.source as Source)
                    onClose()
                  }}
                  className="w-full text-left px-5 py-4 hover:bg-background transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium bg-accent-light text-accent rounded-full px-2.5 py-0.5">
                      {SOURCE_LABEL[analysis.source as Source]}
                    </span>
                    <span className={`text-sm font-semibold ${scoreLabel(analysis.result.score)}`}>
                      {analysis.result.score}/100
                    </span>
                  </div>
                  <p className="text-xs text-ink-muted mb-1">{formatDate(analysis.created_at)}</p>
                  <p className="text-sm text-ink line-clamp-2 leading-snug">
                    {analysis.result.summary}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

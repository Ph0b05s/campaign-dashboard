import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import type { Analysis, Source } from '../types'

const SOURCE_LABEL: Record<Source, string> = {
  klaviyo: 'Klaviyo',
  ga4: 'GA4',
  meta: 'Meta Ads',
  shopify: 'Shopify',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function scoreColor(score: number) {
  if (score >= 75) return 'text-positive'
  if (score >= 50) return 'text-priority-medium'
  return 'text-negative'
}

export default function History() {
  const navigate = useNavigate()
  const [analyses, setAnalyses] = useState<Analysis[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('analyses')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setAnalyses((data as Analysis[]) ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-surface border-b border-border sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/analyse')}
              className="text-ink-muted hover:text-ink transition-colors cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
            <h1 className="font-semibold text-ink text-sm">Historique des analyses</h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <svg className="w-6 h-6 animate-spin text-ink-muted" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : analyses.length === 0 ? (
          <div className="text-center py-24 space-y-2">
            <p className="text-ink font-medium">Aucune analyse enregistrée</p>
            <p className="text-sm text-ink-muted">Vos analyses apparaîtront ici après votre première utilisation.</p>
            <button
              onClick={() => navigate('/analyse')}
              className="mt-4 inline-flex items-center gap-2 bg-accent text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent/90 transition-colors cursor-pointer"
            >
              Lancer une analyse
            </button>
          </div>
        ) : (
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Source</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide">Date</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide hidden md:table-cell">Score</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-ink-muted uppercase tracking-wide hidden lg:table-cell">Résumé</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {analyses.map(analysis => (
                  <tr
                    key={analysis.id}
                    onClick={() =>
                      navigate('/analyse', { state: { result: analysis.result, source: analysis.source } })
                    }
                    className="hover:bg-background cursor-pointer transition-colors"
                  >
                    <td className="px-5 py-4">
                      <span className="inline-block bg-accent-light text-accent text-xs font-medium rounded-full px-2.5 py-0.5">
                        {SOURCE_LABEL[analysis.source as Source]}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-ink-muted whitespace-nowrap">
                      {formatDate(analysis.created_at)}
                    </td>
                    <td className="px-5 py-4 hidden md:table-cell">
                      <span className={`font-semibold ${scoreColor(analysis.result.score)}`}>
                        {analysis.result.score}/100
                      </span>
                    </td>
                    <td className="px-5 py-4 text-ink-muted hidden lg:table-cell max-w-xs">
                      <span className="line-clamp-1">{analysis.result.summary}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}

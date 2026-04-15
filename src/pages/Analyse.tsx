import { useState, useRef, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { analyseData } from '../lib/anthropic'
import SourceSelector from '../components/SourceSelector'
import InputPanel from '../components/InputPanel'
import MetricsGrid from '../components/MetricsGrid'
import ChartBlock from '../components/ChartBlock'
import DecisionsPanel from '../components/DecisionsPanel'
import HistoryDrawer from '../components/HistoryDrawer'
import type { Source, AppState, AnalysisResult } from '../types'

const LOADING_MESSAGES = [
  'Analyse des données en cours...',
  'Identification des tendances clés...',
  'Génération des recommandations stratégiques...',
  'Calcul du score de santé global...',
  'Finalisation de l\'analyse...',
]

function scoreInfo(score: number): { label: string; color: string; bg: string } {
  if (score >= 75) return { label: 'Campagne performante', color: 'text-positive', bg: 'bg-positive-bg' }
  if (score >= 50) return { label: 'Résultats corrects', color: 'text-priority-medium', bg: 'bg-priority-medium-bg' }
  if (score >= 25) return { label: 'Optimisation requise', color: 'text-negative', bg: 'bg-negative-bg' }
  return { label: 'Alerte — action requise', color: 'text-negative', bg: 'bg-negative-bg' }
}

export default function Analyse() {
  const location = useLocation()
  const [source, setSource] = useState<Source>('klaviyo')
  const [appState, setAppState] = useState<AppState>('idle')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isInputCollapsed, setIsInputCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0])
  const hasAnimated = useRef(false)

  // Accept a result passed via router state (from History page)
  useEffect(() => {
    const state = location.state as { result?: AnalysisResult; source?: Source } | null
    if (state?.result) {
      setResult(state.result)
      if (state.source) setSource(state.source)
      setAppState('success')
      setIsInputCollapsed(true)
      hasAnimated.current = true // already seen, no re-animation
    }
  }, [location.state])

  // Rotate loading messages
  useEffect(() => {
    if (appState !== 'loading') return
    let i = 0
    const interval = setInterval(() => {
      i = (i + 1) % LOADING_MESSAGES.length
      setLoadingMessage(LOADING_MESSAGES[i])
    }, 1800)
    return () => clearInterval(interval)
  }, [appState])

  const handleAnalyse = async (rawInput: string) => {
    setAppState('loading')
    setErrorMsg(null)
    setLoadingMessage(LOADING_MESSAGES[0])

    try {
      const analysisResult = await analyseData(rawInput, source)
      setResult(analysisResult)
      setAppState('success')
      setIsInputCollapsed(true)

      const shouldAnimate = !hasAnimated.current
      hasAnimated.current = true
      if (!shouldAnimate) {
        // Force re-mount animations on subsequent analyses by briefly resetting
        hasAnimated.current = false
        setTimeout(() => { hasAnimated.current = true }, 500)
      }

      // Persist to Supabase (fire-and-forget)
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        supabase.from('analyses').insert({
          user_id: user.id,
          source,
          raw_input: rawInput,
          result: analysisResult,
        }).then(() => {})
      }
    } catch (err) {
      setAppState('error')
      setErrorMsg(err instanceof Error ? err.message : 'Une erreur inattendue est survenue.')
      setIsInputCollapsed(false)
    }
  }

  const handleHistorySelect = (selectedResult: AnalysisResult, selectedSource: Source) => {
    setResult(selectedResult)
    setSource(selectedSource)
    setAppState('success')
    setIsInputCollapsed(true)
    hasAnimated.current = true
  }

  const doAnimate = appState === 'success' && !hasAnimated.current

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="bg-surface border-b border-border sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="font-semibold text-ink text-sm">Campaign Dashboard</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setDrawerOpen(true)}
              className="flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer px-3 py-1.5 rounded-lg hover:bg-background"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Historique
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="text-sm text-ink-muted hover:text-ink transition-colors cursor-pointer px-3 py-1.5 rounded-lg hover:bg-background"
            >
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Source selector */}
        <div>
          <SourceSelector selected={source} onSelect={s => { setSource(s); setIsInputCollapsed(false) }} />
        </div>

        {/* Input panel */}
        <InputPanel
          source={source}
          onAnalyse={handleAnalyse}
          loading={appState === 'loading'}
          isCollapsed={isInputCollapsed}
          onToggleCollapse={() => setIsInputCollapsed(v => !v)}
        />

        {/* Loading state */}
        {appState === 'loading' && (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="relative">
              <svg className="w-10 h-10 animate-spin text-accent" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-ink-muted transition-all duration-500">
              {loadingMessage}
            </p>
          </div>
        )}

        {/* Error state */}
        {appState === 'error' && errorMsg && (
          <div className="bg-negative-bg border border-negative/20 rounded-xl px-5 py-4 flex items-start gap-3">
            <svg className="w-5 h-5 text-negative mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-negative mb-0.5">Erreur d'analyse</p>
              <p className="text-sm text-negative/80">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* Results */}
        {appState === 'success' && result && (
          <div className="space-y-6">
            {/* Score + Summary row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Score */}
              <div
                style={doAnimate ? { animationDelay: '0ms' } : undefined}
                className={[
                  'bg-surface border border-border rounded-xl p-5 flex flex-col items-center justify-center gap-2',
                  doAnimate ? 'animate-[fadeIn_0.4s_ease-out_forwards] opacity-0' : '',
                ].join(' ')}
              >
                {/* Circular score */}
                <div className="relative w-20 h-20">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9" fill="none" stroke="#E5E7EB" strokeWidth="2.5" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15.9"
                      fill="none"
                      stroke={result.score >= 75 ? '#059669' : result.score >= 50 ? '#D97706' : '#DC2626'}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeDasharray={`${(result.score / 100) * 100} 100`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-bold text-ink">{result.score}</span>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-xs font-medium text-ink-muted uppercase tracking-wide">Score global</p>
                  <p className={`text-sm font-semibold mt-0.5 ${scoreInfo(result.score).color}`}>
                    {scoreInfo(result.score).label}
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div
                style={doAnimate ? { animationDelay: '60ms' } : undefined}
                className={[
                  'md:col-span-2 bg-surface border border-border rounded-xl p-5',
                  doAnimate ? 'animate-[fadeIn_0.4s_ease-out_forwards] opacity-0' : '',
                ].join(' ')}
              >
                <p className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-2">Synthèse</p>
                <p className="text-sm text-ink leading-relaxed">{result.summary}</p>
              </div>
            </div>

            {/* Metrics */}
            <MetricsGrid metrics={result.metrics} animationDelay={doAnimate} />

            {/* Chart */}
            <ChartBlock config={result.chart} animationDelay={doAnimate} />

            {/* Decisions */}
            <div>
              <h2 className="text-sm font-semibold text-ink mb-3 uppercase tracking-wide">
                Recommandations
              </h2>
              <DecisionsPanel decisions={result.decisions} animationDelay={doAnimate} />
            </div>
          </div>
        )}
      </main>

      <HistoryDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSelect={handleHistorySelect}
      />
    </div>
  )
}

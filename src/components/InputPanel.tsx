import { useState, useRef, useEffect } from 'react'
import type { Source, InputMode } from '../types'
import { parseCSV } from '../lib/parsers'

const MAX_CHARS = 8000

const PLACEHOLDERS: Record<Source, string> = {
  klaviyo: `Collez vos données Klaviyo ici...
Ex: Campaign Name, Open Rate, Click Rate, Revenue
Black Friday, 42.3%, 8.1%, 12400€
Cyber Monday, 38.1%, 6.4%, 9800€`,
  ga4: `Collez vos données GA4 ici...
Ex: Page, Sessions, Bounce Rate, Conversions
/homepage, 8234, 45.2%, 312
/product/x, 4120, 38.1%, 89`,
  meta: `Collez vos données Meta Ads ici...
Ex: Ad Set, Impressions, CPM, CTR, ROAS
Retargeting, 142000, 8.20€, 2.4%, 3.8
Prospection, 380000, 5.10€, 1.1%, 1.9`,
  shopify: `Collez vos données Shopify ici...
Ex: Date, Orders, AOV, Conversion Rate
2024-01-15, 142, 87€, 3.2%
2024-01-16, 118, 94€, 2.8%`,
}

interface Props {
  source: Source
  onAnalyse: (input: string) => void
  loading: boolean
  isCollapsed: boolean
  onToggleCollapse: () => void
}

export default function InputPanel({
  source,
  onAnalyse,
  loading,
  isCollapsed,
  onToggleCollapse,
}: Props) {
  const [mode, setMode] = useState<InputMode>('text')
  const [textValue, setTextValue] = useState('')
  const [csvText, setCsvText] = useState<string | null>(null)
  const [csvFileName, setCsvFileName] = useState<string | null>(null)
  const [csvError, setCsvError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Reset CSV state when switching modes
  useEffect(() => {
    if (mode === 'text') {
      setCsvText(null)
      setCsvFileName(null)
      setCsvError(null)
    }
  }, [mode])

  const handleFile = async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      setCsvError('Seuls les fichiers .csv sont acceptés.')
      return
    }
    setCsvError(null)
    setCsvFileName(null)
    setCsvText(null)
    try {
      const parsed = await parseCSV(file)
      setCsvText(parsed)
      setCsvFileName(`${file.name} (${(file.size / 1024).toFixed(1)} ko)`)
    } catch (err) {
      setCsvError(err instanceof Error ? err.message : 'Erreur de lecture du fichier.')
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const inputValue = mode === 'text' ? textValue : (csvText ?? '')
  const isReady = inputValue.trim().length > 0
  const charCount = (mode === 'text' ? textValue : (csvText ?? '')).length

  const handleSubmit = () => {
    if (!isReady || loading) return
    const trimmed = inputValue.slice(0, MAX_CHARS)
    onAnalyse(trimmed)
  }

  // Collapsed summary bar
  if (isCollapsed) {
    return (
      <div
        className="bg-surface border border-border rounded-xl px-5 py-3 flex items-center justify-between cursor-pointer hover:border-accent transition-colors"
        onClick={onToggleCollapse}
      >
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-muted">Données chargées :</span>
          <span className="text-sm font-medium text-ink truncate max-w-xs">
            {csvFileName ?? (textValue.slice(0, 60) + (textValue.length > 60 ? '...' : ''))}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-ink-muted capitalize">{source}</span>
          <svg className="w-4 h-4 text-ink-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface border border-border rounded-xl p-6 space-y-4">
      {/* Mode toggle */}
      <div className="flex items-center gap-1 bg-background rounded-lg p-1 w-fit">
        {(['text', 'csv'] as InputMode[]).map(m => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={[
              'px-4 py-1.5 rounded-md text-sm font-medium transition-all cursor-pointer',
              mode === m
                ? 'bg-surface shadow-sm text-ink'
                : 'text-ink-muted hover:text-ink',
            ].join(' ')}
          >
            {m === 'text' ? 'Texte libre' : 'Upload CSV'}
          </button>
        ))}
      </div>

      {/* Input area */}
      {mode === 'text' ? (
        <div className="space-y-2">
          <textarea
            value={textValue}
            onChange={e => setTextValue(e.target.value.slice(0, MAX_CHARS))}
            placeholder={PLACEHOLDERS[source]}
            rows={8}
            className="w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-accent transition-colors font-mono"
          />
          <div className="flex justify-between items-center">
            <p className="text-xs text-ink-muted">
              Collez vos données brutes dans n'importe quel format (CSV, tableau copié, export texte).
            </p>
            <span className={`text-xs ${charCount > MAX_CHARS * 0.9 ? 'text-negative' : 'text-ink-muted'}`}>
              {charCount.toLocaleString('fr-FR')} / {MAX_CHARS.toLocaleString('fr-FR')}
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={[
              'border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all',
              dragOver
                ? 'border-accent bg-accent-light'
                : csvFileName
                ? 'border-positive bg-positive-bg'
                : 'border-border hover:border-accent hover:bg-accent-light/30',
            ].join(' ')}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={e => {
                const f = e.target.files?.[0]
                if (f) handleFile(f)
              }}
            />
            {csvFileName ? (
              <div className="space-y-1">
                <svg className="w-6 h-6 text-positive mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium text-ink">{csvFileName}</p>
                <p className="text-xs text-ink-muted">Cliquer pour remplacer</p>
              </div>
            ) : (
              <div className="space-y-2">
                <svg className="w-8 h-8 text-ink-muted mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="text-sm font-medium text-ink">
                  {dragOver ? 'Déposer le fichier...' : 'Glisser-déposer un fichier CSV'}
                </p>
                <p className="text-xs text-ink-muted">ou cliquer pour parcourir</p>
              </div>
            )}
          </div>

          {csvError && (
            <p className="text-sm text-negative bg-negative-bg rounded-lg px-3 py-2">{csvError}</p>
          )}
        </div>
      )}

      {/* Submit */}
      <div className="flex items-center justify-between pt-1">
        <p className="text-xs text-ink-muted">
          Aucune donnée n'est envoyée avant de cliquer sur Analyser.
        </p>
        <button
          onClick={handleSubmit}
          disabled={!isReady || loading}
          className={[
            'flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-all cursor-pointer',
            isReady && !loading
              ? 'bg-accent text-white hover:bg-accent/90 shadow-sm'
              : 'bg-border text-ink-muted cursor-not-allowed',
          ].join(' ')}
        >
          {loading ? (
            <>
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Analyse en cours...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              Analyser
            </>
          )}
        </button>
      </div>
    </div>
  )
}

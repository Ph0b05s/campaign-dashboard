export type Source = 'klaviyo' | 'ga4' | 'meta' | 'shopify'

export type InputMode = 'text' | 'csv'

export type AppState = 'idle' | 'loading' | 'success' | 'error'

export type Priority = 'high' | 'medium' | 'low'

export type ChartType = 'bar' | 'line' | 'mixed'

export interface Metric {
  label: string
  value: string | number
  delta?: number
  unit?: string
  interpretation?: string
}

export interface ChartDataPoint {
  name: string
  [key: string]: string | number
}

export interface ChartConfig {
  type: ChartType
  title?: string
  dataKey: string[]
  colors: string[]
  data: ChartDataPoint[]
}

export interface Decision {
  action: string
  rationale: string
  priority: Priority
  confidence: number
  timeframe?: string
  impact?: string
}

export interface AnalysisResult {
  score: number
  summary: string
  metrics: Metric[]
  chart: ChartConfig
  decisions: Decision[]
}

export interface Analysis {
  id: string
  user_id: string
  source: Source
  raw_input: string
  result: AnalysisResult
  created_at: string
}

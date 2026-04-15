import { supabase } from './supabase'
import type { AnalysisResult, Source } from '../types'

export async function analyseData(rawInput: string, source: Source): Promise<AnalysisResult> {
  // Retrieve current session token — the server will verify it
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    throw new Error('Vous devez être connecté pour lancer une analyse.')
  }

  let response: Response
  try {
    response = await fetch('/api/analyse', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ rawInput, source }),
    })
  } catch {
    throw new Error('Connexion impossible au serveur. Vérifiez votre connexion réseau.')
  }

  const data = await response.json() as { error?: string } & Partial<AnalysisResult>

  if (!response.ok) {
    throw new Error(data.error ?? `Erreur serveur (${response.status}).`)
  }

  return data as AnalysisResult
}

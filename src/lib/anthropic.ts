import { supabase } from './supabase'
import type { AnalysisResult, Source } from '../types'

type Source_ = Source

const SOURCE_CONTEXT: Record<Source_, string> = {
  klaviyo: 'données email marketing (taux ouverture, clics, conversions, revenus par email)',
  ga4: 'données analytics web (sessions, utilisateurs, taux rebond, conversions, entonnoirs)',
  meta: 'données publicité Meta (impressions, CPM, CPC, CTR, ROAS, fréquence)',
  shopify: 'données e-commerce (commandes, panier moyen, taux conversion, LTV client)',
}

const SYSTEM_PROMPT = `Tu es un analyste marketing senior expert en data-driven decision making.
Tu analyses des données de performance marketing et génères des recommandations
stratégiques actionnables. Réponds UNIQUEMENT en JSON valide sans backticks.`

function buildUserMessage(rawInput: string, source: Source_): string {
  return `Source: ${source} — ${SOURCE_CONTEXT[source]}

Données brutes:
${rawInput.slice(0, 8000)}

Retourne un objet JSON avec exactement cette structure (rien d'autre) :
{
  "score": number entre 0 et 100,
  "summary": "3-4 phrases de synthèse neutre et factuelle",
  "metrics": [
    {
      "label": "nom court max 3 mots",
      "value": "valeur formatée",
      "delta": number ou null (positif=bon, négatif=mauvais),
      "unit": "% ou € ou vide",
      "interpretation": "1 phrase"
    }
  ],
  "chart": {
    "type": "bar" ou "line" ou "mixed",
    "title": "titre du graphique",
    "dataKey": ["clé1", "clé2"],
    "colors": ["#hexcolor1", "#hexcolor2"],
    "data": [{ "name": "label", "clé1": number, "clé2": number }]
  },
  "decisions": [
    {
      "action": "verbe + action courte",
      "rationale": "2 phrases max data-driven",
      "priority": "high" ou "medium" ou "low",
      "confidence": number entre 0 et 100,
      "impact": "impact attendu chiffré si possible",
      "timeframe": "immédiat" ou "1-2 semaines" ou "1 mois+"
    }
  ]
}`
}

function parseAndValidate(text: string): AnalysisResult {
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim()
  let parsed: AnalysisResult
  try {
    parsed = JSON.parse(cleaned) as AnalysisResult
  } catch {
    throw new Error("L'IA a retourné une réponse invalide. Reformatez vos données et réessayez.")
  }
  if (
    typeof parsed.score !== 'number' ||
    !Array.isArray(parsed.metrics) ||
    !Array.isArray(parsed.decisions) ||
    typeof parsed.summary !== 'string'
  ) {
    throw new Error("La réponse de l'IA est incomplète. Réessayez avec des données plus structurées.")
  }
  return parsed
}

// ─── DEV: direct browser call (localhost only) ────────────────────────────────
async function callDirect(rawInput: string, source: Source_): Promise<AnalysisResult> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic({
    apiKey: import.meta.env.VITE_ANTHROPIC_API_KEY,
    dangerouslyAllowBrowser: true,
  })
  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserMessage(rawInput, source) }],
    })
    const text = response.content[0].type === 'text' ? response.content[0].text : ''
    return parseAndValidate(text)
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('401')) throw new Error('Clé API invalide. Vérifiez VITE_ANTHROPIC_API_KEY dans .env.local.')
    if (msg.includes('429')) throw new Error('Quota API dépassé. Réessayez dans quelques instants.')
    throw new Error(`Erreur API : ${msg}`)
  }
}

// ─── PROD: proxied through Vercel serverless function (key stays server-side) ─
async function callViaProxy(rawInput: string, source: Source_): Promise<AnalysisResult> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Vous devez être connecté pour lancer une analyse.')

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
  if (!response.ok) throw new Error(data.error ?? `Erreur serveur (${response.status}).`)
  return data as AnalysisResult
}

// ─── Public API ───────────────────────────────────────────────────────────────
export async function analyseData(rawInput: string, source: Source): Promise<AnalysisResult> {
  if (import.meta.env.DEV) {
    return callDirect(rawInput, source)
  }
  return callViaProxy(rawInput, source)
}

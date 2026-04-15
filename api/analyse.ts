import type { VercelRequest, VercelResponse } from '@vercel/node'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'

type Source = 'klaviyo' | 'ga4' | 'meta' | 'shopify'

const SOURCE_CONTEXT: Record<Source, string> = {
  klaviyo: 'données email marketing (taux ouverture, clics, conversions, revenus par email)',
  ga4: 'données analytics web (sessions, utilisateurs, taux rebond, conversions, entonnoirs)',
  meta: 'données publicité Meta (impressions, CPM, CPC, CTR, ROAS, fréquence)',
  shopify: 'données e-commerce (commandes, panier moyen, taux conversion, LTV client)',
}

const SYSTEM_PROMPT = `Tu es un analyste marketing senior expert en data-driven decision making.
Tu analyses des données de performance marketing et génères des recommandations
stratégiques actionnables. Réponds UNIQUEMENT en JSON valide sans backticks.`

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée.' })
  }

  // 1. Verify Supabase session — only authenticated users can use the API
  const authHeader = req.headers.authorization
  const token = authHeader?.replace('Bearer ', '').trim()

  if (!token) {
    return res.status(401).json({ error: 'Non authentifié. Reconnectez-vous.' })
  }

  const supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!
  )

  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) {
    return res.status(401).json({ error: 'Session expirée. Reconnectez-vous.' })
  }

  // 2. Validate request body
  const { rawInput, source } = req.body as { rawInput?: string; source?: Source }

  if (!rawInput || !source) {
    return res.status(400).json({ error: 'Données manquantes dans la requête.' })
  }

  const validSources: Source[] = ['klaviyo', 'ga4', 'meta', 'shopify']
  if (!validSources.includes(source)) {
    return res.status(400).json({ error: 'Source invalide.' })
  }

  // 3. Call Anthropic server-side (API key never reaches the browser)
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

  const userMessage = `Source: ${source} — ${SOURCE_CONTEXT[source]}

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

  let text = ''
  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    })
    text = response.content[0].type === 'text' ? response.content[0].text : ''
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : ''
    if (msg.includes('401') || msg.includes('auth')) {
      return res.status(502).json({ error: 'Clé API Anthropic invalide côté serveur.' })
    }
    if (msg.includes('429') || msg.includes('quota')) {
      return res.status(429).json({ error: 'Quota API dépassé. Réessayez dans quelques instants.' })
    }
    return res.status(502).json({ error: `Erreur API : ${msg}` })
  }

  // 4. Parse and validate the JSON response
  const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*/gi, '').trim()

  let parsed: unknown
  try {
    parsed = JSON.parse(cleaned)
  } catch {
    return res.status(502).json({
      error: "L'IA a retourné une réponse invalide. Veuillez reformater vos données et réessayer.",
    })
  }

  const result = parsed as Record<string, unknown>
  if (
    typeof result.score !== 'number' ||
    !Array.isArray(result.metrics) ||
    !Array.isArray(result.decisions) ||
    typeof result.summary !== 'string'
  ) {
    return res.status(502).json({
      error: "La réponse de l'IA est incomplète. Veuillez réessayer avec des données plus structurées.",
    })
  }

  return res.status(200).json(parsed)
}

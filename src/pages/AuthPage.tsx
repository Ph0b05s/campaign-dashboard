import { useState } from 'react'
import { supabase } from '../lib/supabase'

type AuthState = 'idle' | 'loading' | 'sent' | 'error'

export default function AuthPage() {
  const [email, setEmail] = useState('')
  const [authState, setAuthState] = useState<AuthState>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return

    setAuthState('loading')
    setErrorMsg('')

    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/analyse`,
        },
      })

      if (error) {
        setAuthState('error')
        setErrorMsg(
          error.message.includes('rate')
            ? 'Trop de tentatives. Attendez quelques minutes avant de réessayer.'
            : `Erreur : ${error.message}`
        )
      } else {
        setAuthState('sent')
      }
    } catch {
      setAuthState('error')
      setErrorMsg('Impossible de contacter le serveur. Vérifiez votre connexion.')
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo / Brand */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-accent mb-4">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h1 className="text-xl font-semibold text-ink">Campaign Dashboard</h1>
          <p className="text-sm text-ink-muted mt-1">Analyse IA de vos campagnes marketing</p>
        </div>

        {/* Card */}
        <div className="bg-surface border border-border rounded-2xl p-8">
          {authState === 'sent' ? (
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-positive-bg mb-2">
                <svg className="w-6 h-6 text-positive" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <h2 className="font-semibold text-ink">Vérifiez votre email</h2>
              <p className="text-sm text-ink-muted">
                Un lien de connexion a été envoyé à <strong>{email}</strong>. Cliquez dessus pour accéder à l'application.
              </p>
              <button
                onClick={() => setAuthState('idle')}
                className="text-sm text-accent hover:underline mt-2 cursor-pointer"
              >
                Utiliser une autre adresse
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-ink mb-1.5">
                  Adresse email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  required
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 focus:outline-none focus:border-accent transition-colors"
                />
              </div>

              {authState === 'error' && (
                <p className="text-sm text-negative bg-negative-bg rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={authState === 'loading' || !email.trim()}
                className={[
                  'w-full flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer',
                  authState === 'loading' || !email.trim()
                    ? 'bg-border text-ink-muted cursor-not-allowed'
                    : 'bg-accent text-white hover:bg-accent/90',
                ].join(' ')}
              >
                {authState === 'loading' ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Envoi en cours...
                  </>
                ) : (
                  'Envoyer le lien magique'
                )}
              </button>

              <p className="text-xs text-ink-muted text-center">
                Connexion sans mot de passe. Un lien unique vous sera envoyé.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

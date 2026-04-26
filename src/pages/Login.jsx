import React, { useState } from 'react'
import { useAuth } from '../hooks/useAuth.jsx'
import { hasSupabase } from '../lib/supabase.js'

export default function Login() {
  const { login, resetPassword, error, setError } = useAuth()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [mode, setMode]         = useState('login') // 'login' | 'forgot'
  const [forgotSent, setForgotSent] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    await login(email, password)
    setLoading(false)
  }

  async function handleForgot(e) {
    e.preventDefault()
    setLoading(true)
    const { error: err } = await resetPassword(email)
    setLoading(false)
    if (!err) setForgotSent(true)
    else setError(err)
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--black)', padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 400 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 700,
            color: 'var(--gold)', letterSpacing: '-.01em', marginBottom: 6,
          }}>
            ✂ BarberBook
          </div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Sistema de Agendamento para Barbearias
          </div>
        </div>

        <div className="card card-gold" style={{ padding: 28 }}>

          {mode === 'login' && (
            <>
              <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 20 }}>
                Acesso do barbeiro
              </div>

              <form onSubmit={handleLogin}>
                <label>E-mail</label>
                <input
                  type="email" value={email} autoComplete="email"
                  onChange={e => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  required
                />

                <label style={{ marginTop: 14 }}>Senha</label>
                <input
                  type="password" value={password} autoComplete="current-password"
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />

                {error && (
                  <div style={{ marginTop: 12, padding: '9px 12px', background: 'rgba(232,80,80,.1)', border: '1px solid rgba(232,80,80,.3)', borderRadius: 6, fontSize: 13, color: 'var(--danger)' }}>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-gold btn-full"
                  style={{ marginTop: 18, height: 42, fontSize: 14 }}
                  disabled={loading}
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                </button>
              </form>

              <button
                className="btn btn-ghost btn-full"
                style={{ marginTop: 10, fontSize: 12 }}
                onClick={() => { setMode('forgot'); setError('') }}
              >
                Esqueci minha senha
              </button>
            </>
          )}

          {mode === 'forgot' && !forgotSent && (
            <>
              <div style={{ fontSize: 16, fontWeight: 500, marginBottom: 6 }}>Recuperar senha</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 18 }}>
                Informe seu e-mail e enviaremos um link de redefinição.
              </div>
              <form onSubmit={handleForgot}>
                <label>E-mail</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="seu@email.com" required />
                {error && (
                  <div style={{ marginTop: 12, padding: '9px 12px', background: 'rgba(232,80,80,.1)', border: '1px solid rgba(232,80,80,.3)', borderRadius: 6, fontSize: 13, color: 'var(--danger)' }}>
                    {error}
                  </div>
                )}
                <button type="submit" className="btn btn-gold btn-full" style={{ marginTop: 16 }} disabled={loading}>
                  {loading ? 'Enviando...' : 'Enviar link'}
                </button>
              </form>
              <button className="btn btn-ghost btn-full" style={{ marginTop: 8, fontSize: 12 }} onClick={() => { setMode('login'); setError('') }}>
                ← Voltar ao login
              </button>
            </>
          )}

          {mode === 'forgot' && forgotSent && (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>📬</div>
              <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 6 }}>Link enviado!</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
                Verifique seu e-mail <strong>{email}</strong> e clique no link para redefinir sua senha.
              </div>
              <button className="btn btn-ghost btn-full" style={{ fontSize: 12 }} onClick={() => { setMode('login'); setForgotSent(false) }}>
                ← Voltar ao login
              </button>
            </div>
          )}
        </div>

        {/* Demo hint */}
        {!hasSupabase && (
          <div style={{ marginTop: 16, padding: '10px 14px', background: 'rgba(201,168,76,.07)', border: '1px solid rgba(201,168,76,.2)', borderRadius: 8, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>
            <strong style={{ color: 'var(--gold)' }}>Modo demo</strong> — Supabase não configurado.<br />
            Use: <code style={{ color: 'var(--gold-light)' }}>demo@barberbook.app</code> / <code style={{ color: 'var(--gold-light)' }}>barber123</code>
          </div>
        )}
      </div>
    </div>
  )
}

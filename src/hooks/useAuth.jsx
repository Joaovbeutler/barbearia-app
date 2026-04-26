import React, { createContext, useContext, useEffect, useState } from 'react'

const AuthContext = createContext(null)

const DEMO_USER = { id: 'demo', email: 'demo@barberbook.app', name: 'Bruno Cardoso' }
const DEMO_PASS = 'barber123'

// Lazy-load supabase para não quebrar se não estiver configurado
function getSupabase() {
  try {
    const url  = import.meta.env.VITE_SUPABASE_URL
    const anon = import.meta.env.VITE_SUPABASE_ANON
    if (!url || !anon) return null
    // Dynamic import já resolvido no bundle — usa o singleton do módulo
    const { supabase } = require('../lib/supabase.js')
    return supabase
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')

  const hasSupabase = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON)

  useEffect(() => {
    // Modo demo (sem Supabase)
    if (!hasSupabase) {
      try {
        const saved = localStorage.getItem('bb_demo_session')
        if (saved) setUser(JSON.parse(saved))
      } catch {}
      setLoading(false)
      return
    }

    // Com Supabase
    let cleanup = () => {}
    import('../lib/supabase.js').then(({ supabase }) => {
      if (!supabase) { setLoading(false); return }
      supabase.auth.getSession()
        .then(({ data }) => {
          setUser(data?.session?.user ?? null)
          setLoading(false)
        })
        .catch(() => setLoading(false))

      const { data: listener } = supabase.auth.onAuthStateChange((_ev, session) => {
        setUser(session?.user ?? null)
      })
      cleanup = () => listener?.subscription?.unsubscribe?.()
    }).catch(() => setLoading(false))

    return () => cleanup()
  }, [])

  async function login(email, password) {
    setError('')

    if (!hasSupabase) {
      if (email === DEMO_USER.email && password === DEMO_PASS) {
        localStorage.setItem('bb_demo_session', JSON.stringify(DEMO_USER))
        setUser(DEMO_USER)
        return { error: null }
      }
      const msg = 'E-mail ou senha incorretos.'
      setError(msg)
      return { error: msg }
    }

    try {
      const { supabase } = await import('../lib/supabase.js')
      const { error: err } = await supabase.auth.signInWithPassword({ email, password })
      if (err) { setError(err.message); return { error: err.message } }
      return { error: null }
    } catch (e) {
      const msg = e.message || 'Erro ao conectar'
      setError(msg)
      return { error: msg }
    }
  }

  async function logout() {
    if (!hasSupabase) {
      localStorage.removeItem('bb_demo_session')
      setUser(null)
      return
    }
    try {
      const { supabase } = await import('../lib/supabase.js')
      await supabase.auth.signOut()
    } catch {}
    setUser(null)
  }

  async function resetPassword(email) {
    if (!hasSupabase) return { error: 'Configure o Supabase para usar recuperação de senha.' }
    try {
      const { supabase } = await import('../lib/supabase.js')
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/reset-password',
      })
      return { error: err?.message ?? null }
    } catch (e) {
      return { error: e.message }
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, error, setError, login, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

import { createClient } from '@supabase/supabase-js'

// ─── Cole aqui suas credenciais do Supabase ───────────────────────────────────
// Encontre em: supabase.com → seu projeto → Settings → API
const SUPABASE_URL  = import.meta.env.VITE_SUPABASE_URL  || ''
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON || ''

export const supabase = (SUPABASE_URL && SUPABASE_ANON)
  ? createClient(SUPABASE_URL, SUPABASE_ANON)
  : null

export const hasSupabase = !!supabase

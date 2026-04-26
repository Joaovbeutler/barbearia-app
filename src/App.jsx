import React, { useState, useEffect } from 'react'
import { AuthProvider, useAuth } from './hooks/useAuth.jsx'
import { useToast } from './hooks/useToast.js'
import Dashboard from './components/Dashboard.jsx'
import NewAppointment from './components/NewAppointment.jsx'
import Vacations from './components/Vacations.jsx'
import Alerts from './components/Alerts.jsx'
import Settings from './components/Settings.jsx'
import Login from './pages/Login.jsx'
import PublicBooking from './pages/PublicBooking.jsx'

const TABS = [
  { id: 'dashboard', label: 'Agenda',  icon: '📅' },
  { id: 'new',       label: 'Agendar', icon: '➕' },
  { id: 'vacations', label: 'Férias',  icon: '🌴' },
  { id: 'alerts',    label: 'Alertas', icon: '🔔' },
  { id: 'settings',  label: 'Config',  icon: '⚙️' },
]

// ─── Roteamento simples por URL path ─────────────────────────────────────────
function getRoute() {
  try {
    const path = window.location.pathname
    if (path.startsWith('/agendar/')) return { page: 'public', slug: path.split('/agendar/')[1] || '' }
    if (path === '/agendar') return { page: 'public', slug: '' }
    return { page: 'admin' }
  } catch {
    return { page: 'admin' }
  }
}

// ─── Helpers seguros ──────────────────────────────────────────────────────────
function safeGetConfig() {
  try {
    const raw = localStorage.getItem('bb_config')
    if (raw) return JSON.parse(raw)
  } catch {}
  return { shopName: 'Barbearia Bruno Cardoso', publicSlug: 'bruno-cardoso', barberName: 'Bruno Cardoso' }
}

// ─── Painel Admin ─────────────────────────────────────────────────────────────
function AdminPanel() {
  const { user, logout } = useAuth()
  const { toast, show: showToast } = useToast()
  const [tab, setTab] = useState('dashboard')
  const [cfg, setCfg] = useState(safeGetConfig)

  // Recarrega config quando muda de aba (ex: após salvar nas configurações)
  useEffect(() => { setCfg(safeGetConfig()) }, [tab])

  const publicUrl = `${window.location.origin}/agendar/${cfg.publicSlug || 'barbearia'}`

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)' }}>

      {/* Top nav */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(10,10,10,.96)', backdropFilter: 'blur(10px)',
        borderBottom: '1px solid var(--border-subtle)',
        padding: '0 16px', display: 'flex', alignItems: 'center', gap: 10, height: 54,
        flexWrap: 'wrap',
      }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, color: 'var(--gold)', letterSpacing: '-.01em', whiteSpace: 'nowrap' }}>
          ✂ BarberBook
        </span>
        <span style={{ fontSize: 12, color: 'var(--text-muted)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {cfg.shopName}
        </span>

        {/* Copiar link do cliente */}
        <button className="btn btn-sm" style={{ fontSize: 11, whiteSpace: 'nowrap' }}
          onClick={() => {
            navigator.clipboard.writeText(publicUrl).then(() => showToast('Link copiado! 🔗'))
          }}>
          🔗 Link cliente
        </button>

        {/* Abrir página pública */}
        <button className="btn btn-gold btn-sm" style={{ fontSize: 11, whiteSpace: 'nowrap' }}
          onClick={() => window.open(publicUrl, '_blank')}>
          Página pública ↗
        </button>

        {/* Avatar + logout */}
        <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 500, color: 'var(--gold)', flexShrink: 0 }}>
          {((user?.email || user?.name || 'B')[0]).toUpperCase()}
        </div>
        <button className="btn btn-ghost btn-sm" style={{ fontSize: 11 }} onClick={logout}>Sair</button>
      </nav>

      <div style={{ maxWidth: 960, margin: '0 auto', padding: '16px 14px' }}>

        {/* Tab bar */}
        <div style={{ display: 'flex', gap: 2, marginBottom: 18, background: 'var(--surface)', borderRadius: 10, padding: 4, border: '1px solid var(--border-subtle)' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: '7px 4px', border: 'none', borderRadius: 7,
              background: tab === t.id ? 'var(--surface2)' : 'transparent',
              color: tab === t.id ? 'var(--gold)' : 'var(--text-muted)',
              fontFamily: 'var(--font-body)', fontSize: 12, fontWeight: tab === t.id ? 500 : 400,
              cursor: 'pointer', transition: 'all .15s',
              boxShadow: tab === t.id ? '0 0 0 1px var(--border)' : 'none',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4,
            }}>
              <span style={{ fontSize: 13 }}>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {tab === 'dashboard' && <Dashboard onNewAppt={() => setTab('new')} />}
        {tab === 'new'       && <NewAppointment onSave={() => setTab('dashboard')} toast={showToast} />}
        {tab === 'vacations' && <Vacations toast={showToast} />}
        {tab === 'alerts'    && <Alerts toast={showToast} />}
        {tab === 'settings'  && <Settings toast={showToast} />}
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

// ─── Auth Gate ────────────────────────────────────────────────────────────────
function AuthGate() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--black)', flexDirection: 'column', gap: 16 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: 'var(--gold)', fontWeight: 700 }}>✂ BarberBook</div>
        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Carregando...</div>
      </div>
    )
  }

  return user ? <AdminPanel /> : <Login />
}

// ─── Root ─────────────────────────────────────────────────────────────────────
export default function App() {
  const [route] = useState(getRoute)

  if (route.page === 'public') {
    return <PublicBooking slug={route.slug} onBack={() => { window.location.href = '/' }} />
  }

  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  )
}

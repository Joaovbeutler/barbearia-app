import React, { useState, useEffect } from 'react'
import {
  initGcal, requestGcalAccess, restoreGcalToken,
  isGcalConnected, disconnectGcal, gcalConfigured
} from '../lib/gcal.js'

const CALENDARS_KEY = 'bb_gcal_calendars'

const DEFAULT_CALENDARS = [
  { id: 'primary', label: 'Calendário principal', active: true, color: '#4285F4' },
  { id: 'family10818344589966144331@group.calendar.google.com', label: 'Família', active: true, color: '#F4B400' },
  { id: 'pt.brazilian#holiday@group.v.calendar.google.com', label: 'Feriados no Brasil', active: true, color: '#F4511E' },
]

export function useGcalCalendars() {
  const [calendars, setCalendars] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CALENDARS_KEY)) || DEFAULT_CALENDARS }
    catch { return DEFAULT_CALENDARS }
  })
  function save(updated) {
    setCalendars(updated)
    localStorage.setItem(CALENDARS_KEY, JSON.stringify(updated))
  }
  function toggle(id) {
    save(calendars.map(c => c.id === id ? { ...c, active: !c.active } : c))
  }
  return { calendars, toggle, activeIds: calendars.filter(c => c.active).map(c => c.id) }
}

export default function GcalConnect({ toast }) {
  const [connected, setConnected] = useState(false)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')
  const { calendars, toggle } = useGcalCalendars()

  useEffect(() => {
    initGcal().then(() => {
      const restored = restoreGcalToken()
      setConnected(restored)
    })
  }, [])

  async function handleConnect() {
    setLoading(true); setError('')
    try {
      await initGcal()
      await requestGcalAccess()
      setConnected(true)
      toast && toast('Google Calendar conectado!')
    } catch (e) {
      setError(e.message || 'Erro ao conectar')
    } finally {
      setLoading(false)
    }
  }

  function handleDisconnect() {
    disconnectGcal()
    setConnected(false)
    toast && toast('Google Calendar desconectado')
  }

  if (!gcalConfigured) {
    return (
      <div style={{ padding:'14px 16px', background:'var(--color-background-warning)', border:'0.5px solid var(--color-border-warning)', borderRadius:'var(--border-radius-md)', fontSize:13 }}>
        <div style={{ fontWeight:500, color:'var(--color-text-warning)', marginBottom:6 }}>Configuração necessária</div>
        <div style={{ color:'var(--color-text-warning)', lineHeight:1.6 }}>
          Adicione <code style={{ background:'rgba(0,0,0,.1)', padding:'1px 5px', borderRadius:3 }}>VITE_GCAL_CLIENT_ID=seu_client_id</code> no <code>.env.local</code>.<br/>
          Veja as instruções no <code>README.md</code> do projeto.
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* Status de conexão */}
      <div style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 16px', background:'var(--color-background-secondary)', border:'0.5px solid var(--color-border-tertiary)', borderRadius:'var(--border-radius-lg)', marginBottom:12 }}>
        <div style={{ width:36, height:36, borderRadius:'50%', background: connected ? '#EAF3DE' : 'var(--color-background-primary)', border:`0.5px solid ${connected ? '#97C459' : 'var(--color-border-secondary)'}`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, flexShrink:0 }}>
          {connected ? '✅' : '📅'}
        </div>
        <div style={{ flex:1 }}>
          <div style={{ fontSize:14, fontWeight:500, color:'var(--color-text-primary)' }}>
            Google Calendar
          </div>
          <div style={{ fontSize:12, color: connected ? '#3B6D11' : 'var(--color-text-secondary)' }}>
            {connected ? 'Conectado — compromissos pessoais bloqueiam slots automaticamente' : 'Não conectado'}
          </div>
        </div>
        {connected
          ? <button className="btn" style={{ fontSize:12, color:'var(--color-text-danger)', borderColor:'var(--color-border-danger)' }} onClick={handleDisconnect}>Desconectar</button>
          : <button className="btn" style={{ fontSize:12, fontWeight:500, background:'#4285F4', borderColor:'#4285F4', color:'#fff' }} onClick={handleConnect} disabled={loading}>
              {loading ? 'Conectando...' : '🔗 Conectar com Google'}
            </button>
        }
      </div>

      {error && (
        <div style={{ padding:'10px 14px', background:'var(--color-background-danger)', border:'0.5px solid var(--color-border-danger)', borderRadius:'var(--border-radius-md)', fontSize:12, color:'var(--color-text-danger)', marginBottom:12 }}>
          {error}
        </div>
      )}

      {/* Calendários a monitorar */}
      {connected && (
        <div>
          <div style={{ fontSize:12, fontWeight:500, color:'var(--color-text-secondary)', textTransform:'uppercase', letterSpacing:'.05em', marginBottom:8 }}>
            Calendários monitorados
          </div>
          {calendars.map(cal => (
            <div key={cal.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:'var(--border-radius-md)', border:'0.5px solid var(--color-border-tertiary)', background:'var(--color-background-secondary)', marginBottom:6, cursor:'pointer' }} onClick={() => toggle(cal.id)}>
              <div style={{ width:10, height:10, borderRadius:2, background:cal.color, flexShrink:0 }} />
              <span style={{ fontSize:13, flex:1, color:'var(--color-text-primary)' }}>{cal.label}</span>
              <div style={{ width:36, height:20, borderRadius:10, background: cal.active ? '#1D9E75' : 'var(--color-background-primary)', border:`0.5px solid ${cal.active ? '#1D9E75' : 'var(--color-border-secondary)'}`, position:'relative', transition:'.2s', flexShrink:0 }}>
                <div style={{ position:'absolute', top:3, left: cal.active ? 19 : 3, width:13, height:13, borderRadius:'50%', background:'white', transition:'.2s' }} />
              </div>
            </div>
          ))}
          <div style={{ fontSize:11, color:'var(--color-text-secondary)', marginTop:8, lineHeight:1.6 }}>
            Eventos destes calendários são lidos a cada vez que um cliente abre a página de agendamento. Compromissos pessoais aparecem como "Indisponível" sem revelar o motivo.
          </div>
        </div>
      )}
    </div>
  )
}

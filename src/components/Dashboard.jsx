import React, { useState, useEffect } from 'react'
import { getAppointments, getAppointmentsSync, updateAppointmentStatus, formatDate, todayStr, isVacationDay, getVacationsSync } from '../lib/store.js'

const STATUS_LABEL = { confirmed: 'Confirmado', pending: 'Pendente', canceled: 'Cancelado' }
const STATUS_CLASS  = { confirmed: 'confirmed', pending: 'pending', canceled: 'canceled' }
const BADGE_CLASS   = { confirmed: 'badge-ok', pending: 'badge-pend', canceled: 'badge-cancel' }

export default function Dashboard({ onNewAppt }) {
  const [appts,   setAppts]   = useState(() => getAppointmentsSync())
  const [selDate, setSelDate] = useState(todayStr())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getAppointments().then(data => { setAppts(Array.isArray(data) ? data : []); setLoading(false) })
  }, [])

  const today       = todayStr()
  const safeAppts   = Array.isArray(appts) ? appts : []
  const todayAppts  = safeAppts.filter(a => a.date === today && a.status !== 'canceled')
  const pendingCount = safeAppts.filter(a => a.status === 'pending').length
  const todayRevenue = todayAppts.filter(a => a.status === 'confirmed').reduce((s, a) => s + (a.price || 0), 0)
  const dayAppts    = safeAppts.filter(a => a.date === selDate).sort((a, b) => a.time.localeCompare(b.time))

  async function changeStatus(id, status) {
    const updated = await updateAppointmentStatus(id, status)
    setAppts(Array.isArray(updated) ? updated : [])
  }

  const year = 2026, month = 3
  const firstDow    = new Date(year, month, 1).getDay()
  const daysInMonth = 31
  const apptDays    = new Set(safeAppts.filter(a => a.status !== 'canceled').map(a => a.date.slice(8).replace(/^0/, '')))

  return (
    <div>
      <div className="grid3" style={{ marginBottom: 14 }}>
        <div className="metric">
          <div className="metric-val">{todayAppts.length}</div>
          <div className="metric-lbl">Agendamentos hoje</div>
        </div>
        <div className="metric">
          <div className="metric-val" style={{ color: 'var(--warning)' }}>{pendingCount}</div>
          <div className="metric-lbl">Pendentes</div>
        </div>
        <div className="metric">
          <div className="metric-val" style={{ color: 'var(--gold)' }}>R$ {todayRevenue}</div>
          <div className="metric-lbl">Receita hoje</div>
        </div>
      </div>

      <div className="grid2">
        {/* Calendário */}
        <div className="card card-gold">
          <div className="section-title">Calendário — Abril 2026</div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:3, marginBottom:8 }}>
            {['D','S','T','Q','Q','S','S'].map((d,i) => (
              <div key={i} style={{ fontSize:11, textAlign:'center', color:'var(--text-muted)', fontWeight:500 }}>{d}</div>
            ))}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:3 }}>
            {Array(firstDow).fill(null).map((_,i) => <div key={'e'+i} />)}
            {Array.from({ length: daysInMonth }, (_,i) => {
              const day     = i + 1
              const dateStr = `2026-04-${String(day).padStart(2,'0')}`
              const isToday = dateStr === today
              const hasAppt = apptDays.has(String(day))
              const isVac   = getVacationsSync().some(v => dateStr >= v.start && dateStr <= v.end)
              const dow     = (firstDow + i) % 7
              const isSel   = dateStr === selDate
              let bg = 'transparent', color = (dow===0||dow===6) ? 'var(--text-dim)' : 'var(--text-muted)', border = 'none'
              if (isToday) { bg = 'var(--gold)'; color = 'var(--black)' }
              else if (isSel) { bg = 'var(--surface2)'; border = '1px solid var(--gold-dim)'; color = 'var(--text)' }
              else if (isVac) { bg = 'rgba(232,168,56,.12)' }
              return (
                <div key={day} onClick={() => setSelDate(dateStr)}
                  style={{ aspectRatio:'1', display:'flex', alignItems:'center', justifyContent:'center',
                    flexDirection:'column', fontSize:12, borderRadius:5, background:bg, color, border,
                    cursor:'pointer', position:'relative', transition:'all .1s' }}>
                  {day}
                  {hasAppt && !isToday && <span style={{ position:'absolute', bottom:2, width:4, height:4, borderRadius:'50%', background:'var(--success)' }} />}
                </div>
              )
            })}
          </div>
          <div style={{ display:'flex', gap:12, marginTop:12, flexWrap:'wrap' }}>
            {[['var(--gold)','Hoje'],['var(--success)','Com agendamento'],['rgba(232,168,56,.4)','Férias']].map(([c,l]) => (
              <span key={l} style={{ fontSize:11, color:'var(--text-muted)', display:'flex', alignItems:'center', gap:5 }}>
                <span style={{ width:8, height:8, borderRadius:2, background:c, display:'inline-block' }} />{l}
              </span>
            ))}
          </div>
        </div>

        {/* Lista do dia */}
        <div className="card">
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
            <div className="section-title" style={{ marginBottom:0, flex:1 }}>
              {formatDate(selDate)} {selDate === today && <span className="badge badge-gold" style={{ marginLeft:8, fontSize:10 }}>Hoje</span>}
            </div>
            <button className="btn btn-gold btn-sm" onClick={onNewAppt}>+ Novo</button>
          </div>
          {loading ? (
            <div style={{ textAlign:'center', padding:'32px 0', color:'var(--text-dim)', fontSize:13 }}>Carregando...</div>
          ) : dayAppts.length === 0 ? (
            <div style={{ textAlign:'center', padding:'32px 0', color:'var(--text-dim)', fontSize:13 }}>Nenhum agendamento neste dia</div>
          ) : (
            <div className="scroll-list">
              {dayAppts.map(a => (
                <div key={a.id} className={`appt-row ${STATUS_CLASS[a.status]}`}>
                  <span style={{ fontSize:13, fontWeight:500, minWidth:46, color:'var(--gold)' }}>{a.time}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:500, color:'var(--text)', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{a.name}</div>
                    <div style={{ fontSize:11, color:'var(--text-muted)' }}>{a.service} · R$ {a.price}</div>
                  </div>
                  <span className={`badge ${BADGE_CLASS[a.status]}`}>{STATUS_LABEL[a.status]}</span>
                  {a.status === 'pending' && (
                    <div style={{ display:'flex', gap:4 }}>
                      <button className="btn btn-sm" style={{ padding:'4px 8px', fontSize:11, background:'rgba(76,175,125,.15)', borderColor:'rgba(76,175,125,.3)', color:'var(--success)' }}
                        onClick={() => changeStatus(a.id, 'confirmed')}>✓</button>
                      <button className="btn btn-danger btn-sm" style={{ padding:'4px 8px', fontSize:11 }}
                        onClick={() => changeStatus(a.id, 'canceled')}>✕</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

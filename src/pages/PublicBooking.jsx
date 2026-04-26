import React, { useState, useEffect } from 'react'
import {
  getConfig, getServices, getVacations, getAppointments,
  addAppointment, buildMessage, buildWhatsAppLink,
  formatDate, isVacationDay, getAvailableSlots, todayStr,
  defaultConfig, defaultServices,
} from '../lib/store.js'
import {
  initGcal, restoreGcalToken, isGcalConnected,
  getPersonalEvents, getSlotsBlockedByGcal,
  createBookingEvent, downloadICS, getGoogleCalendarLink,
} from '../lib/gcal.js'

const STEPS = ['Serviço', 'Data & Hora', 'Seus dados', 'Confirmação']

export default function PublicBooking({ onBack, slug }) {
  const [cfg,       setCfg]       = useState(defaultConfig)
  const [services,  setServices]  = useState(defaultServices)
  const [vacations, setVacations] = useState([])
  const [loading,   setLoading]   = useState(true)

  const [step,  setStep]  = useState(0)
  const [form,  setForm]  = useState({ serviceId:null, date:'', time:'', name:'', phone:'', notes:'' })
  const [slots, setSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [booked, setBooked] = useState(null)

  const selService = services.find(s => s.id === form.serviceId)
  const setField = (k,v) => setForm(f => ({ ...f, [k]:v }))

  useEffect(() => {
    restoreGcalToken()
    Promise.all([getConfig(), getServices(), getVacations()])
      .then(([c, s, v]) => { setCfg(c); setServices(s); setVacations(v) })
      .finally(() => setLoading(false))
    initGcal()
  }, [])

  async function handleDate(v) {
    setField('date', v); setField('time', '')
    if (!v) { setSlots([]); return }
    setLoadingSlots(true)
    try {
      const appts = await getAppointments()
      let base    = getAvailableSlots(v, cfg, appts, vacations)
      if (isGcalConnected()) {
        const calIds = (JSON.parse(localStorage.getItem('bb_gcal_calendars')||'[]')).filter(c=>c.active).map(c=>c.id)
        const personal = await getPersonalEvents(v, calIds.length ? calIds : ['primary'])
        base = getSlotsBlockedByGcal(base, personal, selService?.duration || cfg.slotMinutes)
      }
      setSlots(base)
    } catch(e) {
      const appts = await getAppointments()
      setSlots(getAvailableSlots(v, cfg, appts, vacations))
    } finally { setLoadingSlots(false) }
  }

  async function confirm() {
    const appt = await addAppointment({ date:form.date, time:form.time, name:form.name, phone:form.phone, service:selService.name, price:selService.price, duration:selService.duration, notes:form.notes })
    if (isGcalConnected()) {
      try {
        const ev = await createBookingEvent(appt, cfg)
        if (ev?.id) {
          const list = JSON.parse(localStorage.getItem('bb_appointments')||'[]')
          localStorage.setItem('bb_appointments', JSON.stringify(list.map(a => a.id===appt.id ? {...a,gcalEventId:ev.id} : a)))
        }
      } catch(e) { console.warn('GCal event error:', e) }
    }
    setBooked(appt); setStep(3)
    const msg = buildMessage(cfg.msgConfirm, { nome:form.name, barbearia:cfg.shopName, data:formatDate(form.date), hora:form.time, servico:selService.name })
    setTimeout(() => window.open(buildWhatsAppLink(form.phone, msg), '_blank'), 600)
  }

  const activeVac = vacations.find(v => { const t=todayStr(); return t>=v.start && t<=v.end })

  const slotStyle = (s) => ({
    padding:'9px 4px', textAlign:'center', fontSize:12, fontWeight:500, borderRadius:'var(--border-radius-md)',
    cursor: s.booked ? 'not-allowed' : 'pointer',
    border:`0.5px solid ${form.time===s.time ? 'var(--color-border-primary)' : s.blockedByGcal ? 'var(--color-border-warning)' : s.booked ? 'var(--color-border-danger)' : 'var(--color-border-tertiary)'}`,
    background: form.time===s.time ? 'var(--color-text-primary)' : s.blockedByGcal ? 'var(--color-background-warning)' : s.booked ? 'var(--color-background-danger)' : 'var(--color-background-secondary)',
    color: form.time===s.time ? 'var(--color-background-primary)' : s.blockedByGcal ? 'var(--color-text-warning)' : s.booked ? 'var(--color-text-danger)' : 'var(--color-text-primary)',
    transition:'all .12s',
  })

  if (loading) return (
    <div style={{ minHeight:'100vh', background:'var(--color-background-tertiary)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--color-text-secondary)', fontSize:14 }}>
      Carregando...
    </div>
  )

  return (
    <div style={{ minHeight:'100vh', background:'var(--color-background-tertiary)', display:'flex', flexDirection:'column', alignItems:'center' }}>

      <div style={{ width:'100%', padding:'22px 20px 18px', background:'var(--color-background-primary)', borderBottom:'0.5px solid var(--color-border-tertiary)', display:'flex', flexDirection:'column', alignItems:'center', textAlign:'center' }}>
        <div style={{ fontSize:24, fontWeight:500, color:'var(--color-text-primary)', marginBottom:4 }}>✂ {cfg.shopName}</div>
        <div style={{ fontSize:13, color:'var(--color-text-secondary)' }}>{cfg.address} · {cfg.instagram}</div>
        {onBack && <button className="btn" style={{ marginTop:12, fontSize:12 }} onClick={onBack}>← Painel do barbeiro</button>}
      </div>

      {activeVac && (
        <div style={{ width:'100%', maxWidth:520, padding:'12px 16px', marginTop:14 }}>
          <div style={{ padding:'10px 14px', background:'var(--color-background-warning)', border:'0.5px solid var(--color-border-warning)', borderRadius:'var(--border-radius-md)', fontSize:13, color:'var(--color-text-warning)' }}>
            ⚠️ {cfg.barberName} está em {activeVac.type.toLowerCase()} até {formatDate(activeVac.end)}.{activeVac.message ? ` ${activeVac.message}` : ''}
          </div>
        </div>
      )}

      {step < 3 && (
        <div style={{ display:'flex', margin:'18px auto 0', padding:'0 16px', width:'100%', maxWidth:520 }}>
          {STEPS.slice(0,3).map((s,i) => (
            <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:4 }}>
              <div style={{ width:28,height:28,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:500,
                background: i===step ? 'var(--color-text-primary)' : i<step ? 'var(--color-background-success)' : 'var(--color-background-secondary)',
                color: i===step ? 'var(--color-background-primary)' : i<step ? 'var(--color-text-success)' : 'var(--color-text-secondary)',
                border:`0.5px solid ${i<step ? 'var(--color-border-success)' : 'var(--color-border-tertiary)'}` }}>
                {i<step ? '✓' : i+1}
              </div>
              <span style={{ fontSize:10, color: i===step ? 'var(--color-text-primary)' : 'var(--color-text-secondary)', letterSpacing:'.04em', textTransform:'uppercase' }}>{s}</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ width:'100%', maxWidth:520, padding:'16px 16px 48px' }}>

        {step===0 && (
          <div>
            <div style={{ fontSize:13,color:'var(--color-text-secondary)',marginBottom:12 }}>Escolha o serviço:</div>
            <div style={{ display:'flex',flexDirection:'column',gap:8 }}>
              {services.map(s => (
                <div key={s.id} onClick={() => { setField('serviceId',s.id); setStep(1) }}
                  style={{ padding:'14px 16px',borderRadius:'var(--border-radius-lg)',cursor:'pointer',
                    background: form.serviceId===s.id ? 'var(--color-background-info)' : 'var(--color-background-primary)',
                    border:`0.5px solid ${form.serviceId===s.id ? 'var(--color-border-info)' : 'var(--color-border-tertiary)'}`,
                    display:'flex',justifyContent:'space-between',alignItems:'center',transition:'all .15s' }}>
                  <div>
                    <div style={{ fontSize:14,fontWeight:500,color:'var(--color-text-primary)' }}>{s.name}</div>
                    <div style={{ fontSize:12,color:'var(--color-text-secondary)',marginTop:2 }}>⏱ {s.duration} min</div>
                  </div>
                  <span style={{ fontSize:15,fontWeight:500 }}>R$ {s.price}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {step===1 && (
          <div>
            <div style={{ padding:'10px 14px',background:'var(--color-background-secondary)',borderRadius:'var(--border-radius-md)',marginBottom:14,fontSize:13 }}>
              Serviço: <strong>{selService?.name}</strong> · R$ {selService?.price}
            </div>
            <label>Escolha a data</label>
            <input type="date" value={form.date} onChange={e=>handleDate(e.target.value)} min={todayStr()} />

            {loadingSlots && (
              <div style={{ marginTop:14, textAlign:'center', fontSize:13, color:'var(--color-text-secondary)', padding:'16px 0' }}>
                ⟳ Verificando agenda e Google Calendar...
              </div>
            )}
            {!loadingSlots && form.date && slots.length===0 && (
              <div style={{ marginTop:10,padding:'10px 14px',background:'var(--color-background-danger)',border:'0.5px solid var(--color-border-danger)',borderRadius:'var(--border-radius-md)',fontSize:12,color:'var(--color-text-danger)' }}>
                {isVacationDay(form.date,vacations) ? '🌴 Dia bloqueado — barbeiro em férias.' : new Date(form.date+'T12:00').getDay()===0 ? '⛔ Fechado aos domingos.' : 'Sem horários disponíveis nesta data.'}
              </div>
            )}
            {!loadingSlots && slots.length>0 && (
              <>
                <label style={{ marginTop:14 }}>Horários disponíveis</label>
                <div style={{ display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:6 }}>
                  {slots.map(s => <div key={s.time} onClick={() => !s.booked && setField('time',s.time)} title={s.blockedByGcal ? `Ocupado: ${s.gcalEvent}` : ''} style={slotStyle(s)}>{s.time}</div>)}
                </div>
                <div style={{ display:'flex',gap:12,marginTop:8,flexWrap:'wrap' }}>
                  {[['var(--color-text-success)','Disponível'],['var(--color-text-danger)','Ocupado'],['var(--color-text-warning)','Indisponível']].map(([c,l])=>(
                    <span key={l} style={{ fontSize:11,color:'var(--color-text-secondary)',display:'flex',alignItems:'center',gap:4 }}>
                      <span style={{ width:8,height:8,borderRadius:'50%',background:c,display:'inline-block' }}/>{l}
                    </span>
                  ))}
                </div>
              </>
            )}
            <div style={{ display:'flex',gap:8,marginTop:18 }}>
              <button className="btn" onClick={() => setStep(0)}>← Voltar</button>
              <button className="btn" style={{ flex:1, opacity:(!form.date||!form.time)?.5:1, fontWeight:500, background: form.date&&form.time ? 'var(--color-text-primary)':'var(--color-background-secondary)', color: form.date&&form.time ? 'var(--color-background-primary)':'var(--color-text-secondary)' }}
                onClick={() => form.date && form.time && setStep(2)}>Continuar →</button>
            </div>
          </div>
        )}

        {step===2 && (
          <div>
            <div style={{ padding:'12px 14px',background:'var(--color-background-secondary)',border:'0.5px solid var(--color-border-tertiary)',borderRadius:'var(--border-radius-md)',marginBottom:16,fontSize:13 }}>
              <div style={{ fontWeight:500 }}>{selService?.name}</div>
              <div style={{ color:'var(--color-text-secondary)',fontSize:12 }}>{formatDate(form.date)} às {form.time} · R$ {selService?.price}</div>
            </div>
            <label>Seu nome</label>
            <input value={form.name} onChange={e=>setField('name',e.target.value)} placeholder="Ex: João Silva" />
            <label>Seu WhatsApp</label>
            <input type="tel" value={form.phone} onChange={e=>setField('phone',e.target.value)} placeholder="(55) 99999-0000" />
            <label>Observação (opcional)</label>
            <textarea value={form.notes} onChange={e=>setField('notes',e.target.value)} placeholder="Preferência ou pedido especial..." style={{ minHeight:70 }} />
            <div style={{ marginTop:10,padding:'10px 12px',background:'var(--color-background-secondary)',borderRadius:'var(--border-radius-md)',fontSize:12,color:'var(--color-text-secondary)' }}>
              📱 Após confirmar, o WhatsApp abre com a mensagem de confirmação.
            </div>
            <div style={{ display:'flex',gap:8,marginTop:16 }}>
              <button className="btn" onClick={() => setStep(1)}>← Voltar</button>
              <button className="btn" style={{ flex:1,fontWeight:500, background: form.name&&form.phone ? 'var(--color-text-primary)':'var(--color-background-secondary)', color: form.name&&form.phone ? 'var(--color-background-primary)':'var(--color-text-secondary)', opacity:(!form.name||!form.phone)?.5:1 }}
                onClick={() => form.name && form.phone && confirm()}>Confirmar ✓</button>
            </div>
          </div>
        )}

        {step===3 && booked && (
          <div style={{ textAlign:'center',paddingTop:24 }}>
            <div style={{ fontSize:48,marginBottom:14 }}>✅</div>
            <div style={{ fontSize:22,fontWeight:500,marginBottom:6 }}>Agendamento confirmado!</div>
            <div style={{ fontSize:14,color:'var(--color-text-secondary)',marginBottom:20 }}>Até lá, {booked.name.split(' ')[0]}!</div>
            <div style={{ background:'var(--color-background-primary)',border:'0.5px solid var(--color-border-tertiary)',borderRadius:'var(--border-radius-lg)',padding:'14px 18px',textAlign:'left',marginBottom:18 }}>
              {[['Serviço',booked.service],['Data',formatDate(booked.date)],['Horário',booked.time],['Valor',`R$ ${booked.price}`],['Local',cfg.address]].map(([k,v])=>(
                <div key={k} style={{ display:'flex',justifyContent:'space-between',fontSize:13,padding:'5px 0',borderBottom:'0.5px solid var(--color-border-tertiary)' }}>
                  <span style={{ color:'var(--color-text-secondary)' }}>{k}</span><span style={{ fontWeight:500 }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:12,color:'var(--color-text-secondary)',marginBottom:10 }}>Adicionar ao calendário:</div>
              <div style={{ display:'flex',gap:8,justifyContent:'center',flexWrap:'wrap' }}>
                <button className="btn" style={{ fontSize:12 }} onClick={() => downloadICS(booked,cfg)}>🍎 Apple Calendar (iPhone)</button>
                <a className="btn" style={{ fontSize:12,textDecoration:'none' }} href={getGoogleCalendarLink(booked,cfg)} target="_blank" rel="noopener noreferrer">📅 Google Calendar</a>
              </div>
              <div style={{ fontSize:11,color:'var(--color-text-secondary)',marginTop:8,lineHeight:1.5 }}>
                iPhone: toque em "Apple Calendar" → o arquivo .ics abre e adiciona ao calendário nativo
              </div>
            </div>
            <button className="btn" style={{ fontSize:13 }} onClick={() => { setStep(0); setForm({serviceId:null,date:'',time:'',name:'',phone:'',notes:''}); setBooked(null) }}>
              Fazer outro agendamento
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

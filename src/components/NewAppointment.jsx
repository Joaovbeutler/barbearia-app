import React, { useState, useEffect } from 'react'
import { getServices, getServicesSync, getConfigSync, getVacationsSync, getAppointmentsSync, addAppointment, buildMessage, buildWhatsAppLink, formatDate, getAvailableSlots } from '../lib/store.js'

export default function NewAppointment({ onSave, toast }) {
  const cfg      = getConfigSync()
  const [services, setServices] = useState(() => getServicesSync())

  useEffect(() => { getServices().then(d => { if (Array.isArray(d) && d.length) setServices(d) }) }, [])

  const [form, setForm] = useState({ name:'', phone:'', serviceId: null, date:'', notes:'', sendWhats:true, sendReminder:true })
  const [selTime, setSelTime] = useState(null)
  const [slots,   setSlots]   = useState([])
  const [errors,  setErrors]  = useState({})

  useEffect(() => { if (services.length && !form.serviceId) setForm(f => ({ ...f, serviceId: services[0]?.id })) }, [services])

  const selService = services.find(s => s.id === Number(form.serviceId)) || services[0]
  const setField   = (k,v) => setForm(f => ({ ...f, [k]:v }))

  function handleDate(v) {
    setField('date', v); setSelTime(null)
    const appts    = getAppointmentsSync()
    const vacations = getVacationsSync()
    setSlots(v ? getAvailableSlots(v, cfg, appts, vacations) : [])
  }

  function validate() {
    const e = {}
    if (!form.name.trim()) e.name = 'Obrigatório'
    if (!form.phone.trim()) e.phone = 'Obrigatório'
    if (!form.date) e.date = 'Obrigatório'
    if (!selTime) e.time = 'Selecione um horário'
    return e
  }

  async function handleSubmit() {
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    const appt = await addAppointment({ date:form.date, time:selTime, name:form.name, phone:form.phone, service:selService.name, price:selService.price, notes:form.notes })
    if (form.sendWhats) {
      const msg = buildMessage(cfg.msgConfirm, { nome:form.name, barbearia:cfg.shopName, data:formatDate(form.date), hora:selTime, servico:selService.name })
      window.open(buildWhatsAppLink(form.phone, msg), '_blank')
    }
    toast('Agendamento confirmado! ✅')
    setForm({ name:'', phone:'', serviceId:services[0]?.id, date:'', notes:'', sendWhats:true, sendReminder:true })
    setSelTime(null); setSlots([]); setErrors({})
    onSave && onSave(appt)
  }

  const dayHours = form.date ? cfg.hours[new Date(form.date+'T12:00').getDay()] : null

  return (
    <div className="grid2">
      <div className="card">
        <div className="section-title">Dados do cliente</div>
        <label>Nome completo {errors.name && <span style={{ color:'var(--danger)', textTransform:'none', fontWeight:400 }}>— {errors.name}</span>}</label>
        <input value={form.name} onChange={e => setField('name', e.target.value)} placeholder="Ex: Carlos Silva" style={errors.name?{borderColor:'var(--danger)'}:{}} />
        <label>Telefone / WhatsApp {errors.phone && <span style={{ color:'var(--danger)', textTransform:'none', fontWeight:400 }}>— {errors.phone}</span>}</label>
        <input value={form.phone} onChange={e => setField('phone', e.target.value)} placeholder="(55) 99999-0000" type="tel" style={errors.phone?{borderColor:'var(--danger)'}:{}} />
        <label>Serviço</label>
        <select value={form.serviceId||''} onChange={e => setField('serviceId', e.target.value)}>
          {services.map(s => <option key={s.id} value={s.id}>{s.name} — R$ {s.price}</option>)}
        </select>
        {selService && (
          <div style={{ marginTop:8, padding:'8px 12px', background:'var(--surface2)', borderRadius:6, fontSize:12, color:'var(--text-muted)', display:'flex', gap:16 }}>
            <span>⏱ {selService.duration} min</span><span>💰 R$ {selService.price}</span>
          </div>
        )}
        <label>Observação (opcional)</label>
        <textarea value={form.notes} onChange={e => setField('notes', e.target.value)} placeholder="Ex: prefere tesoura, franja mais longa..." />
        <div className="sep" />
        <div className="section-title">Alertas automáticos</div>
        <div className="toggle-row">
          <div><div style={{ fontSize:13, fontWeight:500 }}>Enviar confirmação WhatsApp</div><div style={{ fontSize:11, color:'var(--text-muted)' }}>Abre WhatsApp com mensagem pronta</div></div>
          <div className={`toggle ${form.sendWhats?'on':''}`} onClick={() => setField('sendWhats', !form.sendWhats)} />
        </div>
        <div className="toggle-row">
          <div><div style={{ fontSize:13, fontWeight:500 }}>Lembrete automático</div><div style={{ fontSize:11, color:'var(--text-muted)' }}>Lembra cliente 24h e 1h antes</div></div>
          <div className={`toggle ${form.sendReminder?'on':''}`} onClick={() => setField('sendReminder', !form.sendReminder)} />
        </div>
      </div>

      <div className="card">
        <div className="section-title">Data e horário</div>
        <label>Data {errors.date && <span style={{ color:'var(--danger)', textTransform:'none', fontWeight:400 }}>— {errors.date}</span>}</label>
        <input type="date" value={form.date} onChange={e => handleDate(e.target.value)} min={new Date().toISOString().slice(0,10)} style={errors.date?{borderColor:'var(--danger)'}:{}} />
        {form.date && !dayHours && <div style={{ marginTop:10, padding:'10px 14px', background:'rgba(232,80,80,.08)', border:'1px solid rgba(232,80,80,.2)', borderRadius:6, fontSize:12, color:'var(--danger)' }}>Barbearia fechada neste dia.</div>}
        {slots.length === 0 && form.date && dayHours && <div style={{ marginTop:10, padding:'10px 14px', background:'rgba(232,168,56,.08)', border:'1px solid rgba(232,168,56,.2)', borderRadius:6, fontSize:12, color:'var(--warning)' }}>Nenhum horário disponível.</div>}
        {slots.length > 0 && (
          <>
            <label style={{ marginTop:14 }}>Horários disponíveis {errors.time && <span style={{ color:'var(--danger)', textTransform:'none', fontWeight:400 }}>— {errors.time}</span>}</label>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6 }}>
              {slots.map(s => (
                <div key={s.time} className={`slot ${s.booked?'booked':selTime===s.time?'selected':''}`} onClick={() => !s.booked && setSelTime(s.time)}>{s.time}</div>
              ))}
            </div>
          </>
        )}
        {selTime && (
          <div style={{ marginTop:14, padding:'12px 14px', background:'rgba(201,168,76,.08)', border:'1px solid var(--border)', borderRadius:8 }}>
            <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:2 }}>SELECIONADO</div>
            <div style={{ fontSize:16, fontWeight:500, color:'var(--gold)' }}>{formatDate(form.date)} às {selTime}</div>
            <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>{selService?.name} · R$ {selService?.price}</div>
          </div>
        )}
        <button className="btn btn-gold btn-full" style={{ marginTop:16 }} onClick={handleSubmit}>Confirmar agendamento</button>
        {form.sendWhats && <div style={{ marginTop:8, fontSize:11, color:'var(--text-muted)', textAlign:'center' }}>O WhatsApp será aberto automaticamente</div>}
      </div>
    </div>
  )
}

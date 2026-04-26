import React, { useState, useEffect } from 'react'
import { getConfig, getConfigSync, saveConfig, getServices, getServicesSync, saveServices, defaultConfig, defaultServices } from '../lib/store.js'
import ShareLink from './ShareLink.jsx'
import GcalConnect from './GcalConnect.jsx'

const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

export default function Settings({ toast }) {
  const [cfg,      setCfg]      = useState(() => ({ ...defaultConfig, ...getConfigSync() }))
  const [services, setServices] = useState(() => { const s = getServicesSync(); return Array.isArray(s) && s.length ? s : defaultServices })
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    Promise.all([getConfig(), getServices()]).then(([c, s]) => {
      if (c) setCfg({ ...defaultConfig, ...c })
      if (Array.isArray(s) && s.length) setServices(s)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  // Garante que cfg.hours sempre existe
  const safeCfg = { ...defaultConfig, ...cfg, hours: cfg.hours || defaultConfig.hours }

  function setCfgField(k, v) { setCfg(c => ({ ...defaultConfig, ...c, [k]: v })) }

  function toggleDay(dow) {
    const hours   = safeCfg.hours[dow]
    const updated = { ...safeCfg, hours: { ...safeCfg.hours, [dow]: hours ? null : { open:'08:00', close:'19:00' } } }
    setCfg(updated)
  }
  function setHour(dow, field, val) {
    const updated = { ...safeCfg, hours: { ...safeCfg.hours, [dow]: { ...safeCfg.hours[dow], [field]: val } } }
    setCfg(updated)
  }

  function addService() {
    setServices(s => [...s, { id: Date.now(), name: 'Novo serviço', price: 50, duration: 45 }])
  }
  function updateService(id, field, val) {
    setServices(s => s.map(sv => sv.id === id ? { ...sv, [field]: val } : sv))
  }
  function removeService(id) {
    setServices(s => s.filter(sv => sv.id !== id))
  }

  async function handleSave() {
    await saveConfig(safeCfg)
    await saveServices(services)
    toast('Configurações salvas!')
  }

  if (loading) return <div style={{ padding:40, textAlign:'center', color:'var(--text-muted)', fontSize:13 }}>Carregando configurações...</div>

  return (
    <div className="grid2">
      <div className="card">
        <div className="section-title">Dados da barbearia</div>
        <label>Nome da barbearia</label>
        <input value={safeCfg.shopName || ''} onChange={e => setCfgField('shopName', e.target.value)} />
        <label>Barbeiro responsável</label>
        <input value={safeCfg.barberName || ''} onChange={e => setCfgField('barberName', e.target.value)} />
        <label>Endereço</label>
        <input value={safeCfg.address || ''} onChange={e => setCfgField('address', e.target.value)} />
        <label>Telefone / WhatsApp</label>
        <input value={safeCfg.phone || ''} onChange={e => setCfgField('phone', e.target.value)} placeholder="(55) 99999-0000" />
        <label>Instagram</label>
        <input value={safeCfg.instagram || ''} onChange={e => setCfgField('instagram', e.target.value)} />
        <label>Máximo de agendamentos por dia</label>
        <input type="number" value={safeCfg.maxPerDay || 12} min={1} max={30}
          onChange={e => setCfgField('maxPerDay', Number(e.target.value))} />
        <label>Duração padrão do slot (minutos)</label>
        <select value={safeCfg.slotMinutes || 60} onChange={e => setCfgField('slotMinutes', Number(e.target.value))}>
          {[30, 45, 60, 90].map(m => <option key={m} value={m}>{m} min</option>)}
        </select>

        <div className="sep" />
        <div className="section-title">Horário de funcionamento</div>
        {DAY_NAMES.map((name, dow) => {
          const h = safeCfg.hours[dow]
          return (
            <div key={dow} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderBottom:'1px solid var(--border-subtle)' }}>
              <span style={{ minWidth:64, fontSize:13, color: h ? 'var(--text)' : 'var(--text-dim)' }}>{name}</span>
              {h ? (
                <>
                  <input type="time" value={h.open || '08:00'} onChange={e => setHour(dow, 'open', e.target.value)} style={{ width:90 }} />
                  <span style={{ fontSize:12, color:'var(--text-muted)' }}>às</span>
                  <input type="time" value={h.close || '19:00'} onChange={e => setHour(dow, 'close', e.target.value)} style={{ width:90 }} />
                </>
              ) : (
                <span style={{ fontSize:12, color:'var(--danger)', flex:1 }}>Fechado</span>
              )}
              <div className={`toggle ${h ? 'on' : ''}`} onClick={() => toggleDay(dow)} />
            </div>
          )
        })}
      </div>

      <div className="card">
        <div className="section-title">Serviços e preços</div>
        <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:10 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 70px 70px 32px', gap:6, fontSize:11, color:'var(--text-muted)', padding:'0 4px' }}>
            <span>Serviço</span><span>R$</span><span>Min.</span><span />
          </div>
          {services.map(s => (
            <div key={s.id} style={{ display:'grid', gridTemplateColumns:'1fr 70px 70px 32px', gap:6, alignItems:'center' }}>
              <input value={s.name} onChange={e => updateService(s.id, 'name', e.target.value)} />
              <input type="number" value={s.price} min={0} onChange={e => updateService(s.id, 'price', Number(e.target.value))} />
              <input type="number" value={s.duration} min={15} step={15} onChange={e => updateService(s.id, 'duration', Number(e.target.value))} />
              <button className="btn btn-danger btn-icon" onClick={() => removeService(s.id)} style={{ padding:7 }}>✕</button>
            </div>
          ))}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={addService}>+ Adicionar serviço</button>

        <div className="sep" />
        <div className="section-title">Link público de agendamento</div>
        <label>Slug da URL</label>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <span style={{ fontSize:12, color:'var(--text-muted)', flexShrink:0, whiteSpace:'nowrap' }}>/agendar/</span>
          <input value={safeCfg.publicSlug || ''} onChange={e => setCfgField('publicSlug', e.target.value.toLowerCase().replace(/\s+/g,'-').replace(/[^a-z0-9-]/g,''))} placeholder="bruno-cardoso" />
        </div>
        <div style={{ fontSize:11, color:'var(--text-dim)', marginTop:4, marginBottom:12 }}>Apenas letras minúsculas, números e hífens.</div>
        <ShareLink slug={safeCfg.publicSlug} onCopy={() => toast('Link copiado!')} />

        <div className="sep" />
        <div className="section-title">Google Calendar e iPhone</div>
        <GcalConnect toast={toast} />

        <div className="sep" />
        <div className="section-title">Exportar dados</div>
        <button className="btn btn-ghost" onClick={() => {
          const blob = new Blob([JSON.stringify({ config: safeCfg, services }, null, 2)], { type:'application/json' })
          const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'barberbook-backup.json'; a.click()
          toast('Backup exportado!')
        }}>⬇ Exportar backup</button>

        <button className="btn btn-gold btn-full" style={{ marginTop:16 }} onClick={handleSave}>
          Salvar todas as configurações
        </button>
      </div>
    </div>
  )
}

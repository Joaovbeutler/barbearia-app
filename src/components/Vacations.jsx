import React, { useState, useEffect } from 'react'
import { getVacations, addVacation, removeVacation, getConfig, getConfigSync, buildMessage, formatDate } from '../lib/store.js'

export default function Vacations({ toast }) {
  const [vacs, setVacs] = useState([])
  const [cfg,  setCfg]  = useState(() => getConfigSync())
  const [form, setForm] = useState({ type: 'Férias', start: '', end: '', message: '' })
  const [blockAppts,    setBlockAppts]    = useState(true)
  const [notifyClients, setNotifyClients] = useState(true)

  useEffect(() => {
    getVacations().then(d => setVacs(Array.isArray(d) ? d : []))
    getConfig().then(d => { if (d) setCfg(d) })
  }, [])

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }))

  function handleAdd() {
    if (!form.start || !form.end) { toast('Preencha as datas!'); return }
    if (form.start > form.end) { toast('Data inicial deve ser antes da final'); return }
    addVacation(form).then(updated => {
      setVacs(Array.isArray(updated) ? updated : [...vacs, form])
      setForm({ type: 'Férias', start: '', end: '', message: '' })
      toast('Período salvo! Clientes serão notificados.')
    })
  }

  function handleRemove(id) {
    removeVacation(id).then(updated => {
      setVacs(Array.isArray(updated) ? updated : vacs.filter(v => v.id !== id))
      toast('Período removido.')
    })
  }

  const previewMsg = buildMessage(cfg?.msgVacation || 'Olá! {barbearia} estará em {tipo} de {inicio} a {fim}. {mensagem}', {
    barbearia: cfg?.shopName || 'Barbearia',
    tipo:      form.type.toLowerCase(),
    inicio:    formatDate(form.start) || 'dd/mm',
    fim:       formatDate(form.end)   || 'dd/mm',
    mensagem:  form.message || 'Retornaremos em breve!',
  })

  return (
    <div className="grid2">
      <div className="card">
        <div className="section-title">Registrar período</div>
        <label>Tipo</label>
        <select value={form.type} onChange={e => setField('type', e.target.value)}>
          {['Férias', 'Folga', 'Feriado', 'Evento', 'Outro'].map(t => <option key={t}>{t}</option>)}
        </select>
        <label>Data de início</label>
        <input type="date" value={form.start} onChange={e => setField('start', e.target.value)} />
        <label>Data de término</label>
        <input type="date" value={form.end} onChange={e => setField('end', e.target.value)} />
        <label>Mensagem para clientes (opcional)</label>
        <textarea value={form.message} onChange={e => setField('message', e.target.value)}
          placeholder="Ex: Retorno no dia 01/05 com novidades! 🔥" />
        <div className="sep" />
        <div className="toggle-row">
          <div><div style={{ fontSize:13, fontWeight:500 }}>Bloquear agendamentos no período</div><div style={{ fontSize:11, color:'var(--text-muted)' }}>Clientes não conseguirão agendar nessas datas</div></div>
          <div className={`toggle ${blockAppts?'on':''}`} onClick={() => setBlockAppts(!blockAppts)} />
        </div>
        <div className="toggle-row">
          <div><div style={{ fontSize:13, fontWeight:500 }}>Notificar clientes com agendamento</div><div style={{ fontSize:11, color:'var(--text-muted)' }}>Avisa quem já tem horário marcado no período</div></div>
          <div className={`toggle ${notifyClients?'on':''}`} onClick={() => setNotifyClients(!notifyClients)} />
        </div>
        <button className="btn btn-gold btn-full" style={{ marginTop:16 }} onClick={handleAdd}>Salvar período</button>
        <div className="sep" />
        <div className="section-title">Prévia da mensagem</div>
        <div className="code-box">{previewMsg}</div>
      </div>

      <div className="card">
        <div className="section-title">Períodos cadastrados</div>
        {vacs.length === 0 ? (
          <div style={{ textAlign:'center', padding:'32px 0', color:'var(--text-dim)', fontSize:13 }}>Nenhum período cadastrado</div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {vacs.map(v => (
              <div key={v.id} className="vac-item">
                <span style={{ fontSize:22 }}>🌴</span>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:500, color:'var(--warning)' }}>{v.type}</div>
                  <div style={{ fontSize:12, color:'var(--text-muted)' }}>{formatDate(v.start)} – {formatDate(v.end)}</div>
                  {v.message && <div style={{ fontSize:11, color:'var(--text-dim)', marginTop:2 }}>{v.message}</div>}
                </div>
                <button className="btn btn-danger btn-sm" onClick={() => handleRemove(v.id)}>Remover</button>
              </div>
            ))}
          </div>
        )}
        <div className="sep" />
        <div style={{ padding:'14px', background:'rgba(232,168,56,.05)', border:'1px solid rgba(232,168,56,.2)', borderRadius:8 }}>
          <div style={{ fontSize:12, color:'var(--warning)', fontWeight:500, marginBottom:6 }}>Aviso na página de agendamento</div>
          <div style={{ fontSize:13, color:'var(--text)' }}>
            ⚠️ Atenção: {cfg?.barberName || 'O barbeiro'} estará em férias. Agende para datas disponíveis!
          </div>
        </div>
      </div>
    </div>
  )
}

import React, { useState } from 'react'
import { getConfig, saveConfig } from '../lib/store.js'

const ALERT_FIELDS = [
  { key: 'alertConfirm', label: 'Confirmação de agendamento', desc: 'Enviado imediatamente após agendar', msgKey: 'msgConfirm', vars: '{nome}, {barbearia}, {data}, {hora}, {servico}' },
  { key: 'alert24h', label: 'Lembrete 24h antes', desc: 'Enviado na véspera do horário', msgKey: 'msg24h', vars: '{nome}, {data}, {hora}' },
  { key: 'alert1h', label: 'Lembrete 1h antes', desc: 'Lembrete final próximo ao horário', msgKey: 'msg1h', vars: '{nome}, {hora}' },
  { key: 'alertCancel', label: 'Aviso de cancelamento', desc: 'Notifica o cliente se o horário for cancelado', msgKey: 'msgCancel', vars: '{nome}, {data}, {hora}' },
  { key: 'alertVacation', label: 'Aviso de férias/folga', desc: 'Avisa clientes afetados por férias', msgKey: 'msgVacation', vars: '{barbearia}, {tipo}, {inicio}, {fim}, {mensagem}' },
]

export default function Alerts({ toast }) {
  const [cfg, setCfg] = useState(() => getConfig())

  function toggle(key) {
    const updated = { ...cfg, [key]: !cfg[key] }
    setCfg(updated); saveConfig(updated)
  }
  function updateMsg(key, val) {
    const updated = { ...cfg, [key]: val }
    setCfg(updated)
  }
  function handleSave() {
    saveConfig(cfg)
    toast('Modelos salvos com sucesso!')
  }

  return (
    <div className="grid2">
      <div className="card">
        <div className="section-title">Alertas ativos</div>
        {ALERT_FIELDS.map(f => (
          <div key={f.key} className="toggle-row">
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500 }}>{f.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.desc}</div>
            </div>
            <div className={`toggle ${cfg[f.key] ? 'on' : ''}`} onClick={() => toggle(f.key)} />
          </div>
        ))}

        <div className="sep" />
        <div className="section-title">Canal de envio</div>
        <div style={{ padding: '12px 14px', background: 'var(--surface2)', borderRadius: 8, fontSize: 13 }}>
          <div style={{ marginBottom: 8, color: 'var(--text)' }}>
            📱 <strong>WhatsApp via link</strong> — ao agendar, abre o WhatsApp com mensagem pronta. <span style={{ color: 'var(--success)' }}>Gratuito.</span>
          </div>
          <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
            Para envio automático (sem precisar abrir o WhatsApp), integre com <strong>Z-API</strong> ou <strong>Evolution API</strong>. Custo aprox. R$ 50/mês.
          </div>
        </div>

        <div className="sep" />
        <div className="section-title">Variáveis disponíveis</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {['{nome}', '{barbearia}', '{data}', '{hora}', '{servico}', '{tipo}', '{inicio}', '{fim}', '{mensagem}'].map(v => (
            <code key={v} style={{ fontSize: 11, padding: '2px 7px', background: 'var(--black)', border: '1px solid var(--border)', borderRadius: 4, color: 'var(--gold-light)', fontFamily: 'monospace' }}>{v}</code>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="section-title">Modelos de mensagem</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: 480, overflowY: 'auto' }}>
          {ALERT_FIELDS.filter(f => cfg[f.key]).map(f => (
            <div key={f.msgKey}>
              <label>{f.label}</label>
              <div style={{ fontSize: 10, color: 'var(--text-dim)', marginBottom: 5 }}>Variáveis: {f.vars}</div>
              <textarea
                value={cfg[f.msgKey]}
                onChange={e => updateMsg(f.msgKey, e.target.value)}
                style={{ minHeight: 70, fontSize: 12, fontFamily: 'monospace' }}
              />
            </div>
          ))}
        </div>
        <button className="btn btn-gold btn-full" style={{ marginTop: 14 }} onClick={handleSave}>
          Salvar modelos
        </button>
      </div>
    </div>
  )
}

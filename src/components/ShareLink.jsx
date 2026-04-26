import React, { useState } from 'react'
import { getPublicLink } from '../lib/store.js'

export default function ShareLink({ slug, onCopy }) {
  const link = getPublicLink(slug)
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      onCopy && onCopy()
    })
  }

  const whatsMsg = encodeURIComponent(`Olá! Agende seu horário comigo pelo link abaixo 👇\n${link}`)

  return (
    <div style={{ padding: '18px', background: 'rgba(201,168,76,.06)', border: '1px solid var(--border)', borderRadius: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--gold)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
        🔗 Link público de agendamento
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
        Compartilhe este link com seus clientes para que eles agendem diretamente, sem precisar ligar.
      </div>

      {/* Link display */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        background: 'var(--black)', border: '1px solid var(--border-subtle)',
        borderRadius: 8, padding: '10px 12px', marginBottom: 12,
      }}>
        <span style={{ flex: 1, fontSize: 13, color: 'var(--gold-light)', fontFamily: 'monospace', wordBreak: 'break-all' }}>
          {link}
        </span>
        <button
          className="btn btn-gold btn-sm"
          style={{ flexShrink: 0 }}
          onClick={copy}
        >
          {copied ? '✓ Copiado!' : 'Copiar'}
        </button>
      </div>

      {/* Share options */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        <a
          href={`https://wa.me/?text=${whatsMsg}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn"
          style={{ fontSize: 12, textDecoration: 'none', justifyContent: 'center',
            background:'rgba(37,211,102,.1)', borderColor:'rgba(37,211,102,.3)', color:'#25D166' }}
        >
          📱 WhatsApp
        </a>
        <a
          href={`https://www.instagram.com/`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn"
          style={{ fontSize: 12, textDecoration: 'none', justifyContent: 'center',
            background:'rgba(225,48,108,.1)', borderColor:'rgba(225,48,108,.3)', color:'#E1306C' }}
        >
          📸 Instagram
        </a>
        <button
          className="btn"
          style={{ fontSize: 12 }}
          onClick={() => window.open(link, '_blank')}
        >
          👁 Visualizar
        </button>
      </div>

      {/* QR hint */}
      <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--surface2)', borderRadius: 7, fontSize: 12, color: 'var(--text-muted)' }}>
        💡 Dica: cole o link num gerador de QR Code (ex: qr.io) e imprima para deixar na barbearia!
      </div>
    </div>
  )
}

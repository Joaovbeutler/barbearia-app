import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Captura erros não tratados e mostra na tela em vez de tela preta
window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason)
})

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(err) { return { error: err } }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '40px 20px', fontFamily: 'monospace', color: '#E85050', background: '#0A0A0A', minHeight: '100vh' }}>
          <h2 style={{ color: '#C9A84C', marginBottom: 16 }}>✂ BarberBook — Erro ao iniciar</h2>
          <p style={{ marginBottom: 12, color: '#F0EBE0' }}>Reporte este erro para corrigir:</p>
          <pre style={{ background: '#1A1A1A', padding: 16, borderRadius: 8, overflow: 'auto', fontSize: 13, lineHeight: 1.6 }}>
            {this.state.error?.message}
            {'\n\n'}
            {this.state.error?.stack}
          </pre>
          <button onClick={() => window.location.reload()} style={{ marginTop: 20, padding: '10px 20px', background: '#C9A84C', color: '#000', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14 }}>
            Recarregar
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
)

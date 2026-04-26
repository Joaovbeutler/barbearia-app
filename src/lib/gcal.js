// ─── Integração Google Calendar ───────────────────────────────────────────────
// Usa OAuth 2.0 via Google Identity Services (login com Google)
// Docs: https://developers.google.com/identity/oauth2/web
//
// Setup (uma vez):
// 1. Acesse console.cloud.google.com → Novo projeto
// 2. APIs → Ativar "Google Calendar API"
// 3. Credenciais → Criar → OAuth 2.0 Client ID → Aplicativo Web
// 4. Adicionar origem autorizada: https://seu-app.vercel.app
// 5. Copiar o Client ID para VITE_GCAL_CLIENT_ID no .env.local

const CLIENT_ID  = import.meta.env.VITE_GCAL_CLIENT_ID || ''
const SCOPES     = 'https://www.googleapis.com/auth/calendar'
const CALENDAR_ID = 'primary'
const TZ         = 'America/Sao_Paulo'

// ─── Estado de autenticação ───────────────────────────────────────────────────
let _tokenClient = null
let _accessToken = null
let _tokenExpiry  = 0

export const gcalConfigured = !!CLIENT_ID

// ─── Carregar a biblioteca Google Identity Services ───────────────────────────
export function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts) { resolve(); return }
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.onload = resolve
    s.onerror = reject
    document.head.appendChild(s)
  })
}

// ─── Inicializar token client ─────────────────────────────────────────────────
export async function initGcal() {
  if (!gcalConfigured) return false
  await loadGoogleScript()
  return true
}

// ─── Login OAuth — abre popup do Google ──────────────────────────────────────
export function requestGcalAccess() {
  return new Promise((resolve, reject) => {
    if (!window.google?.accounts) { reject(new Error('Google SDK não carregado')); return }

    _tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error) { reject(new Error(resp.error)); return }
        _accessToken = resp.access_token
        _tokenExpiry  = Date.now() + (resp.expires_in - 60) * 1000
        localStorage.setItem('gcal_token', JSON.stringify({ token: _accessToken, expiry: _tokenExpiry }))
        resolve(_accessToken)
      },
    })
    _tokenClient.requestAccessToken({ prompt: 'consent' })
  })
}

// ─── Recuperar token salvo ────────────────────────────────────────────────────
export function restoreGcalToken() {
  try {
    const saved = JSON.parse(localStorage.getItem('gcal_token') || 'null')
    if (saved && saved.expiry > Date.now()) {
      _accessToken = saved.token
      _tokenExpiry  = saved.expiry
      return true
    }
  } catch {}
  return false
}

export function isGcalConnected() {
  return !!_accessToken && _tokenExpiry > Date.now()
}

export function disconnectGcal() {
  _accessToken = null
  _tokenExpiry  = 0
  localStorage.removeItem('gcal_token')
  if (window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(_accessToken, () => {})
  }
}

// ─── Requisição autenticada ───────────────────────────────────────────────────
async function gcalFetch(path, options = {}) {
  if (!_accessToken) throw new Error('Google Calendar não conectado')
  const res = await fetch(`https://www.googleapis.com/calendar/v3${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${_accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message || `Erro ${res.status}`)
  }
  return res.status === 204 ? null : res.json()
}

// ─── Buscar eventos pessoais em um dia (para bloquear slots) ─────────────────
export async function getPersonalEvents(dateStr, calendarIds = ['primary']) {
  const start = `${dateStr}T00:00:00`
  const end   = `${dateStr}T23:59:59`

  const allEvents = []
  await Promise.all(calendarIds.map(async (calId) => {
    try {
      const data = await gcalFetch(
        `/calendars/${encodeURIComponent(calId)}/events?` +
        `timeMin=${encodeURIComponent(start + '-03:00')}` +
        `&timeMax=${encodeURIComponent(end + '-03:00')}` +
        `&timeZone=${TZ}&singleEvents=true&orderBy=startTime`
      )
      if (data?.items) {
        data.items.forEach(ev => {
          // Pula eventos do BarberBook para não duplo-bloquear
          if (ev.description?.includes('BarberBook')) return
          // Pula eventos "transparentes" (marcados como Livre no Google Cal)
          if (ev.transparency === 'transparent') return

          const evStart = ev.start?.dateTime || ev.start?.date
          const evEnd   = ev.end?.dateTime   || ev.end?.date
          if (evStart && evEnd) {
            allEvents.push({
              id: ev.id,
              title: ev.summary || 'Compromisso pessoal',
              start: evStart,
              end: evEnd,
              calendar: calId,
              allDay: !!ev.start?.date,
            })
          }
        })
      }
    } catch (e) {
      console.warn(`Erro ao ler calendário ${calId}:`, e.message)
    }
  }))
  return allEvents
}

// ─── Calcular quais slots estão bloqueados por compromissos pessoais ──────────
export function getSlotsBlockedByGcal(allSlots, personalEvents, serviceDuration = 60) {
  return allSlots.map(slot => {
    if (slot.booked) return slot // já ocupado por cliente
    const [slotH, slotM] = slot.time.split(':').map(Number)
    const slotStart = slotH * 60 + slotM
    const slotEnd   = slotStart + serviceDuration

    const blockedBy = personalEvents.find(ev => {
      if (ev.allDay) return true // evento dia todo bloqueia tudo
      const evDate = ev.start.slice(0, 10)
      const evStartTime = ev.start.slice(11, 16)
      const evEndTime   = ev.end.slice(11, 16)
      const [eh, em] = evStartTime.split(':').map(Number)
      const [fh, fm] = evEndTime.split(':').map(Number)
      const evStartMin = eh * 60 + em
      const evEndMin   = fh * 60 + fm
      // Conflito se há sobreposição
      return slotStart < evEndMin && slotEnd > evStartMin
    })

    return blockedBy
      ? { ...slot, booked: true, blockedByGcal: true, gcalEvent: blockedBy.title }
      : slot
  })
}

// ─── Criar evento no Google Calendar ao agendar cliente ──────────────────────
export async function createBookingEvent(appt, config) {
  const [y, m, d] = appt.date.split('-')
  const [h, min]  = appt.time.split(':')
  const duration  = appt.duration || 60

  const startDT = `${appt.date}T${appt.time}:00`
  const endH    = Math.floor((parseInt(h) * 60 + parseInt(min) + duration) / 60)
  const endM    = (parseInt(min) + duration) % 60
  const endDT   = `${appt.date}T${String(endH).padStart(2,'0')}:${String(endM).padStart(2,'0')}:00`

  return gcalFetch(`/calendars/${CALENDAR_ID}/events`, {
    method: 'POST',
    body: JSON.stringify({
      summary: `✂️ ${appt.name} — ${appt.service}`,
      description: [
        `📱 ${appt.phone}`,
        `💇 ${appt.service}`,
        `💰 R$ ${appt.price}`,
        appt.notes ? `📝 ${appt.notes}` : '',
        '',
        `Agendado via BarberBook — ${config.shopName}`,
      ].filter(Boolean).join('\n'),
      location: config.address,
      start: { dateTime: startDT + '-03:00', timeZone: TZ },
      end:   { dateTime: endDT   + '-03:00', timeZone: TZ },
      colorId: '10', // verde "Basil"
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 30 },
          { method: 'popup', minutes: 10 },
        ],
      },
    }),
  })
}

// ─── Deletar evento do Google Calendar ao cancelar ────────────────────────────
export async function deleteBookingEvent(gcalEventId) {
  return gcalFetch(`/calendars/${CALENDAR_ID}/events/${gcalEventId}`, { method: 'DELETE' })
}

// ─── Gerar arquivo .ics para iPhone / Apple Calendar ─────────────────────────
export function generateICS(appt, config) {
  const [y, m, d]   = appt.date.split('-')
  const [h, min]    = appt.time.split(':')
  const services    = JSON.parse(localStorage.getItem('bb_services') || '[]')
  const service     = services.find(s => s.name === appt.service)
  const duration    = service?.duration || 60
  const endH        = Math.floor((parseInt(h) * 60 + parseInt(min) + duration) / 60)
  const endM        = (parseInt(min) + duration) % 60

  const pad = n => String(n).padStart(2, '0')
  const dtStart = `${y}${m}${d}T${pad(h)}${pad(min)}00`
  const dtEnd   = `${y}${m}${d}T${pad(endH)}${pad(endM)}00`
  const uid     = `barberbook-${appt.id}@${config.publicSlug || 'barbearia'}`
  const now     = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BarberBook//BR',
    'CALSCALE:GREGORIAN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART;TZID=America/Sao_Paulo:${dtStart}`,
    `DTEND;TZID=America/Sao_Paulo:${dtEnd}`,
    `SUMMARY:✂️ ${config.shopName}`,
    `DESCRIPTION:Serviço: ${appt.service}\\nValor: R$ ${appt.price}\\nEndereço: ${config.address}`,
    `LOCATION:${config.address}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Lembrete de horário na barbearia',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  return ics
}

// ─── Download direto do .ics (iPhone abre nativamente) ───────────────────────
export function downloadICS(appt, config) {
  const ics  = generateICS(appt, config)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = `agendamento-${appt.date}.ics`
  a.click()
  URL.revokeObjectURL(url)
}

// ─── Link para Google Calendar (alternativa sem arquivo) ─────────────────────
export function getGoogleCalendarLink(appt, config) {
  const services  = JSON.parse(localStorage.getItem('bb_services') || '[]')
  const service   = services.find(s => s.name === appt.service)
  const duration  = service?.duration || 60
  const [h, min]  = appt.time.split(':')
  const endH      = Math.floor((parseInt(h) * 60 + parseInt(min) + duration) / 60)
  const endM      = (parseInt(min) + duration) % 60
  const pad       = n => String(n).padStart(2, '0')

  const dtStart = `${appt.date.replace(/-/g,'')}T${pad(h)}${pad(min)}00`
  const dtEnd   = `${appt.date.replace(/-/g,'')}T${pad(endH)}${pad(endM)}00`

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text:   `✂️ ${config.shopName}`,
    dates:  `${dtStart}/${dtEnd}`,
    details: `Serviço: ${appt.service}\nValor: R$ ${appt.price}`,
    location: config.address,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

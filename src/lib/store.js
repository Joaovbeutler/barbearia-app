import { supabase, hasSupabase } from './supabase.js'

// ─── localStorage fallback ────────────────────────────────────────────────────
const KEYS = { appointments:'bb_appointments', vacations:'bb_vacations', config:'bb_config', services:'bb_services' }
function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback } catch { return fallback } }
function save(key, val) { localStorage.setItem(key, JSON.stringify(val)) }

// ─── Defaults ─────────────────────────────────────────────────────────────────
export const defaultConfig = {
  barberName:'Bruno Cardoso', shopName:'Barbearia Bruno Cardoso', address:'Santa Rosa, RS',
  instagram:'@bruno_cardosods', phone:'(55) 99999-0000', maxPerDay:12, slotMinutes:60,
  publicSlug:'bruno-cardoso',
  hours:{ 0:null, 1:{open:'08:00',close:'19:00'}, 2:{open:'08:00',close:'19:00'}, 3:{open:'08:00',close:'19:00'}, 4:{open:'08:00',close:'19:00'}, 5:{open:'08:00',close:'19:00'}, 6:{open:'08:00',close:'13:00'} },
  alertConfirm:true, alert24h:true, alert1h:true, alertCancel:true, alertVacation:true,
  msgConfirm:'Olá {nome}! Seu horário na {barbearia} está confirmado para {data} às {hora}. Serviço: {servico}. Te esperamos! ✂️',
  msg24h:'Oi {nome}! Lembrando que amanhã, {data} às {hora}, você tem horário com o Bruno. Até lá! ✂️',
  msg1h:'Oi {nome}! Seu horário em 1 hora às {hora}. Te espero! ✂️',
  msgCancel:'Olá {nome}, seu horário de {data} às {hora} foi cancelado. Entre em contato para reagendar.',
  msgVacation:'Olá! {barbearia} estará em {tipo} de {inicio} a {fim}. {mensagem}',
}
export const defaultServices = [
  {id:1,name:'Corte de cabelo',price:50,duration:45},
  {id:2,name:'Degradê',price:60,duration:60},
  {id:3,name:'Barba',price:40,duration:30},
  {id:4,name:'Corte + barba',price:80,duration:75},
  {id:5,name:'Corte infantil',price:40,duration:30},
  {id:6,name:'Pigmentação',price:120,duration:90},
]
const seedAppts = [
  {id:'a1',date:'2026-04-08',time:'08:00',name:'Carlos Menezes',phone:'(55)99111-0001',service:'Corte + barba',price:80,status:'confirmed'},
  {id:'a2',date:'2026-04-08',time:'09:00',name:'Rafael Souza',phone:'(55)99111-0002',service:'Corte de cabelo',price:50,status:'confirmed'},
  {id:'a3',date:'2026-04-08',time:'10:00',name:'Diegor Alves',phone:'(55)99111-0003',service:'Degradê',price:60,status:'pending'},
  {id:'a4',date:'2026-04-08',time:'14:00',name:'Thiago Costa',phone:'(55)99111-0004',service:'Corte + barba',price:80,status:'pending'},
]

// ─── Appointments ─────────────────────────────────────────────────────────────
export async function getAppointments() {
  if (hasSupabase) { const {data}=await supabase.from('appointments').select('*').order('date').order('time'); return data||[] }
  return load(KEYS.appointments, seedAppts)
}
export async function addAppointment(appt) {
  const n={...appt,id:'a'+Date.now(),status:'confirmed',created_at:new Date().toISOString()}
  if (hasSupabase) { const {data}=await supabase.from('appointments').insert(n).select().single(); return data }
  const list=load(KEYS.appointments,seedAppts); save(KEYS.appointments,[...list,n]); return n
}
export async function updateAppointmentStatus(id,status) {
  if (hasSupabase) { await supabase.from('appointments').update({status}).eq('id',id); return getAppointments() }
  const list=load(KEYS.appointments,seedAppts).map(a=>a.id===id?{...a,status}:a); save(KEYS.appointments,list); return list
}

// ─── Vacations ────────────────────────────────────────────────────────────────
export async function getVacations() {
  if (hasSupabase) { const {data}=await supabase.from('vacations').select('*').order('start'); return data||[] }
  return load(KEYS.vacations, [])
}
export async function addVacation(vac) {
  const n={...vac,id:'v'+Date.now()}
  if (hasSupabase) { await supabase.from('vacations').insert(n); return getVacations() }
  const list=[...load(KEYS.vacations,[]),n]; save(KEYS.vacations,list); return list
}
export async function removeVacation(id) {
  if (hasSupabase) { await supabase.from('vacations').delete().eq('id',id); return getVacations() }
  const list=load(KEYS.vacations,[]).filter(v=>v.id!==id); save(KEYS.vacations,list); return list
}

// ─── Config ───────────────────────────────────────────────────────────────────
export async function getConfig() {
  if (hasSupabase) { const {data}=await supabase.from('config').select('*').single(); return data?{...defaultConfig,...data.value}:defaultConfig }
  return load(KEYS.config, defaultConfig)
}
export async function saveConfig(cfg) {
  if (hasSupabase) { await supabase.from('config').upsert({id:1,value:cfg}); return }
  save(KEYS.config, cfg)
}

// ─── Services ─────────────────────────────────────────────────────────────────
export async function getServices() {
  if (hasSupabase) { const {data}=await supabase.from('services').select('*').order('id'); return data?.length?data:defaultServices }
  return load(KEYS.services, defaultServices)
}
export async function saveServices(list) {
  if (hasSupabase) { await supabase.from('services').delete().neq('id',0); await supabase.from('services').insert(list); return }
  save(KEYS.services, list)
}

// ─── Sync helpers ─────────────────────────────────────────────────────────────
export const getConfigSync   = ()=>load(KEYS.config, defaultConfig)
export const getServicesSync = ()=>load(KEYS.services, defaultServices)
export const getAppointmentsSync = ()=>load(KEYS.appointments, seedAppts)
export const getVacationsSync    = ()=>load(KEYS.vacations, [])

// ─── Slot availability ────────────────────────────────────────────────────────
export function getAvailableSlots(dateStr, cfg, appts, vacations) {
  const dow=new Date(dateStr+'T12:00').getDay()
  const dayHours=cfg.hours[dow]
  if (!dayHours) return []
  if ((vacations||[]).some(v=>dateStr>=v.start&&dateStr<=v.end)) return []
  const booked=new Set((appts||[]).filter(a=>a.date===dateStr&&a.status!=='canceled').map(a=>a.time))
  const slots=[]
  const [oh,om]=dayHours.open.split(':').map(Number)
  const [ch,cm]=dayHours.close.split(':').map(Number)
  let cur=oh*60+om; const end=ch*60+cm
  while(cur+cfg.slotMinutes<=end){
    const h=String(Math.floor(cur/60)).padStart(2,'0'), m=String(cur%60).padStart(2,'0')
    slots.push({time:`${h}:${m}`,booked:booked.has(`${h}:${m}`)})
    cur+=cfg.slotMinutes
  }
  return slots
}
export const isVacationDay=(dateStr,vacs)=>(vacs||[]).some(v=>dateStr>=v.start&&dateStr<=v.end)
export const formatDate=dateStr=>{ if(!dateStr)return''; const[y,m,d]=dateStr.split('-'); return`${d}/${m}/${y}` }
export const buildWhatsAppLink=(phone,msg)=>{ const c=phone.replace(/\D/g,''); const b=c.startsWith('55')?c:'55'+c; return`https://wa.me/${b}?text=${encodeURIComponent(msg)}` }
export const buildMessage=(tpl,vars)=>tpl.replace(/\{(\w+)\}/g,(_,k)=>vars[k]||`{${k}}`)
export const todayStr=()=>new Date().toISOString().slice(0,10)
export const getPublicLink=(slug)=>`${window.location.origin}/agendar/${slug||'barbearia'}`

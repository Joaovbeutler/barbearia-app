# BarberBook — Sistema de Agendamento

Sistema completo de agendamento para barbearias. Desenvolvido com React + Vite.

## Funcionalidades

- ✅ Painel do barbeiro (agenda, calendário, métricas)
- ✅ Página pública para o cliente agendar (passo a passo)
- ✅ Gestão de férias e folgas com bloqueio automático
- ✅ Alertas via WhatsApp (link direto, gratuito)
- ✅ Modelos de mensagem personalizáveis
- ✅ Configuração de horários por dia da semana
- ✅ Gestão de serviços e preços
- ✅ Dados persistidos no localStorage (prontos para Supabase)
- ✅ Exportar backup em JSON

---

## Como rodar localmente

```bash
npm install
npm run dev
```

Acesse: http://localhost:5173

---

## Como hospedar na Vercel (grátis)

1. Crie conta em vercel.com
2. Instale a CLI: `npm install -g vercel`
3. Na pasta do projeto: `vercel`
4. Siga os passos (aceite os padrões)
5. Pronto! Você terá uma URL pública

Ou: suba no GitHub e conecte o repositório na Vercel pelo dashboard.

---

## Integrar banco de dados (Supabase)

Para persistir dados entre dispositivos:

1. Crie conta em supabase.com
2. Crie um projeto
3. Execute o SQL abaixo no editor do Supabase:

```sql
create table appointments (
  id text primary key,
  date text, time text, name text, phone text,
  service text, price numeric, notes text,
  status text default 'confirmed',
  created_at timestamptz default now()
);

create table vacations (
  id text primary key,
  type text, start text, end text, message text
);
```

4. Copie a URL e a anon key do projeto
5. Cole no painel Configurações > Integração Supabase
6. Em `src/lib/store.js`, descomente as funções Supabase

---

## Integrar WhatsApp automático (Z-API)

Para envio automático sem abrir o WhatsApp:

1. Crie conta em z-api.io (~R$ 50/mês)
2. Conecte seu WhatsApp Business
3. Substitua a função `buildWhatsAppLink` por chamada à API:

```js
async function sendWhatsApp(phone, message) {
  await fetch('https://api.z-api.io/instances/SEU_INSTANCE/token/SEU_TOKEN/send-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, message })
  })
}
```

---

## Estrutura de arquivos

```
src/
  lib/store.js          # Dados + funções (troque por Supabase)
  hooks/useToast.js     # Notificações
  components/
    Dashboard.jsx       # Agenda e calendário
    NewAppointment.jsx  # Novo agendamento (barbeiro)
    Vacations.jsx       # Férias e folgas
    Alerts.jsx          # Mensagens automáticas
    Settings.jsx        # Configurações gerais
  pages/
    PublicBooking.jsx   # Página pública (cliente agenda)
  App.jsx               # Roteamento principal
  index.css             # Design system
```

---

## Licença

MIT — use livremente para seus clientes.

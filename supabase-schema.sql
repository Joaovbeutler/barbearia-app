-- BarberBook — Schema Supabase
-- Execute este SQL no editor SQL do seu projeto em supabase.com

-- 1. Agendamentos
create table if not exists appointments (
  id          text primary key,
  date        text not null,
  time        text not null,
  name        text not null,
  phone       text not null,
  service     text not null,
  price       numeric not null default 0,
  notes       text,
  status      text not null default 'confirmed',
  created_at  timestamptz default now()
);

-- 2. Férias / folgas
create table if not exists vacations (
  id       text primary key,
  type     text not null,
  start    text not null,
  "end"    text not null,
  message  text
);

-- 3. Configurações gerais
create table if not exists config (
  id     int primary key default 1,
  value  jsonb not null
);

-- 4. Serviços e preços
create table if not exists services (
  id       int primary key,
  name     text not null,
  price    numeric not null,
  duration int not null
);

-- ─── Row Level Security (RLS) ─────────────────────────────────────────────────
-- Habilita RLS em todas as tabelas
alter table appointments enable row level security;
alter table vacations    enable row level security;
alter table config       enable row level security;
alter table services     enable row level security;

-- Leitura pública (clientes podem ver horários disponíveis)
create policy "Leitura pública - appointments"
  on appointments for select using (true);

create policy "Leitura pública - vacations"
  on vacations for select using (true);

create policy "Leitura pública - config"
  on config for select using (true);

create policy "Leitura pública - services"
  on services for select using (true);

-- Clientes podem inserir agendamentos
create policy "Clientes podem agendar"
  on appointments for insert with check (true);

-- Somente usuário autenticado pode modificar/deletar
create policy "Admin pode modificar appointments"
  on appointments for update using (auth.role() = 'authenticated');

create policy "Admin pode deletar appointments"
  on appointments for delete using (auth.role() = 'authenticated');

create policy "Admin pode modificar vacations"
  on vacations for all using (auth.role() = 'authenticated');

create policy "Admin pode modificar config"
  on config for all using (auth.role() = 'authenticated');

create policy "Admin pode modificar services"
  on services for all using (auth.role() = 'authenticated');


-- ─── Criar usuário do barbeiro ────────────────────────────────────────────────
-- NÃO execute isso no SQL editor — faça pelo painel:
-- Supabase → Authentication → Users → Invite user
-- E-mail: bruno@barbearia.com
-- Senha: defina uma senha forte
--
-- Ou use a API de admin (somente server-side):
-- supabase.auth.admin.createUser({ email: 'bruno@barbearia.com', password: 'SenhaForte123!' })

-- Migration 0001: tabela de fichas vinculada ao usuário autenticado (Supabase Auth)
-- Cada usuário (auth.users) pode ter múltiplas fichas — útil para mestrar várias campanhas.

create table if not exists public.fichas (
  id uuid primary key default gen_random_uuid(),

  -- Usuário dono da ficha (ajustado por RLS via auth.uid())
  usuario_id uuid not null references auth.users(id) on delete cascade,

  nome text not null,
  classe text check (classe in ('bruxarias', 'ciganas')),

  -- Atributos e status armazenados como JSONB para evolução futura (perícias, inventário, etc.)
  atributos jsonb not null default '{"corpo": 0, "instinto": 0, "saber": 0, "vontade": 0}'::jsonb,
  status_atuais jsonb,

  criada_em timestamptz not null default now(),
  atualizada_em timestamptz not null default now()
);

-- Índice para listagem rápida por usuário
create index if not exists idx_fichas_usuario_id on public.fichas(usuario_id);
create index if not exists idx_fichas_atualizada_em on public.fichas(atualizada_em desc);

-- Habilita Row Level Security
alter table public.fichas enable row level security;

-- Política: usuário só enxerga as próprias fichas
create policy "usuários veem apenas suas próprias fichas"
  on public.fichas for select
  using (auth.uid() = usuario_id);

-- Política: usuário só insere fichas para si mesmo
create policy "usuários inserem apenas suas próprias fichas"
  on public.fichas for insert
  with check (auth.uid() = usuario_id);

-- Política: usuário só atualiza suas próprias fichas
create policy "usuários atualizam apenas suas próprias fichas"
  on public.fichas for update
  using (auth.uid() = usuario_id);

-- Política: usuário só deleta suas próprias fichas
create policy "usuários deletam apenas suas próprias fichas"
  on public.fichas for delete
  using (auth.uid() = usuario_id);

-- Atualiza atualizada_em automaticamente (trigger simples)
create or replace function public.set_atualizada_em()
returns trigger as $$
begin
  new.atualizada_em = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_fichas_atualizada_em
  before update on public.fichas
  for each row
  execute function public.set_atualizada_em();

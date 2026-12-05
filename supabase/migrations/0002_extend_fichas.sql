-- Migration 0002: estender tabela fichas com todos os campos da ficha completa
-- Adiciona: retrato, UM, pericias, equipamentos, sobrevivencia, condicoes, rituais

-- Novas colunas
alter table public.fichas
  add column if not exists retrato jsonb,
  add column if not exists um integer not null default 0,
  add column if not exists pericias jsonb not null default '[]'::jsonb,
  add column if not exists equipamentos jsonb not null default '[]'::jsonb,
  add column if not exists sobrevivencia jsonb not null default '[]'::jsonb,
  add column if not exists condicoes jsonb not null default '[]'::jsonb,
  add column if not exists rituais jsonb not null default '[]'::jsonb;

-- Garante que status_atuais tenha default
alter table public.fichas
  alter column status_atuais set default '{"vitalidade": 0, "seiva": 3, "sanidade": 0}'::jsonb;
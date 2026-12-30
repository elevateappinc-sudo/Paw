-- Moderacion de contenido generado por usuarios (Apple Guideline 1.2 / UGC).
-- Permite denunciar contenido ofensivo y bloquear usuarios abusivos.

-- ---------------------------------------------------------------------------
-- Denuncias de contenido
-- ---------------------------------------------------------------------------
create table if not exists public.content_reports (
  id            uuid primary key default gen_random_uuid(),
  reporter_id   uuid not null references auth.users(id) on delete cascade,
  content_type  text not null check (content_type in ('lost_pet_alert', 'lost_pet_sighting')),
  content_id    uuid not null,
  reason        text not null check (reason in ('spam', 'ofensivo', 'falso', 'inapropiado', 'otro')),
  details       text,
  status        text not null default 'pendiente' check (status in ('pendiente', 'revisado', 'retirado', 'descartado')),
  created_at    timestamptz not null default now(),
  reviewed_at   timestamptz,
  unique (reporter_id, content_type, content_id)
);

comment on table public.content_reports is
  'Denuncias de contenido generado por usuarios. Requisito de App Store (Guideline 1.2): revisar en 24h.';

create index if not exists content_reports_status_idx  on public.content_reports (status, created_at desc);
create index if not exists content_reports_content_idx on public.content_reports (content_type, content_id);

-- ---------------------------------------------------------------------------
-- Usuarios bloqueados
-- ---------------------------------------------------------------------------
create table if not exists public.user_blocks (
  id          uuid primary key default gen_random_uuid(),
  blocker_id  uuid not null references auth.users(id) on delete cascade,
  blocked_id  uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

comment on table public.user_blocks is
  'Usuarios bloqueados. Quien bloquea deja de ver el contenido del bloqueado.';

create index if not exists user_blocks_blocker_idx on public.user_blocks (blocker_id);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.content_reports enable row level security;
alter table public.user_blocks     enable row level security;

-- Denuncias: cada quien crea y ve solo las suyas.
drop policy if exists "content_reports_insert_own" on public.content_reports;
create policy "content_reports_insert_own" on public.content_reports
  for insert to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "content_reports_select_own" on public.content_reports;
create policy "content_reports_select_own" on public.content_reports
  for select to authenticated
  using (auth.uid() = reporter_id);

-- Bloqueos: cada quien gestiona los suyos.
drop policy if exists "user_blocks_insert_own" on public.user_blocks;
create policy "user_blocks_insert_own" on public.user_blocks
  for insert to authenticated
  with check (auth.uid() = blocker_id);

drop policy if exists "user_blocks_select_own" on public.user_blocks;
create policy "user_blocks_select_own" on public.user_blocks
  for select to authenticated
  using (auth.uid() = blocker_id);

drop policy if exists "user_blocks_delete_own" on public.user_blocks;
create policy "user_blocks_delete_own" on public.user_blocks
  for delete to authenticated
  using (auth.uid() = blocker_id);

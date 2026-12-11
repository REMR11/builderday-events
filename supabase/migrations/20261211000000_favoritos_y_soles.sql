-- Explorador de Marte — datos del visitante en Supabase (decisión D10).
-- Solo se guardan REFERENCIAS a NASA (IDs, sol, fecha, URL original). Nunca imágenes ni copias
-- de respuestas: la foto se vuelve a pedir a NASA cada vez que se muestra.

-- Favoritos de cada visitante (sesión anónima de Supabase Auth).
create table if not exists public.favorites (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  source    text not null check (source in ('raw-feed', 'image-library', 'epic')),
  nasa_id   text not null check (char_length(nasa_id) between 1 and 120),
  rover     text check (rover in ('perseverance', 'curiosity', 'opportunity', 'spirit')),
  sol       integer check (sol >= 0),
  image_url text not null check (image_url ~ '^https://[a-z0-9.-]*nasa\.gov/'),
  link      text check (link is null or link ~ '^https://[a-z0-9.-]*nasa\.gov/'),
  saved_at  timestamptz not null default now(),
  primary key (user_id, source, nasa_id)
);

alter table public.favorites enable row level security;

create policy "cada quien ve sus favoritos" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "cada quien agrega sus favoritos" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cada quien borra sus favoritos" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

-- "Comparte tu sol": un enlace corto que guarda la fecha y la zona horaria, nada más.
create table if not exists public.shared_sols (
  slug       text primary key check (slug ~ '^[a-z0-9]{8}$'),
  day        date not null check (day between '1976-07-20' and current_date + 1),
  tz_minutes integer not null default 0 check (tz_minutes between -840 and 840),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.shared_sols enable row level security;

-- Un enlace compartido es público por definición: cualquiera puede leerlo por su slug.
create policy "los enlaces compartidos son públicos" on public.shared_sols
  for select to anon, authenticated using (true);
create policy "visitantes con sesión crean enlaces" on public.shared_sols
  for insert to authenticated with check ((select auth.uid()) = created_by);

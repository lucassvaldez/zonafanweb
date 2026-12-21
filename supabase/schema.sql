-- =============================================================================
-- Zona Fan (@zona.fann) - Esquema Supabase (Database + RLS + Storage)
-- =============================================================================
-- Instrucciones:
-- 1. Creá tu proyecto en Supabase.
-- 2. Abrí SQL Editor -> New Query, pegá todo este archivo y ejecutalo.
-- 3. Creá tu usuario administrador en Authentication -> Users -> Add user.
-- 4. IMPORTANTE: En Authentication -> Providers / Sign In, deshabilitá
--    "Allow new users to sign up" para que solo vos (el admin) puedas acceder
--    al panel /admin y escribir en la base de datos o Storage.
-- =============================================================================

-- Extensión para gen_random_uuid() (habitualmente ya habilitada en Supabase)
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Función y trigger reutilizable para updated_at
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabla: public.stock_base
--    Stock booleano sobre la prenda lisa base del proveedor.
--    - remera y musculosa: talles S, M, L, XL, 2XL en negro y blanco
-- -----------------------------------------------------------------------------
create table if not exists public.stock_base (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('remera', 'musculosa')),
  color text not null check (color in ('negro', 'blanco', 'otro')),
  talle_real text not null,
  disponible boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint stock_base_unique_variant unique (tipo, color, talle_real),
  constraint stock_base_talle_valido check (
    talle_real in ('S', 'M', 'L', 'XL', '2XL')
  )
);

drop trigger if exists trg_stock_base_updated_at on public.stock_base;
create trigger trg_stock_base_updated_at
  before update on public.stock_base
  for each row
  execute function public.set_updated_at();

-- Seed inicial idempotente de las 30 combinaciones base
insert into public.stock_base (tipo, color, talle_real, disponible)
values
  -- Remeras oversize negras
  ('remera', 'negro', 'S', true),
  ('remera', 'negro', 'M', true),
  ('remera', 'negro', 'L', true),
  ('remera', 'negro', 'XL', true),
  ('remera', 'negro', '2XL', true),
  -- Remeras oversize blancas
  ('remera', 'blanco', 'S', true),
  ('remera', 'blanco', 'M', true),
  ('remera', 'blanco', 'L', true),
  ('remera', 'blanco', 'XL', true),
  ('remera', 'blanco', '2XL', true),
  -- Remeras / Camisetas otro color
  ('remera', 'otro', 'S', true),
  ('remera', 'otro', 'M', true),
  ('remera', 'otro', 'L', true),
  ('remera', 'otro', 'XL', true),
  ('remera', 'otro', '2XL', true),
  -- Musculosas negras
  ('musculosa', 'negro', 'S', true),
  ('musculosa', 'negro', 'M', true),
  ('musculosa', 'negro', 'L', true),
  ('musculosa', 'negro', 'XL', true),
  ('musculosa', 'negro', '2XL', true),
  -- Musculosas blancas
  ('musculosa', 'blanco', 'S', true),
  ('musculosa', 'blanco', 'M', true),
  ('musculosa', 'blanco', 'L', true),
  ('musculosa', 'blanco', 'XL', true),
  ('musculosa', 'blanco', '2XL', true),
  -- Musculosas otro color
  ('musculosa', 'otro', 'S', true),
  ('musculosa', 'otro', 'M', true),
  ('musculosa', 'otro', 'L', true),
  ('musculosa', 'otro', 'XL', true),
  ('musculosa', 'otro', '2XL', true)
on conflict (tipo, color, talle_real) do nothing;

-- -----------------------------------------------------------------------------
-- 3. Tabla: public.productos
--    Admite una o varias imágenes (ej. frente y espalda) en `imagenes_urls`.
--    `imagen_url` mantiene siempre la portada principal del modelo.
--    El campo `color` indica en qué colores se ofrece el diseño:
--    'negro', 'blanco' o 'ambos'.
-- -----------------------------------------------------------------------------
create table if not exists public.productos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(trim(nombre)) > 0),
  slug text not null unique check (char_length(trim(slug)) > 0),
  club text not null check (club in ('river', 'boca', 'argentina')),
  tipo text not null check (tipo in ('remera', 'musculosa')),
  color text not null default 'ambos' check (color in ('negro', 'blanco', 'ambos', 'otro')),
  color_personalizado text null,
  es_camiseta_jugador boolean not null default false,
  talles_personalizados jsonb not null default '[]'::jsonb,
  imagen_url text not null check (char_length(trim(imagen_url)) > 0),
  imagenes_urls text[] not null default '{}'::text[],
  imagenes_por_color jsonb not null default '{}'::jsonb,
  precio integer null check (precio is null or precio >= 0),
  precio_descuento integer null check (
    precio_descuento is null
    or (precio is not null and precio_descuento >= 0 and precio_descuento < precio)
  ),
  descripcion text null,
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_productos_activo_club_tipo
  on public.productos (activo, club, tipo);

drop trigger if exists trg_productos_updated_at on public.productos;
create trigger trg_productos_updated_at
  before update on public.productos
  for each row
  execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.stock_base enable row level security;
alter table public.productos enable row level security;

-- Permisos explícitos para Data API (combinados con RLS)
grant select on public.stock_base, public.productos to anon, authenticated;
grant insert, update, delete on public.stock_base, public.productos to authenticated;

-- NOTA DE SEGURIDAD (DEFENSA EN PROFUNDIDAD):
-- Estas políticas base permiten escribir a usuarios `authenticated`.
-- 1. DESACTIVÁ los registros públicos (signups) en Supabase Auth.
-- 2. En producción, reemplazá `using (true)` / `with check (true)` en las
--    políticas de escritura (y `productos_select_admin_todos`) por:
--    `(select auth.uid()) = '<TU_ADMIN_UID>'::uuid`
--    para que únicamente tu cuenta administradora pueda modificar tablas y Storage.

-- Políticas para public.stock_base
drop policy if exists "stock_base_select_public" on public.stock_base;
create policy "stock_base_select_public"
  on public.stock_base
  for select
  to anon, authenticated
  using (true);

drop policy if exists "stock_base_insert_admin" on public.stock_base;
create policy "stock_base_insert_admin"
  on public.stock_base
  for insert
  to authenticated
  with check (true);

drop policy if exists "stock_base_update_admin" on public.stock_base;
create policy "stock_base_update_admin"
  on public.stock_base
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "stock_base_delete_admin" on public.stock_base;
create policy "stock_base_delete_admin"
  on public.stock_base
  for delete
  to authenticated
  using (true);

-- Políticas para public.productos
drop policy if exists "productos_select_public_activos" on public.productos;
create policy "productos_select_public_activos"
  on public.productos
  for select
  to anon
  using (activo = true);

drop policy if exists "productos_select_admin_todos" on public.productos;
create policy "productos_select_admin_todos"
  on public.productos
  for select
  to authenticated
  using (true);

drop policy if exists "productos_insert_admin" on public.productos;
create policy "productos_insert_admin"
  on public.productos
  for insert
  to authenticated
  with check (true);

drop policy if exists "productos_update_admin" on public.productos;
create policy "productos_update_admin"
  on public.productos
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "productos_delete_admin" on public.productos;
create policy "productos_delete_admin"
  on public.productos
  for delete
  to authenticated
  using (true);

-- -----------------------------------------------------------------------------
-- 5. Storage Bucket público: `productos`
--    Lectura pública de imágenes; subida/edición/borrado solo admin autenticado.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'productos',
  'productos',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "storage_productos_select_public" on storage.objects;
create policy "storage_productos_select_public"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'productos');

drop policy if exists "storage_productos_insert_admin" on storage.objects;
create policy "storage_productos_insert_admin"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'productos');

drop policy if exists "storage_productos_update_admin" on storage.objects;
create policy "storage_productos_update_admin"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'productos')
  with check (bucket_id = 'productos');

drop policy if exists "storage_productos_delete_admin" on storage.objects;
create policy "storage_productos_delete_admin"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'productos');

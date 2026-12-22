-- =============================================================================
-- CampusStore — A6 relational schema (run once in the Supabase SQL Editor)
-- =============================================================================
-- One category has many products: products.category_id → category.id.
-- Re-runnable: IF NOT EXISTS prevents duplicate-creation errors.

-- ---------------------------------------------------------------------------
-- category
-- ---------------------------------------------------------------------------
create table if not exists public.category (
  id         bigint generated always as identity primary key,
  name       text        not null unique,
  image      text        not null check (image ~ '^https://'),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id           bigint generated always as identity primary key,
  name         text          not null,
  image        text          not null check (image ~ '^https://'),
  quantity     text          not null,                       -- pack size, e.g. '750 ml'
  price        numeric(10,2) not null check (price >= 0),    -- exact money, never negative
  -- ON DELETE RESTRICT: a category that still has products cannot be deleted.
  category_id  bigint        not null references public.category (id) on delete restrict,
  stock        integer       not null default 0 check (stock >= 0),  -- optional column
  is_available boolean       not null default true,                  -- optional column
  created_at   timestamptz   not null default now(),
  -- The same product name may exist in two categories, but not twice in one.
  constraint products_category_name_key unique (category_id, name)
);

-- Foreign keys are not indexed automatically in PostgreSQL; category screens
-- filter by category_id, so index it.
create index if not exists products_category_id_idx on public.products (category_id);

-- ---------------------------------------------------------------------------
-- Row Level Security: ON for both tables. With RLS on and no policies, the
-- Data API returns no rows to client roles. Read policies are added in A8
-- (database/permissions.sql). No write policies are ever created for clients.
-- ---------------------------------------------------------------------------
alter table public.category enable row level security;
alter table public.products enable row level security;

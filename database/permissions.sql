-- =============================================================================
-- CampusStore — A8 read-only Data API: grants + RLS policies
-- =============================================================================
-- Three separate layers decide what a client can do:
--   1. Exposure  — is the schema/table reachable through the Data API at all?
--   2. Grants    — which OPERATIONS a role may attempt (SELECT/INSERT/UPDATE/DELETE).
--   3. RLS       — which ROWS a permitted operation can see or touch.
-- The catalogue is public to read, but no client role may write to it.
-- Safe to re-run.

-- ---------------------------------------------------------------------------
-- 1 + 2. Schema usage and table grants
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- Supabase grants broad default privileges on new public tables. Remove them,
-- then grant back only what the catalogue needs: SELECT.
revoke all on table public.category, public.products from anon, authenticated;
grant select on table public.category, public.products to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Row Level Security: keep it ON, add SELECT-only policies.
--    Policies are created only if a policy with that name does not exist yet
--    (inspect first instead of adding duplicates).
-- ---------------------------------------------------------------------------
alter table public.category enable row level security;
alter table public.products enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'category' and policyname = 'Public can read categories'
  ) then
    create policy "Public can read categories"
      on public.category for select
      to anon, authenticated
      using (true);                       -- every category row is intentionally public
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'products' and policyname = 'Public can read available products'
  ) then
    create policy "Public can read available products"
      on public.products for select
      to anon, authenticated
      using (is_available = true);        -- hidden products never leave the database
  end if;
end $$;

-- No INSERT / UPDATE / DELETE policies exist for anon or authenticated, and
-- those roles have no write grants either: writes fail at the grant layer.

-- ---------------------------------------------------------------------------
-- Verification (read-only) — paste the results into your evidence
-- ---------------------------------------------------------------------------
-- a) Actual table privileges of the client roles (expect SELECT only)
select grantee, table_name, string_agg(privilege_type, ', ' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('category', 'products')
  and grantee in ('anon', 'authenticated')
group by grantee, table_name
order by table_name, grantee;

-- b) RLS switched on for both tables (expect true, true)
select relname as table_name, relrowsecurity as rls_enabled
from pg_class
where relnamespace = 'public'::regnamespace and relname in ('category', 'products')
order by relname;

-- c) Existing policies (expect exactly one SELECT policy per table)
select tablename, policyname, cmd, roles, qual
from pg_policies
where schemaname = 'public' and tablename in ('category', 'products')
order by tablename, policyname;

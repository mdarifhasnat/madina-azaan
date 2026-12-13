-- Madina Azaan push notifications. Separate table; does not touch Delivery Tracker tables.
create table if not exists public.azaan_push_subscriptions (
  endpoint text primary key,
  subscription jsonb not null,
  times jsonb not null,
  timezone text not null default 'Europe/Berlin',
  last_sent jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.azaan_push_subscriptions enable row level security;
-- No anon/auth policies: only the server-side service role may access this table.
create index if not exists azaan_push_enabled_idx on public.azaan_push_subscriptions (enabled);

-- Enable these extensions if they are not already enabled in Supabase Dashboard > Database > Extensions:
-- pg_cron, pg_net, supabase_vault

-- After adding Vault secrets named 'project_url' and 'cron_secret', schedule the sender:
-- select cron.schedule('madina-azaan-push-every-minute','* * * * *',$$
--   select net.http_post(
--     url := (select decrypted_secret from vault.decrypted_secrets where name='project_url') || '/api/azaan-send',
--     headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='cron_secret')),
--     body := '{}'::jsonb
--   );
-- $$);

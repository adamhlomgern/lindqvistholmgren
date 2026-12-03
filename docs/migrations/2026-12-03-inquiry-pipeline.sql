-- Säljflöde för förfrågningar (Admin → Förfrågningar): status, uppskattat
-- värde, påminnelse, ansvarig, anteckningar och koppling till kund.
-- Kör en gång i Supabase SQL-editorn. Säker att köra flera gånger.
-- Sajten fungerar innan den körts, men då går inget att spara i tavlan.

alter table projektforfragningar
  add column if not exists status text not null default 'ny',
  add column if not exists value integer,
  add column if not exists follow_up date,
  add column if not exists owner text,
  add column if not exists notes jsonb not null default '[]'::jsonb,
  add column if not exists lost_reason text,
  add column if not exists customer_id text,
  add column if not exists contacted_at timestamptz,
  add column if not exists status_changed_at timestamptz;

create index if not exists projektforfragningar_status_idx on projektforfragningar (status);

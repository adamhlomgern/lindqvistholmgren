-- Två nya, fristående tabeller. Rör inga befintliga tabeller.
-- Kör en gång i Supabase SQL-editorn. Säker att köra flera gånger.

-- Utskick (Admin → Utskick): företag vi kört Hemsidekollen på och vill
-- kontakta. Rapporten visas publikt på /rapport/[token].
create table if not exists prospects (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  url text not null,
  host text not null,
  company text,
  email text,
  score integer,
  platform text,
  result jsonb not null,
  status text not null default 'ny',
  notes text,
  contacted_at timestamptz,
  viewed_at timestamptz,
  view_count integer not null default 0,
  inquiry_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists prospects_status_idx on prospects (status);

-- Offerter (Admin → Offerter): byggs fritt av block (sections, jsonb). Kunden
-- ser, laddar ner som PDF och godkänner på /offert/[token].
create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  number text not null,
  title text not null,
  customer_name text not null default '',
  customer_company text,
  customer_email text,
  customer_id text,
  inquiry_id text,
  contact_person text,
  intro text,
  valid_until date,
  prices_ex_vat boolean not null default true,
  sections jsonb not null default '[]'::jsonb,
  cover_image text,
  status text not null default 'utkast',
  sent_at timestamptz,
  viewed_at timestamptz,
  accepted_at timestamptz,
  accepted_by text,
  accepted_options jsonb,
  declined_at timestamptz,
  decline_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists offers_status_idx on offers (status);
-- Om tabellen skapades med en tidigare version av den här filen.
alter table offers add column if not exists cover_image text;

-- Egna sparade block att återanvända i nya offerter (villkor, processtext …).
create table if not exists offer_blocks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  section jsonb not null,
  created_at timestamptz not null default now()
);

-- Bara servern (service role) läser och skriver. Ingen publik åtkomst via
-- Supabase-klienten; de publika sidorna går via vår server och token.
alter table prospects enable row level security;
alter table offers enable row level security;
alter table offer_blocks enable row level security;

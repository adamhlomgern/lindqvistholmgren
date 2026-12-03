-- Läst-markering för kundchatten i admin: när någon av oss senast öppnade
-- kundens chatt. Notispricken i Inkorg visas bara om kunden skrivit något
-- efter det (inte bara för att kunden skrev det senaste meddelandet).
-- Kör en gång i Supabase SQL-editorn. Säker att köra flera gånger.

alter table customers
  add column if not exists admin_read_at timestamptz;

-- Allt som redan finns räknas som läst, så att inga gamla trådar tänds.
update customers set admin_read_at = now() where admin_read_at is null;

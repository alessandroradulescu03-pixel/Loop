-- =========================================================
-- Centro Sportivo di Covo — schema Supabase prenotazioni
-- Da eseguire in: Supabase > SQL Editor > New query > Run
-- =========================================================

create table if not exists public.bookings (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  sport          text not null check (sport in ('calcio', 'tennis')),
  court          text not null,
  booking_date   date not null,
  start_time     time not null,
  end_time       time not null,
  price          numeric(7,2) not null check (price >= 0),
  players        smallint not null check (players between 1 and 30),
  customer_name  text not null check (char_length(customer_name) between 3 and 80),
  customer_email text not null check (customer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  customer_phone text not null check (char_length(customer_phone) between 6 and 25),
  status         text not null default 'in_attesa' check (status in ('in_attesa', 'confermata', 'annullata')),
  notes          text,
  created_at     timestamptz not null default now()
);

-- Niente doppie prenotazioni: stesso campo + giorno + ora (esclusi annullati).
-- Vale tra sport diversi: se calcio e tennis usano lo stesso campo coperto, non si sovrappongono.
-- Se due persone prenotano insieme, la seconda riceve errore 409 → il sito chiede un altro orario.
create unique index if not exists bookings_no_doppie
  on public.bookings (court, booking_date, start_time)
  where status <> 'annullata';

alter table public.bookings enable row level security;

-- Il pubblico (chiave anon) può SOLO inserire richieste nuove, nel futuro e entro 60 giorni.
drop policy if exists "pubblico inserisce" on public.bookings;
create policy "pubblico inserisce" on public.bookings
  for insert to anon
  with check (
    status = 'in_attesa'
    and booking_date >= current_date
    and booking_date <= current_date + 60
    and end_time > start_time
  );

-- Il pubblico NON può leggere la tabella (contiene nomi, email, telefoni).
-- Gli orari occupati si leggono solo tramite questa funzione, che non espone dati personali.
create or replace function public.get_booked_slots(p_from date, p_to date)
returns table (court text, booking_date date, start_time time)
language sql
stable
security definer
set search_path = public
as $$
  select b.court, b.booking_date, b.start_time
  from public.bookings b
  where b.booking_date between p_from and p_to
    and b.status <> 'annullata';
$$;

revoke all on function public.get_booked_slots(date, date) from public;
grant execute on function public.get_booked_slots(date, date) to anon, authenticated;

-- Gestori (utenti loggati in Supabase Auth) → per il futuro pannello /admin.
-- Creare gli utenti gestori da Authentication > Users.
drop policy if exists "gestori leggono" on public.bookings;
create policy "gestori leggono" on public.bookings
  for select to authenticated using (true);

drop policy if exists "gestori modificano" on public.bookings;
create policy "gestori modificano" on public.bookings
  for update to authenticated using (true) with check (true);

-- =========================================================
-- Pannello admin (admin.html) — aggiunto il 01/12/2026
-- Si può rieseguire anche se la parte sopra è già stata lanciata.
-- =========================================================

-- Le prenotazioni prese al telefono possono non avere l'email
alter table public.bookings alter column customer_email drop not null;

-- I gestori possono inserire prenotazioni (telefono, al banco) già confermate
drop policy if exists "gestori inseriscono" on public.bookings;
create policy "gestori inseriscono" on public.bookings
  for insert to authenticated
  with check (end_time > start_time);

-- Indice per caricare velocemente agenda ed elenco per data
create index if not exists bookings_data on public.bookings (booking_date, start_time);

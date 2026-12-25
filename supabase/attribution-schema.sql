-- GoLa: where counted visits, WhatsApp taps and sent inquiries came from. Paste into the Supabase SQL Editor
-- (safe to re-run). Aggregate daily counts only: no identifier, no IP, no link to any inquiry or person.
-- Written only for visitors who accepted the counter (consent "all").

create table if not exists public.site_arrival_daily (
  arrival_date date not null,
  event text not null check (event in ('visit', 'whatsapp', 'inquiry')),
  arrival text not null check (arrival in ('search', 'ai', 'social', 'other-site', 'direct', 'internal')),
  arrival_count integer not null default 0,
  primary key (arrival_date, event, arrival)
);

create or replace function public.increment_site_arrival(p_event text, p_arrival text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.site_arrival_daily (arrival_date, event, arrival, arrival_count)
  values ((timezone('utc', now()))::date, p_event, p_arrival, 1)
  on conflict (arrival_date, event, arrival) do update
    set arrival_count = public.site_arrival_daily.arrival_count + 1;
end;
$$;

-- Only the server (service role) reads or writes it; the public keys get nothing.
alter table public.site_arrival_daily enable row level security;
revoke all on table public.site_arrival_daily from anon, authenticated;
revoke all on function public.increment_site_arrival(text, text) from public, anon, authenticated;
grant select, insert, update on table public.site_arrival_daily to service_role;
grant execute on function public.increment_site_arrival(text, text) to service_role;

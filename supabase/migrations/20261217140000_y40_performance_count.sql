-- Only the number of accepted Performance registrations is kept here.
-- Seed the singleton with the verified total at cutover. Until then, fail closed.
create table public.y40_performance_2027_count (
  singleton boolean primary key default true check (singleton),
  received integer not null check (received >= 0)
);
alter table public.y40_performance_2027_count enable row level security;
revoke all on public.y40_performance_2027_count from public, anon, authenticated, service_role;
grant select, update(received) on public.y40_performance_2027_count to service_role;

create function public.y40_performance_2027_next()
returns integer
language plpgsql volatile security invoker
set search_path = ''
as $$
declare
  position_number integer;
begin
  update public.y40_performance_2027_count
     set received = received + 1
   where singleton
   returning received into strict position_number;
  return position_number;
end;
$$;
revoke all on function public.y40_performance_2027_next() from public, anon, authenticated;
grant execute on function public.y40_performance_2027_next() to service_role;

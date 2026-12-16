-- Only the website server can reserve a seat. No form fields or mail bodies here.
create schema y40_private;
revoke all on schema y40_private from public, anon, authenticated;
create table y40_private.bookings (
  fingerprint text primary key,
  program text not null check (program in ('performance','izlet')),
  booking_id uuid not null unique default gen_random_uuid(),
  claimed_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table y40_private.bookings enable row level security;
revoke all on y40_private.bookings from public, anon, authenticated;
-- One existing Google Forms reservation, confirmed at cutover.
insert into y40_private.bookings(fingerprint,program,sent_at)
values ('legacy-1','performance',now());

create function public.y40_2027_mail(
  operation text, identity_hash text default null,
  chosen text default null, ticket uuid default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  b y40_private.bookings;
  is_full boolean;
begin
  -- Serialise only the short local decision, never the email request.
  perform pg_advisory_xact_lock(402027, 1);
  select count(*) >= 12 into is_full from y40_private.bookings where program='performance';
  if operation='availability' then
    return jsonb_build_object('status',case when is_full then 'full' else 'open' end);
  end if;
  if identity_hash is null or identity_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid Y40 identity';
  end if;
  select * into b from y40_private.bookings where fingerprint=identity_hash;
  if operation='reserve' then
    if b.sent_at is not null then return '{"status":"saved"}'; end if;
    if b.booking_id is not null then
      if b.claimed_at > now() - interval '1 minute' then return '{"status":"busy"}'; end if;
      -- Reuse the same provider idempotency key after an uncertain timeout.
      update y40_private.bookings set claimed_at=now() where fingerprint=identity_hash;
    else
      if chosen='performance' and is_full then return '{"status":"full"}'; end if;
      insert into y40_private.bookings(fingerprint,program) values(identity_hash,chosen) returning * into b;
    end if;
    return jsonb_build_object('status','send','ticket',b.booking_id);
  elsif b.booking_id=ticket and operation='sent' then
    update y40_private.bookings set sent_at=coalesce(sent_at,now()) where fingerprint=identity_hash;
    return '{"status":"saved"}';
  elsif b.booking_id=ticket and operation='rejected' and b.sent_at is null then
    delete from y40_private.bookings where fingerprint=identity_hash;
    return '{"status":"released"}';
  end if;
  raise exception 'Invalid Y40 operation';
end $$;
revoke all on function public.y40_2027_mail(text,text,text,uuid) from public, anon, authenticated;
grant execute on function public.y40_2027_mail(text,text,text,uuid) to service_role;

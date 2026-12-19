begin;

alter table public.store_prime_accounts
  drop constraint if exists store_prime_accounts_reported_daily_limit_check;
alter table public.store_prime_accounts
  add constraint store_prime_accounts_reported_daily_limit_check
  check (reported_daily_limit >= 5000);

create or replace function public.submit_store_prime(reported_limit integer)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  username text := public.store_prime_username();
begin
  if auth.uid() is null or username is null or username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'Add a Roblox username to your profile first' using errcode = '42501';
  end if;
  if reported_limit is null or reported_limit < 5000 then
    return false;
  end if;
  insert into public.store_prime_accounts (user_id, roblox_username, reported_daily_limit)
  values (auth.uid(), username, reported_limit)
  on conflict (user_id) do update set roblox_username = excluded.roblox_username,
    reported_daily_limit = excluded.reported_daily_limit;
  return true;
end;
$$;

revoke all on function public.submit_store_prime(integer) from public, anon, authenticated;
grant execute on function public.submit_store_prime(integer) to authenticated;
commit;

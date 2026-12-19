begin;

create table if not exists public.store_prime_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  roblox_username text not null,
  reported_daily_limit integer not null check (reported_daily_limit > 5000)
);
alter table public.store_prime_accounts enable row level security;
revoke all on public.store_prime_accounts from public, anon, authenticated;

create or replace function public.store_prime_username()
returns text language sql stable security definer set search_path = ''
as $$
  select lower(raw_user_meta_data ->> 'roblox_username')
  from auth.users where id = (select auth.uid());
$$;

create or replace function public.has_store_prime()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.store_prime_accounts
    where user_id = (select auth.uid())
      and roblox_username = public.store_prime_username()
  );
$$;

create or replace function public.submit_store_prime(reported_limit integer)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare
  username text := public.store_prime_username();
begin
  if auth.uid() is null or username is null or username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'Sign in with a Roblox username first' using errcode = '42501';
  end if;
  if reported_limit is null or reported_limit <= 5000 then
    return false;
  end if;
  insert into public.store_prime_accounts (user_id, roblox_username, reported_daily_limit)
  values (auth.uid(), username, reported_limit)
  on conflict (user_id) do update set roblox_username = excluded.roblox_username,
    reported_daily_limit = excluded.reported_daily_limit;
  return true;
end;
$$;

-- Validate the total server-side, including multiple Robux lines.
create or replace function public.store_order_within_robux_limit(order_items jsonb, recipient text)
returns boolean language plpgsql stable security invoker set search_path = ''
as $$
declare
  item jsonb;
  amount text;
  quantity text;
  robux_total numeric := 0;
begin
  if order_items is null or jsonb_typeof(order_items) <> 'array' then return false; end if;
  if jsonb_array_length(order_items) = 0 then return false; end if;
  for item in select value from jsonb_array_elements(order_items)
  loop
    if jsonb_typeof(item) <> 'object' then return false; end if;
    if upper(btrim(coalesce(item ->> 'category', ''))) = 'ROBUX'
      or coalesce(item ->> 'id', '') ~* '^robux-'
      or coalesce(item ->> 'name', '') ~* '^[[:space:]]*[0-9,]+[[:space:]]*robux([[:space:]]|$)' then
      amount := substring(replace(btrim(item ->> 'name'), ',', '') from '^([0-9]{1,9})[[:space:]]+[Rr][Oo][Bb][Uu][Xx]$');
      quantity := item ->> 'quantity';
      if amount is null or amount::numeric < 1 or quantity is null or quantity !~ '^[1-9][0-9]{0,8}$' then return false; end if;
      robux_total := robux_total + amount::numeric * quantity::numeric;
    end if;
  end loop;
  return robux_total <= 500 or (
    robux_total <= 5000 and public.has_store_prime()
    and lower(btrim(coalesce(recipient, ''))) = public.store_prime_username()
  );
end;
$$;

revoke all on function public.store_prime_username(), public.has_store_prime(),
  public.submit_store_prime(integer), public.store_order_within_robux_limit(jsonb, text) from public, anon, authenticated;
grant execute on function public.store_prime_username(), public.has_store_prime(),
  public.submit_store_prime(integer) to authenticated;
grant execute on function public.store_order_within_robux_limit(jsonb, text) to anon, authenticated;

alter table public.orders enable row level security;
drop policy if exists "store_orders_prime_robux_cap" on public.orders;
create policy "store_orders_prime_robux_cap" on public.orders
  as restrictive for insert to anon, authenticated
  with check (user_id::text = (select auth.uid())::text and status = 'pending'
    and public.store_order_within_robux_limit(items::jsonb, roblox_user));

commit;

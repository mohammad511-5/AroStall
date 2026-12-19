begin;

alter table public.orders add column if not exists robux_delivery text not null default 'self'
  check (robux_delivery in ('self', 'gift-limited', 'gift-eligible'));

-- Prime unlocks self-orders only. Gift eligibility is a buyer confirmation,
-- not a lookup or verification against the recipient's Roblox account.
create or replace function public.store_order_within_robux_limit(order_items jsonb, recipient text, delivery text)
returns boolean language plpgsql stable security invoker set search_path = ''
as $$
declare
  item jsonb;
  amount text;
  quantity text;
  robux_total numeric := 0;
  username text := btrim(coalesce(recipient, ''));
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
  if robux_total = 0 then return delivery = 'self'; end if;
  if username !~* '^[a-z0-9_]{3,20}$' or robux_total > 5000 then return false; end if;
  return case delivery
    when 'self' then lower(username) = public.store_prime_username()
      and (robux_total <= 500 or public.has_store_prime())
    when 'gift-limited' then robux_total <= 500 and lower(username) is distinct from public.store_prime_username()
    when 'gift-eligible' then lower(username) is distinct from public.store_prime_username()
    else false
  end;
end;
$$;

revoke all on function public.store_order_within_robux_limit(jsonb, text, text) from public, anon, authenticated;
grant execute on function public.store_order_within_robux_limit(jsonb, text, text) to authenticated;
drop policy if exists "store_orders_prime_robux_cap" on public.orders;
create policy "store_orders_prime_robux_cap" on public.orders
  as restrictive for insert to anon, authenticated
  with check (case when (select auth.uid()) is null then false else
    user_id::text = (select auth.uid())::text and status = 'pending'
    and public.store_order_within_robux_limit(items::jsonb, roblox_user, robux_delivery)
  end);

notify pgrst, 'reload schema';
commit;

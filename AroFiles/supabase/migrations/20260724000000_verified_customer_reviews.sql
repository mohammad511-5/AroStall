begin;

create table if not exists public.reviews (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  rating integer not null,
  content text not null,
  created_at timestamptz default now()
);

alter table public.reviews enable row level security;
drop policy if exists "public_read" on public.reviews;
create policy "public_read" on public.reviews
  for select to anon, authenticated using (true);
drop policy if exists "public_insert" on public.reviews;
grant select on public.reviews to anon, authenticated;
revoke insert, update on public.reviews from public, anon, authenticated;
drop policy if exists "store_reviews_no_direct_insert" on public.reviews;
create policy "store_reviews_no_direct_insert" on public.reviews
  as restrictive for insert to anon, authenticated with check (false);
drop policy if exists "store_reviews_no_direct_update" on public.reviews;
create policy "store_reviews_no_direct_update" on public.reviews
  as restrictive for update to anon, authenticated using (false) with check (false);

-- Review eligibility relies on order delivery being staff-controlled, even
-- when a legacy permissive order policy is still installed.
alter table public.orders enable row level security;
drop policy if exists "store_orders_customer_place" on public.orders;
create policy "store_orders_customer_place" on public.orders
  for insert to authenticated
  with check (user_id::text = (select auth.uid())::text and status = 'pending' and delivered_at is null);
drop policy if exists "store_orders_pending_self_only" on public.orders;
create policy "store_orders_pending_self_only" on public.orders
  as restrictive for insert to anon, authenticated
  with check (user_id::text = (select auth.uid())::text and status = 'pending' and delivered_at is null);

drop policy if exists "store_orders_staff_read" on public.orders;
create policy "store_orders_staff_read" on public.orders
  for select to authenticated
  using (lower((select auth.jwt()) ->> 'email') in ('huzip2@gmail.com', 'ritoshi887@gmail.com'));
drop policy if exists "store_orders_customer_read" on public.orders;
create policy "store_orders_customer_read" on public.orders
  for select to authenticated using (user_id::text = (select auth.uid())::text);
drop policy if exists "store_orders_staff_update" on public.orders;
create policy "store_orders_staff_update" on public.orders
  for update to authenticated
  using (lower((select auth.jwt()) ->> 'email') in ('huzip2@gmail.com', 'ritoshi887@gmail.com'));
drop policy if exists "store_orders_staff_update_only" on public.orders;
create policy "store_orders_staff_update_only" on public.orders
  as restrictive for update to anon, authenticated
  using ((select auth.uid()) is not null
    and lower((select auth.jwt()) ->> 'email') in ('huzip2@gmail.com', 'ritoshi887@gmail.com'));

create or replace function public.can_post_store_review()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.orders
    where user_id::text = (select auth.uid())::text and status = 'delivered'
  );
$$;

create or replace function public.post_store_review(review_name text, review_rating integer, review_content text)
returns setof public.reviews
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null or not public.can_post_store_review() then
    raise exception 'A delivered purchase is required to post a review' using errcode = '42501';
  end if;

  if review_name is null or char_length(btrim(review_name)) not between 1 and 64
      or review_rating is null or review_rating not between 1 and 5
      or review_content is null or char_length(btrim(review_content)) not between 1 and 1500 then
    raise exception 'Invalid review details' using errcode = '22023';
  end if;

  return query
    insert into public.reviews (name, rating, content)
    values (btrim(review_name), review_rating, btrim(review_content))
    returning *;
end;
$$;

revoke all on function public.can_post_store_review() from public, anon, authenticated;
revoke all on function public.post_store_review(text, integer, text) from public, anon, authenticated;
grant execute on function public.can_post_store_review() to authenticated;
grant execute on function public.post_store_review(text, integer, text) to authenticated;

commit;

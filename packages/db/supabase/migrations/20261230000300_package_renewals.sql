-- One row per finished package: what the platform did about its renewal (docs/30 §6).
-- subscription_id is the FINISHED package, so a family gets it once per package whatever is renewed
-- later. Service role only. Expand-only: the previous API never reads it.
-- Rollback (after the code): drop function public.note_finished_packages(boolean);
--   drop table public.package_renewals;
set local lock_timeout = '5s';

create table if not exists public.package_renewals (
  subscription_id uuid primary key references public.subscriptions (id) on delete cascade,
  state text not null check (state in ('waiting', 'link_sent', 'notice_sent', 'reply_sent', 'closed')),
  why text check (why ~ '^[a-z_]{1,40}$'),
  link_id uuid unique references public.payment_links (id) on delete set null,
  told_why text check (told_why ~ '^[a-z_]{1,40}$'),
  found_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  constraint package_renewals_closed_check check ((state = 'closed') = (why is not null))
);
create index if not exists package_renewals_open_idx
  on public.package_renewals (found_at) where state <> 'closed';
alter table public.package_renewals enable row level security;
revoke all on public.package_renewals from public, anon, authenticated;
grant select, insert, update, delete on public.package_renewals to service_role;

-- Packages that reached 0 and have no row yet. OFF: closed at once, so a later ON never reaches
-- back. Nothing was ever sent for an 'off' or 'before_start' row, so one whose package has lessons
-- again (an outcome was corrected) goes, and its real end counts as new.
create or replace function public.note_finished_packages(p_on boolean) returns int
  language sql security definer set search_path = '' as $$
  with back as (
    delete from public.package_renewals r using public.v_subscription_balance b
    where b.subscription_id = r.subscription_id and b.remaining > 0
      and r.state = 'closed' and r.why in ('off', 'before_start')
  ), found as (
    insert into public.package_renewals (subscription_id, state, why)
    select b.subscription_id, case when p_on then 'waiting' else 'closed' end,
           case when p_on then null else 'off' end
    from public.v_subscription_balance b
    join public.subscriptions s on s.id = b.subscription_id
    where b.remaining <= 0 and s.price > 0 and s.status not in ('cancelled', 'trial')
      and not exists (select 1 from public.package_renewals r
                      where r.subscription_id = b.subscription_id)
    on conflict (subscription_id) do nothing
    returning 1)
  select count(*)::int from found;
$$;
revoke all on function public.note_finished_packages(boolean) from public, anon, authenticated;
grant execute on function public.note_finished_packages(boolean) to service_role;

-- Everything finished until today is left alone.
insert into public.package_renewals (subscription_id, state, why)
select b.subscription_id, 'closed', 'before_start'
from public.v_subscription_balance b where b.remaining <= 0
on conflict (subscription_id) do nothing;

-- Both rows were made by hand on the live database: no conflict target, so they are never touched.
insert into public.message_templates
  (key, meta_name, category, line, language, status, params, buttons, body_ar)
values
  ('academy_package_renewal_link_v1', 'academy_package_renewal_link_v1', 'marketing',
   'notifications', 'ar', 'not_submitted', '["student_name", "lessons", "price", "pay_url"]', '[]',
   'السلام عليكم، انتهت باقة {{1}} ({{2}}). للتجديد بقيمة {{3}} يمكنكم الدفع من هذا الرابط: {{4}} شكرًا لكم.'),
  ('package_finished', 'package_finished', 'utility', 'notifications', 'ar', 'not_submitted',
   '["student_name"]', '[]',
   'السلام عليكم، انتهت حلقات باقة {{1}}. للتجديد نرجو الرد على هذه الرسالة.')
on conflict do nothing;
notify pgrst, 'reload schema';

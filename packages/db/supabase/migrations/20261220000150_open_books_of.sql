-- Which of these books a teacher may open (docs/74 «Report»): the page marks save refuses a batch
-- with a mark on a book the lesson's teacher may not open. One call for the whole batch, so the
-- API never asks may_open_book once per book; the rule itself stays in may_open_book.
-- Service role only, as may_open_book. Expand only: one function. Idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop function open_books_of(uuid, uuid[]).

set local lock_timeout = '5s';

create or replace function public.open_books_of(p_teacher uuid, p_books uuid[])
  returns setof uuid
  language sql stable security definer set search_path = '' as $$
  select distinct b.id from unnest(p_books) as b (id)
  where public.may_open_book(b.id, p_teacher)
$$;
revoke execute on function public.open_books_of(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.open_books_of(uuid, uuid[]) to service_role;

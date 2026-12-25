-- module: hr
-- A changed paper told to the server and to the open pages (docs/81-hr-plan.md):
-- staff_paper.changed after every write of staff_papers, through staff_tell (staff_live). Ids only,
-- never a title, a kind or a day. A paper that replaces another tells both, with one nudge.
-- Expand only, idempotent.
--
-- MANUAL ROLLBACK (after the code rollback): drop the trigger staff_paper_changed on staff_papers,
--   then the function staff_paper_changed().

set local lock_timeout = '5s';

create or replace function public.staff_paper_changed() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_row jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  perform public.staff_tell('staff_paper.changed',
    jsonb_build_object('member_id', v_row -> 'member_id', 'paper_id', v_row -> 'id'));
  return null;
end $$;
revoke execute on function public.staff_paper_changed() from public, anon, authenticated;

drop trigger if exists staff_paper_changed on public.staff_papers;
create trigger staff_paper_changed after insert or update or delete on public.staff_papers
  for each row execute function public.staff_paper_changed();

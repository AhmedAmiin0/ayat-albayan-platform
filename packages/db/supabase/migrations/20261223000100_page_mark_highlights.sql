-- Highlighter bands on lesson book pages (docs/78 Part 1): a band is saved beside the rings in
-- lesson_page_marks, by the same teacher batch (save_page_marks), with kind 'highlight'.
--   x, y: a ring's centre, a band's top-left corner; w, h: a band's size; all 0–1 of the page.
--   color: yellow, green or pink. w, h and color are set for a highlight and for nothing else,
--   and a band stays on the page. A later verse locator (docs/74 Phase 2) adds its own columns
--   and its own check beside these, so none of these checks names the locator.
-- An API copy still on the old code sends rings only (no w, h, color): still valid.
-- Expand-only, idempotent; the check is added NOT VALID then validated, so writes are not blocked
-- while old rows are scanned.
--
-- MANUAL ROLLBACK (after the code rollback): delete the highlight rows, then
--   alter table public.lesson_page_marks drop constraint lesson_page_marks_band_check,
--     drop constraint lesson_page_marks_kind_check, drop column w, drop column h, drop column color;
--   re-add check (kind in ('mistake', 'tajweed', 'note')) and restore save_page_marks from
--   20261220000110.

set local lock_timeout = '5s';

alter table public.lesson_page_marks
  add column if not exists w real,
  add column if not exists h real,
  add column if not exists color text;

alter table public.lesson_page_marks drop constraint if exists lesson_page_marks_kind_check;
alter table public.lesson_page_marks add constraint lesson_page_marks_kind_check
  check (kind in ('mistake', 'tajweed', 'note', 'highlight')) not valid;
alter table public.lesson_page_marks validate constraint lesson_page_marks_kind_check;

alter table public.lesson_page_marks drop constraint if exists lesson_page_marks_band_check;
alter table public.lesson_page_marks add constraint lesson_page_marks_band_check check (
  case when kind = 'highlight'
    then w is not null and h is not null and color is not null
      and w > 0 and w <= 1 and h >= 0.02 and h <= 1
      and x + w <= 1.000001 and y + h <= 1.000001
      and color in ('yellow', 'green', 'pink')
    else w is null and h is null and color is null
  end
) not valid;
alter table public.lesson_page_marks validate constraint lesson_page_marks_band_check;

create or replace function public.save_page_marks(
  p_key uuid, p_lesson uuid, p_student uuid, p_by uuid, p_marks jsonb
) returns table (saved int, replayed boolean)
  language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare n int;
begin
  insert into public.page_mark_batches (idempotency_key, lesson_id, student_id, saved)
  values (p_key, p_lesson, p_student, 0)
  on conflict (idempotency_key) do nothing;
  if not found then
    if not exists (select 1 from public.page_mark_batches b
                   where b.idempotency_key = p_key and b.lesson_id = p_lesson
                     and b.student_id = p_student) then
      raise exception 'page_mark_key_reused' using errcode = 'P0001';
    end if;
    return query select b.saved, true from public.page_mark_batches b
      where b.idempotency_key = p_key;
    return;
  end if;
  -- A mark this student already has keeps its place; a newer kind, note, size or colour replaces
  -- the old one, and an unchanged mark is not counted again (20261220000110).
  insert into public.lesson_page_marks as pm
    (id, lesson_id, student_id, book_id, book_version, page, x, y, kind, note, w, h, color,
     marked_by)
  select m.id, p_lesson, p_student, m.book_id, m.book_version, m.page, m.x, m.y, m.kind,
         nullif(m.note, ''), m.w, m.h, m.color, p_by
  from jsonb_to_recordset(p_marks)
    m (id uuid, book_id uuid, book_version text, page int, x real, y real, kind text, note text,
       w real, h real, color text)
  on conflict (lesson_id, student_id, id) do update
    set kind = excluded.kind, note = excluded.note, w = excluded.w, h = excluded.h,
        color = excluded.color, marked_by = excluded.marked_by, marked_at = now()
    where (pm.kind, pm.note, pm.w, pm.h, pm.color)
      is distinct from (excluded.kind, excluded.note, excluded.w, excluded.h, excluded.color);
  get diagnostics n = row_count;
  update public.page_mark_batches b set saved = n where b.idempotency_key = p_key;
  perform public.enqueue_domain_event('lesson.page_marks.saved',
    jsonb_build_object('lesson_id', p_lesson, 'student_id', p_student, 'batch_id', p_key), p_key);
  return query select n, false;
end;
$$;
revoke execute on function public.save_page_marks(uuid, uuid, uuid, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.save_page_marks(uuid, uuid, uuid, uuid, jsonb) to service_role;

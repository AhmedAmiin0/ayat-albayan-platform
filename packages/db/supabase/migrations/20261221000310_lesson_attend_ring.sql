-- The attendance ask and short ring before a lesson (docs/76 §5), phase A.
--   1. push_device_sessions.ring_channel: the phone created the Android channel lesson_ring.
--      Expo does not show a push naming a channel the phone lacks, so the API names lesson_ring
--      only for these bindings; every other device gets the ring on 'default'. Default false: no
--      phone has it until the app registers again after its update.
--   2. edit_lesson_time (latest: 20261123000200_teacher_clash_lock.sql, the teacher clash lock
--      kept) also frees the lesson_attend_ask / lesson_attend_ring keys of a moved open lesson
--      (lesson_attend_<kind>:lesson:<id>[:<n>]:<profile>), so it is asked and rung again for
--      its new time. Every other line is the same function, search_path, comments and grants.
-- Idempotent: add column if not exists, create or replace.
-- RLS: unchanged (push_device_sessions keeps its policies; only the API's service role writes).
-- MANUAL ROLLBACK (first roll the API back: this one reads ring_channel on every push and writes
-- it on every token registration, so without the column no push is delivered):
--   alter table public.push_device_sessions drop column if exists ring_channel;
--   then re-run edit_lesson_time from 20261123000200_teacher_clash_lock.sql.

set local lock_timeout = '5s';

alter table public.push_device_sessions
  add column if not exists ring_channel boolean not null default false;

create or replace function public.edit_lesson_time(p jsonb) returns void
  language plpgsql set search_path = '' as $$
declare
  v_actor uuid := (p ->> 'actor')::uuid;
  v_id uuid := (p ->> 'lesson_id')::uuid;
  v_status public.lesson_status := (p #>> '{from,status}')::public.lesson_status;
  v_from_start timestamptz := (p #>> '{from,starts_at}')::timestamptz;
  v_from_end timestamptz := (p #>> '{from,ends_at}')::timestamptz;
  v_to_start timestamptz := (p #>> '{to,starts_at}')::timestamptz;
  v_to_end timestamptz := (p #>> '{to,ends_at}')::timestamptz;
  v_moved boolean := v_to_start <> v_from_start;
begin
  perform public.lock_teachers(array(select l.teacher_id from public.lessons l where l.id = v_id));
  perform public.raise_teacher_clash(jsonb_build_array(jsonb_build_object(
    'id', v_id, 'teacher_id', (select l.teacher_id from public.lessons l where l.id = v_id),
    'starts_at', v_to_start, 'ends_at', v_to_end, 'override_reason', p ->> 'override_reason')));

  -- Compare-and-set: two admins (or a status change meanwhile) never overwrite each other.
  -- The guardian confirmed the OLD time, so a confirmed lesson that moves goes back to scheduled
  -- (a direct update: the state machine gets no new edge).
  update public.lessons l
     set starts_at = v_to_start,
         ends_at = v_to_end,
         time_edited_at = now(),
         time_edit_reason = nullif(p ->> 'reason', ''),
         time_edit_was = jsonb_build_object('starts_at', v_from_start, 'ends_at', v_from_end),
         conflicts = null,
         override_reason = coalesce(nullif(p ->> 'override_reason', ''), l.override_reason),
         status = case when v_moved and l.status = 'confirmed'
                       then 'scheduled'::public.lesson_status else l.status end,
         confirmed_at = case when v_moved and l.status = 'confirmed' then null else l.confirmed_at end,
         confirmed_by = case when v_moved and l.status = 'confirmed' then null else l.confirmed_by end,
         teacher_confirmed_at = case when v_moved then null else l.teacher_confirmed_at end,
         teacher_confirmed_by = case when v_moved then null else l.teacher_confirmed_by end,
         -- «افتح الحلقة الآن» opened the OLD time's room: a moved lesson opens at its new window.
         room_opened_at = case when v_moved then null else l.room_opened_at end,
         -- «إنهاء الحلقة للجميع» ended the old time's session: a moved lesson is a new one.
         room_ended_at = case when v_moved then null else l.room_ended_at end
   where l.id = v_id and l.status = v_status and l.starts_at = v_from_start
     and l.ends_at = v_from_end;
  if not found then
    raise exception 'stale_time' using errcode = 'P0001';
  end if;

  -- An open lesson with a new start: nothing queued with the old time may still go out, and the
  -- reminder / needs-confirmation / attendance ask and ring keys are freed so the jobs notify again
  -- for the new time.
  -- (A uuid suffix, not the time: A→B→A→B must not collide with an earlier freed key.)
  if coalesce((p ->> 'retime_open')::boolean, false) then
    update public.messages set expires_at = now()
     where lesson_id = v_id and status = 'queued'
       and dedup_key ~ '^(booking_confirmation|lesson_reminder|lesson_reminder_24h|teacher_lesson_reminder):';
    update public.messages set dedup_key = dedup_key || ':old:' || gen_random_uuid()::text
     where lesson_id = v_id
       and dedup_key ~ '^(booking_confirmation|lesson_reminder|lesson_reminder_24h|teacher_lesson_reminder):';
    update public.push_notifications set dedup_key = dedup_key || ':old:' || gen_random_uuid()::text
     where dedup_key like 'lesson_needs_confirmation:' || v_id::text || ':%'
        or dedup_key like 'lesson_starting:lesson:' || v_id::text || ':%'
        or dedup_key like 'lesson_live:lesson:' || v_id::text || ':%'
        or dedup_key like 'lesson\_attend\_%:lesson:' || v_id::text || ':%';
  end if;

  -- A held lesson with a new start or length: the PDF is re-rendered by the 60 s job (its header
  -- reads the lesson live). report_ready stays deduped per report: the guardian is not re-sent it.
  if coalesce((p ->> 'refresh_pdf')::boolean, false) then
    update public.lesson_reports set pdf_status = 'pending', pdf_error = null
     where lesson_id = v_id and status = 'submitted' and pdf_status in ('ready', 'failed', 'rendering');
  end if;

  insert into public.messages (direction, phone_e164, guardian_id, lesson_id, template_key,
                               template_params, status, dedup_key, scheduled_for, created_by)
  select 'outbound', m.phone_e164, m.guardian_id, m.lesson_id, m.template_key,
         m.template_params, 'queued', m.dedup_key, now(), v_actor
  from jsonb_to_recordset(coalesce(p -> 'messages', '[]'::jsonb)) as m(
    phone_e164 text, guardian_id uuid, lesson_id uuid, template_key text,
    template_params jsonb, dedup_key text)
  on conflict (dedup_key) do nothing;

  -- The teacher already proposed exactly this start: the edit answers it.
  update public.lesson_proposals
     set status = 'approved', decided_by = v_actor, decided_at = now(), new_lesson_id = v_id
   where lesson_id = v_id and status = 'pending' and proposed_starts_at = v_to_start;

  if p ? 'audit' then
    insert into public.audit_log (actor_id, entity, entity_id, action, before, after)
    select v_actor, a.entity, a.entity_id, a.action, a.before, a.after
    from jsonb_to_record(p -> 'audit') as a(entity text, entity_id uuid, action text,
                                            before jsonb, after jsonb);
  end if;
end $$;

revoke execute on function public.edit_lesson_time(jsonb) from public, anon, authenticated;
grant execute on function public.edit_lesson_time(jsonb) to service_role;

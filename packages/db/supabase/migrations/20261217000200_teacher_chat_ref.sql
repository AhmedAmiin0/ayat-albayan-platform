-- docs/71 Part 2 (R-TCH-03, R-MSG-05): a teacher never receives a phone number. Teachers read their
-- chats only through the API (service role), which keys each chat by an opaque thread ref; no client
-- reads public.messages, teacher_thread_reads, wa_calls or my_thread_phones() directly. The staff inbox
-- Realtime stays admin and sales only (its reader check, migration 20261028000860).
-- Idempotent.

-- 1. messages: the teacher select policy (migrations 164, 168) goes; admin and sales keep theirs.
drop policy if exists messages_teacher_read on public.messages;

-- 2. teacher_thread_reads is keyed by phone: only the API reads it now; the admin read stays.
drop policy if exists teacher_thread_reads_self on public.teacher_thread_reads;

-- 3. wa_calls rows carry the family's phone, and Realtime postgres_changes sends a readable row whole.
--    Teachers lose the direct read; their calls views re-read through the API on their usual poll.
drop policy if exists wa_calls_teacher_read on public.wa_calls;

-- 4. my_thread_phones() listed the scope phones to any signed-in teacher; no client calls it now.
revoke execute on function public.my_thread_phones() from public, anon, authenticated;
grant execute on function public.my_thread_phones() to service_role;

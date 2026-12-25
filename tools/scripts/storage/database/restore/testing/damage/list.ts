import type { Damage } from './damage.types.ts';
import { inTheFiles } from './list-of-files.ts';

// Every text runs as `postgres`, which is no superuser: it owns the objects of `public` and may
// change the rows of `auth`. No text needs more (keep.sql makes the helpers in `damage`).
const inTheRows: readonly Damage[] = [
  {
    // Its profile and its identity point at it: both links break as well.
    name: 'one sign-in is away',
    program: 'compare',
    damage: `select damage.take('auth.users', $$email = 'restore-4@e2e.local'$$);`,
    undo: `select damage.put_back('auth.users');`,
    report: { rows: 1, links: 2 },
  },
  {
    // The report points at it with a key of two columns, and another student has the same lesson.
    name: 'one student of a lesson is away',
    program: 'compare',
    damage: `select damage.take('public.lesson_students',
      $$student_id = 'd0000000-0000-4000-8000-000000000004'$$);`,
    undo: `select damage.put_back('public.lesson_students');`,
    report: { rows: 1, links: 1 },
  },
  {
    name: 'one value of a message is another',
    program: 'compare',
    damage: `update public.messages set status = 'delivered'
      where wa_message_id = 'wamid.INVENTED2' and status = 'sent';`,
    undo: `update public.messages set status = 'sent' where wa_message_id = 'wamid.INVENTED2';`,
    report: { rows: 1 },
  },
  {
    // The only invented table without a key: everywhere else the database itself refuses it.
    name: 'one row stands twice',
    program: 'compare',
    damage: `insert into wa_import.dict select * from wa_import.dict where word = 'two';`,
    undo: `delete from wa_import.dict
      where ctid = (select max(ctid) from wa_import.dict where word = 'two');`,
    report: { rows: 1 },
  },
  {
    name: 'a counter is set back',
    program: 'compare',
    damage: `select setval(pg_get_serial_sequence('public.students', 'code_seq'), 1200);`,
    undo: `select setval(pg_get_serial_sequence('public.students', 'code_seq'), 5000);`,
    report: { counters: 1 },
  },
];

const inTheRights: readonly Damage[] = [
  {
    // The copy holds the same right for a role made by hand: that one is no difference.
    name: 'anybody may read the WhatsApp numbers',
    program: 'compare',
    damage: 'grant select on public.wa_numbers to anon;',
    undo: 'revoke select on public.wa_numbers from anon;',
    report: { rights: 1 },
  },
  {
    name: 'everybody may run a closed function',
    program: 'compare',
    damage: 'grant execute on function public.integration_secret_set(text, text) to anon;',
    undo: 'revoke execute on function public.integration_secret_set(text, text) from anon;',
    report: { rights: 1 },
  },
  {
    // Without this right every sign-in fails, and nothing else shows it.
    name: 'the sign-in hook has lost its right',
    program: 'compare',
    damage: `revoke execute on function public.custom_access_token_hook(jsonb)
      from supabase_auth_admin;`,
    undo: 'grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;',
    report: { rights: 1 },
  },
];

const inTheRules: readonly Damage[] = [
  {
    name: 'a policy is dropped',
    program: 'compare',
    damage: 'drop policy roles_admin_read on public.roles;',
    undo: `create policy roles_admin_read on public.roles for select to authenticated
      using (public.is_admin());`,
    report: { policies: 1 },
  },
  {
    name: 'row security is off on one table',
    program: 'compare',
    damage: 'alter table public.price_lists disable row level security;',
    undo: 'alter table public.price_lists enable row level security;',
    report: { row_security: 1 },
  },
  {
    name: 'a trigger is dropped',
    program: 'compare',
    damage: 'drop trigger price_lists_no_truncate on public.price_lists;',
    undo: `create trigger price_lists_no_truncate before truncate on public.price_lists
      for each statement execute function public.price_lists_append_only();`,
    report: { triggers: 1 },
  },
  {
    name: 'a link between two tables is no longer guarded',
    program: 'compare',
    damage: 'alter table public.messages drop constraint messages_corrects_id_fkey;',
    undo: `alter table public.messages add constraint messages_corrects_id_fkey
      foreign key (corrects_id) references public.messages (id) on delete set null;`,
    report: { link_rules: 1 },
  },
  {
    name: 'an index is dropped',
    program: 'compare',
    damage: 'drop index public.price_lists_created_by_idx;',
    undo: `create index if not exists price_lists_created_by_idx
      on public.price_lists (created_by);`,
    report: { structure: 1 },
  },
  {
    // The migrations of the target ran today: without load.sh it is always another one.
    name: 'the moment from which ended lessons count is another',
    program: 'compare',
    damage: `select damage.keep_function('public.lesson_outcomes_since()');
      create or replace function public.lesson_outcomes_since() returns timestamptz
      language sql immutable set search_path = ''
      as $$ select '2026-01-01T00:00:00Z'::timestamptz $$;`,
    undo: `select damage.function_back('public.lesson_outcomes_since()');`,
    report: { structure: 1 },
  },
  {
    // No copy can hold it: only the comparison with the migrations sees it.
    name: 'a table no longer tells the apps about its changes',
    program: 'compare',
    damage: 'alter publication supabase_realtime drop table public.channel_messages;',
    undo: 'alter publication supabase_realtime add table public.channel_messages;',
    report: { outside: 1 },
  },
  {
    name: 'families can no longer open the file of a report',
    program: 'compare',
    damage: 'drop policy storage_reports_portal_read on storage.objects;',
    undo: `create policy storage_reports_portal_read on storage.objects for select to authenticated
      using (bucket_id = 'reports' and public.is_portal_report_pdf(name));`,
    report: { outside: 1 },
  },
];

/** What a restore can lose, each alone: exactly this program must see it, and see only this. */
export const DAMAGES = [...inTheRows, ...inTheRights, ...inTheRules, ...inTheFiles];

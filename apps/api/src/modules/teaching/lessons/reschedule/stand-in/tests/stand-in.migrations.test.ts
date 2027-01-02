import { describe, expect, it } from 'vitest';
import { staffMigration } from '@/modules/people/staff/tests/staff-migrations.test-util';
import { keepAnswerSchema } from '@/modules/teaching/lessons/reschedule/stand-in/leaves/keep-answer.schemas';

// Read as text; e2e/tests/teaching/stand-in*.sql.spec.ts and leaves-with-open-lessons.sql.spec.ts
// run them.

const FILES = ['stand_in', 'stand_in_apply', 'leaves_with_open_lessons'];

/** apply_lesson_changes of a migration, from its first line to its last. */
const applyOf = (name: string): string => {
  const { flat } = staffMigration(name);
  const start = flat.indexOf('create or replace function public.apply_lesson_changes');
  return flat.slice(start, flat.indexOf('end $$;', start));
};

const WAITING = /if p \? 'waiting_in_leave' then .+?raise exception 'leave_decided'.+?end if; end if; /;
const LESSONS_INSERT = /insert into public\.lessons \(.+?rescheduled_from_id uuid[^;]*;/;

describe('the stand-in migrations (docs/83-hr.md §5)', () => {
  it.each(FILES)('%s is marked, waits at most five seconds and can be undone', (name) => {
    const { raw, flat } = staffMigration(name);
    expect(raw.startsWith('-- module: hr\n')).toBe(true);
    expect(raw).toContain('MANUAL ROLLBACK');
    expect(flat).toContain("set local lock_timeout = '5s';");
  });

  it.each(FILES)('%s pins every search path and leaves no function to a client', (name) => {
    const { flat } = staffMigration(name);
    const made = [...flat.matchAll(/create or replace function (public\.\w+)\(/g)];
    expect(made.length).toBeGreaterThan(0);
    expect(flat.match(/set search_path = ''/g)).toHaveLength(made.length);
    for (const [, fn = ''] of made)
      expect(flat).toMatch(
        new RegExp(`revoke execute on function ${fn}\\([^;]* from public, anon, authenticated;`),
      );
  });

  it('keeps every other line of the newest apply_lesson_changes', () => {
    const rest = (name: string) =>
      applyOf(name).replace(WAITING, '').replace(LESSONS_INSERT, '<lessons>');
    expect(rest('stand_in_apply')).toContain('<lessons>');
    expect(rest('stand_in_apply')).toBe(rest('lesson_place_counted'));
    expect(staffMigration('stand_in_apply').raw).toContain('20261230000100_lesson_place_counted');
    expect(staffMigration('stand_in_apply').raw).not.toContain('20261219000300');
  });

  it('asks whether the lesson still waits in the leave after it holds the lesson', () => {
    const [asked = ''] = WAITING.exec(applyOf('stand_in_apply')) ?? [];
    const order = ['for update', 'public.lessons_undecided_in_leave', 'l.starts_at < o.ends_at'];
    const at = order.map((words) => asked.indexOf(words));
    expect(at.every((place) => place > 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it("never carries the teacher's own «will attend»", () => {
    expect(applyOf('stand_in_apply')).not.toContain('teacher_confirmed');
  });

  it('gives lessons no second key to teachers, or every read of a lesson and its teacher fails', () => {
    expect(staffMigration('stand_in').flat).not.toMatch(/stand_in_for uuid references/);
  });

  it('tells the open staff pages under the name they listen to (STAND_IN_LIVE_EVENT)', () => {
    expect(staffMigration('stand_in').flat).toContain("'stand_in_changed', 'inbox:staff', true)");
  });

  it('lists no lesson without a student: a row of the cover list is for somebody', () => {
    expect(staffMigration('leaves_with_open_lessons').flat).toMatch(
      /and exists \( ?select 1 from public\.lesson_students \w+ where \w+\.lesson_id = l\.id\)/,
    );
  });

  it('«as usual» locks the lesson, or a stand-in given at that moment could be answered twice', () => {
    const { flat } = staffMigration('leaves_with_open_lessons');
    const keep = flat.slice(flat.indexOf('function public.keep_lesson_in_leave('));
    expect(keep).toMatch(/where x\.id = p_lesson for update;.+insert into public\.audit_log/);
    expect(keep).toContain("'kept_in_leave'");
  });

  it('«as usual» for another hour than the locked lesson has is refused, not written', () => {
    const { flat } = staffMigration('leaves_with_open_lessons');
    const keep = flat.slice(flat.indexOf('function public.keep_lesson_in_leave('));
    expect(keep).toContain('p_expected_starts_at timestamptz default null');
    const refused = "if l.starts_at <> p_expected_starts_at then return 'moved'; end if;";
    expect(keep).toMatch(/for update;.+ return 'moved'; .+insert into public\.audit_log/);
    expect(keep).toContain(refused);
    const answers = [...keep.matchAll(/return '(\w+)';/g)].map(([, answer]) => answer);
    expect([...new Set(answers)].sort()).toEqual([...keepAnswerSchema.options].sort());
  });
});

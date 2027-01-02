import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { pauseRow } from '../../../support/teaching/lesson-rows';
import { IN_A_GROUP, keepOld, plainWorld, withBoth } from '../../../support/teaching/seat-lessons';

// R-GRP-05. While no rule is counted on a seat, the changed functions that write or refuse do to a
// world of plain lessons what the text they replaced does. Those that read: same-rows.sql.spec.ts.
// The reports of a lesson: same-outcomes.sql.spec.ts.

/** Marks written through this trigger function: each private lesson, asked for and not. */
async function marksBy(tx: Tx, fn: string) {
  await tx.unsafe(`create temp table marks (lesson_id uuid, student_id uuid, chargeable boolean,
      counted boolean not null default true);
    create trigger mark before insert on marks for each row execute function ${fn}()`);
  await tx.unsafe(`insert into marks select ls.lesson_id, ls.student_id, w.wanted
    from public.lesson_students ls cross join (values (true), (false)) w(wanted)
    where ls.student_id not in (${IN_A_GROUP})`);
  return [
    ...(await tx<{ chargeable: boolean }[]>`select * from marks
      order by lesson_id, student_id, chargeable`),
  ];
}

/** Which hours around the lessons of the teacher are refused: by itself or not, with a reason. */
async function refusedBy(tx: Tx, fn: string, teacher: string) {
  await tx.unsafe(`create function pg_temp.refused(p_slots jsonb) returns boolean
    language plpgsql as $f$ begin
      perform ${fn}(p_slots); return false;
    exception when sqlstate 'P0001' then return true; end $f$`);
  return [
    ...(await tx<{ refused: boolean }[]>`select l.id, shift::text, own, reason,
        pg_temp.refused(jsonb_build_array(jsonb_build_object(
          'id', case when own then l.id end, 'teacher_id', l.teacher_id, 'rule_id', l.rule_id,
          'starts_at', l.starts_at + shift, 'ends_at', l.ends_at + shift,
          'override_reason', reason))) as refused
      from public.lessons l
        cross join unnest('{0,45 min,-45 min,44 min,-44 min}'::interval[]) shift
        cross join (values (true), (false)) o(own)
        cross join (values (null), (''), ('سبب')) r(reason)
      where l.teacher_id = ${teacher} order by l.id, shift, own, reason`),
  ];
}

/** The earnings after a sync of every lesson, begun from none or from rows with this much paid. */
async function earningsBy(
  tx: Tx,
  fn: string,
  o: { teacher: string; minutes: number; paid: number },
) {
  await tx`delete from public.teacher_session_earnings where teacher_id = ${o.teacher}`;
  await tx`insert into public.teacher_session_earnings
    (lesson_id, teacher_id, starts_at, minutes, rate, amount, paid_amount, status)
    select l.id, l.teacher_id, l.starts_at, ${o.minutes}::int, 50, 50, ${o.paid}::numeric,
           public.earning_status(${o.paid}::numeric, 50)
      from public.lessons l where l.teacher_id = ${o.teacher} and ${o.minutes}::int > 0`;
  await tx.unsafe(`select ${fn}(l.id) from public.lessons l where l.teacher_id = $1`, [o.teacher]);
  return [
    ...(await tx`select lesson_id, minutes, rate, amount, paid_amount, status::text
      from public.teacher_session_earnings where teacher_id = ${o.teacher} order by lesson_id`),
  ];
}

/** What a pause leaves on the lessons, on who is on them and in its notes. */
async function pausedBy(tx: Tx, fn: string, o: { teacher: string; pause: string }) {
  await tx.unsafe(`select ${fn}($1)`, [o.pause]);
  const lessons =
    await tx`select l.id, l.status::text, l.cancel_reason, ls.student_id, ls.chargeable
    from public.lessons l left join public.lesson_students ls on ls.lesson_id = l.id
    where l.teacher_id = ${o.teacher} order by l.id, ls.student_id`;
  const notes = await tx<{ kind: string }[]>`select lesson_id, kind, chargeable_before
    from public.course_pause_lessons where pause_id = ${o.pause} order by lesson_id`;
  return { lessons: [...lessons], notes: [...notes] };
}

test.describe('without a group the changed writers do as before', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the mark that uses up a package is set alike on every lesson', async () => {
    await rolledBack(async (tx) => {
      const name = 'lesson_students_instant_not_chargeable';
      await plainWorld(tx);
      await keepOld(tx, name);
      const { old, now } = await withBoth(tx, name, marksBy);
      expect(new Set(now.map((m) => m.chargeable))).toEqual(new Set([true, false]));
      expect(now).toEqual(old);
    });
  });

  test('the same hours are refused', async () => {
    await rolledBack(async (tx) => {
      const { teacher } = await plainWorld(tx);
      await keepOld(tx, 'raise_teacher_clash');
      const { old, now } = await withBoth(tx, 'raise_teacher_clash', (sp, fn) =>
        refusedBy(sp, fn, teacher),
      );
      expect(new Set(now.map((slot) => slot.refused))).toEqual(new Set([true, false]));
      expect(now).toEqual(old);
    });
  });

  for (const [minutes, paid] of [
    [0, 0],
    [30, 0],
    [30, 20],
    [30, 50],
    [45, 0],
    [45, 20],
  ] as const)
    test(`a lesson is paid alike, begun at ${minutes} minutes with ${paid} paid`, async () => {
      await rolledBack(async (tx) => {
        const { teacher } = await plainWorld(tx);
        await keepOld(tx, 'sync_teacher_earning');
        const { old, now } = await withBoth(tx, 'sync_teacher_earning', (sp, fn) =>
          earningsBy(sp, fn, { teacher, minutes, paid }),
        );
        expect(now.length).toBeGreaterThan(0);
        expect(now).toEqual(old);
      });
    });

  for (const until of [4, null])
    test(`a pause ${until ? 'of some days' : 'without an end'} takes the same lessons`, async () => {
      await rolledBack(async (tx) => {
        const { teacher, child } = await plainWorld(tx);
        const pause = await pauseRow(tx, { child, from: 0, until });
        await keepOld(tx, 'course_pause_window');
        const { old, now } = await withBoth(tx, 'course_pause_window', (sp, fn) =>
          pausedBy(sp, fn, { teacher, pause }),
        );
        expect(new Set(now.notes.map((n) => n.kind))).toEqual(new Set(['cancelled', 'left']));
        expect(now).toEqual(old);
      });
    });
});

import { expect, test } from '@playwright/test';
import { family, rolledBack, type Tx } from '../../support/core/rls';
import { BASE, HOUR } from '../../support/edit-time';
import { teacher } from '../../support/people/hr';
import { keptAsUsual, undecidedOf } from '../../support/teaching/leave-answers';
import { submitReport } from '../../support/teaching/seat-lessons';
import { twoFamilies } from '../../support/teaching/shared-lessons';
import { leave, lessonAt, moveLesson, openLeaves } from '../../support/teaching/stand-in';

// lessons_undecided_in_leave and lesson_at_same_hour (migration stand_in_open, docs/83-hr.md §5.7
// and §5.8). Rolled back; database only.

const DAY = 24 * HOUR;
/** A day in the past at the hour of BASE: its lessons have ended. */
const PAST = BASE - 20 * DAY;

/** A teacher whose days off are PAST to PAST + 1 day, and one student. */
async function pastLeave(tx: Tx) {
  const away = await teacher(tx, { name: 'معلمة في إجازة' });
  const student = await family(tx, { phone: '+966500000134', teacherId: away });
  const off = await leave(tx, { teacher: away, from: PAST, to: PAST + DAY });
  return { away, student, off };
}

const sameHour = async (tx: Tx, lesson: string) => {
  const [row] = await tx<
    { id: string | null }[]
  >`select public.lesson_at_same_hour(${lesson}) as id`;
  return row?.id ?? null;
};

/** What each of these took the place of at the same hour, by its place in the list. */
const before = async (tx: Tx, lessons: string[]) => {
  const rows = await tx<{ lesson_id: string; earlier_id: string }[]>`select lesson_id, earlier_id
    from public.lessons_before_at_same_hour(${lessons}::uuid[])`;
  return lessons.map((id) =>
    rows.flatMap((row) => (row.lesson_id === id ? [lessons.indexOf(row.earlier_id)] : [])).sort(),
  );
};

const onlyServer = async (tx: Tx, fn: string) => {
  const [may] = await tx<{ clients: boolean; server: boolean }[]>`select
    has_function_privilege('anon', ${fn}::text, 'execute')
      or has_function_privilege('authenticated', ${fn}::text, 'execute') as clients,
    has_function_privilege('service_role', ${fn}::text, 'execute') as server`;
  return may;
};

test.describe('the lessons of a leave that nobody decided', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('ended, open and inside a leave: undecided, and on the list; else neither', async () => {
    await rolledBack(async (tx) => {
      const { away, student } = await pastLeave(tx);
      const other = await teacher(tx, { name: 'معلمة أخرى' });
      const inside = await lessonAt(tx, { teacher: away, at: PAST + HOUR, student });
      const edge = await lessonAt(tx, { teacher: away, at: PAST - HOUR / 2, student });
      const held = { teacher: away, at: PAST + 2 * HOUR, student, status: 'completed' } as const;
      const outside = await lessonAt(tx, { teacher: away, at: PAST + 2 * DAY, student });
      const present = await lessonAt(tx, { teacher: other, at: PAST + HOUR, student });
      const nobodys = await lessonAt(tx, { teacher: away, at: PAST + 4 * HOUR });
      const all = [inside, edge, await lessonAt(tx, held), outside, present, nobodys];
      expect(await undecidedOf(tx, all)).toEqual([inside, edge].sort());
      expect(await undecidedOf(tx, [])).toEqual([]);
      const listed = await openLeaves(tx, { teachers: [away, other] });
      expect(listed.map((row) => row.lessons)).toEqual([[edge, inside]]);
    });
  });

  test('«as usual» decides it for that leave, not for one entered later', async () => {
    await rolledBack(async (tx) => {
      const { away, student, off } = await pastLeave(tx);
      const lesson = await lessonAt(tx, { teacher: away, at: PAST + HOUR, student });
      await tx`update public.teacher_time_off set created_at = now() - interval '2 days'
        where id = ${off}`;
      await keptAsUsual(tx, { lesson, leave: off, hoursAgo: 24 });
      expect(await undecidedOf(tx, [lesson])).toEqual([]);
      await leave(tx, { teacher: away, from: PAST, to: PAST + 2 * HOUR });
      expect(await undecidedOf(tx, [lesson])).toEqual([lesson]);
    });
  });

  test('the report of one of two families decides it: the job may settle it', async () => {
    await rolledBack(async (tx) => {
      const { lesson, teacher: away } = await twoFamilies(tx);
      await leave(tx, { teacher: away, from: Date.now() - DAY, to: Date.now() + DAY });
      expect(await undecidedOf(tx, [lesson.id])).toEqual([lesson.id]);
      await submitReport(tx, { lesson, of: 0, attendance: 'excused' });
      expect(await undecidedOf(tx, [lesson.id])).toEqual([]);
    });
  });
});

test.describe('the lesson an old link opens', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the last one at the same hour, also when it was given back or cancelled', async () => {
    await rolledBack(async (tx) => {
      const regular = await teacher(tx, { name: 'معلمة الحلقة' });
      const other = await teacher(tx, { name: 'المعلمة البديلة' });
      const lesson = await lessonAt(tx, { teacher: regular, at: BASE });
      const same = { fromStatus: 'scheduled', at: BASE } as const;
      expect(await sameHour(tx, lesson)).toBeNull();
      const first = await moveLesson(tx, { ...same, lesson, teacher: other, standInFor: regular });
      expect(await sameHour(tx, lesson)).toBe(first);
      const back = await moveLesson(tx, { ...same, lesson: first, teacher: regular });
      expect([await sameHour(tx, lesson), await sameHour(tx, first)]).toEqual([back, back]);
      expect(await before(tx, [lesson, first, back])).toEqual([[], [0], [0, 1]]);
      await tx`update public.lessons set status = 'cancelled_by_admin' where id = ${back}`;
      expect([await sameHour(tx, lesson), await sameHour(tx, back)]).toEqual([back, null]);
    });
  });

  test('none once the hour changed', async () => {
    await rolledBack(async (tx) => {
      const regular = await teacher(tx, { name: 'معلمة الحلقة' });
      const other = await teacher(tx, { name: 'المعلمة البديلة' });
      const lesson = await lessonAt(tx, { teacher: regular, at: BASE });
      const same = { fromStatus: 'scheduled', at: BASE } as const;
      const first = await moveLesson(tx, { ...same, lesson, teacher: other, standInFor: regular });
      const moved = await moveLesson(tx, {
        ...{ ...same, lesson: first, teacher: other, at: BASE + HOUR },
      });
      expect(await before(tx, [lesson, first, moved])).toEqual([[], [0], []]);
      expect([await sameHour(tx, lesson), await sameHour(tx, first)]).toEqual([null, null]);
    });
  });

  test('only the server may ask', async () => {
    await rolledBack(async (tx) => {
      const allowed = { clients: false, server: true };
      expect(await onlyServer(tx, 'public.lessons_undecided_in_leave(uuid[])')).toEqual(allowed);
      expect(await onlyServer(tx, 'public.lesson_at_same_hour(uuid)')).toEqual(allowed);
      const earlier = 'public.lessons_before_at_same_hour(uuid[])';
      expect(await onlyServer(tx, earlier)).toEqual(allowed);
      expect(await onlyServer(tx, 'public.hr_leave_lessons_on()')).toEqual(allowed);
    });
  });
});

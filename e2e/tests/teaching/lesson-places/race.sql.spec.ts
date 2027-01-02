import { expect, test } from '@playwright/test';
import type postgres from 'postgres';
import { withSql } from '../../../support/core/schedule';
import { backendPid, waitsOnAdvisory } from '../../../support/teaching/course-lock';
import {
  onLessons,
  place,
  sharedWorld,
  stopCourse,
  type SharedWorld,
} from '../../../support/teaching/lesson-places';
import { failure, gate } from '../../../support/teaching/teacher-clash';

// Two real sessions on one lesson: the second waits for the first, then sees what it wrote
// (migration 20261230000110). The committed rows are deleted at the end.

type Sql = ReturnType<typeof postgres>;

async function dropWorld(sql: Sql, w: SharedWorld): Promise<void> {
  const children = sql([w.first, w.added]);
  const lessons = sql`select id from public.lessons where teacher_id = ${w.teacher}`;
  const families = await sql<{ id: string }[]>`select guardian_id as id from public.students
    where id in ${children}`;
  await sql`delete from public.audit_log where entity_id in (${lessons})`;
  await sql`delete from public.lessons where teacher_id = ${w.teacher}`;
  await sql`delete from public.schedule_rules where teacher_id = ${w.teacher}`;
  await sql`delete from public.subscriptions where student_id in ${children}`;
  await sql`delete from public.students where id in ${children}`;
  await sql`delete from public.guardians where id in ${sql(families.map((f) => f.id))}`;
  await sql`delete from public.teachers where id = ${w.teacher}`;
}

/** What the second of two writes answers, started while the first still holds the locks. */
async function second(run: {
  /** Written and committed before the two meet. */
  before?: (sql: Parameters<typeof place>[0], w: SharedWorld) => Promise<unknown>;
  first: (sql: Parameters<typeof place>[0], w: SharedWorld) => Promise<unknown>;
  then: (sql: Parameters<typeof place>[0], w: SharedWorld) => Promise<unknown>;
  after: (answer: unknown, w: SharedWorld, sql: Sql) => Promise<void>;
}): Promise<void> {
  await withSql(async (a) =>
    withSql(async (b) =>
      withSql(async (watch) => {
        const w = await a.begin(async (tx) => {
          const made = await sharedWorld(tx);
          await run.before?.(tx, made);
          return made;
        });
        const [taken, release] = [gate(), gate()];
        const pid = await backendPid(b);
        try {
          const one = a.begin(async (tx) => {
            await run.first(tx, w);
            taken.open();
            await release.wait;
          });
          await taken.wait;
          const two = b.begin((tx) => run.then(tx, w)).catch(failure);
          expect(await waitsOnAdvisory(watch, pid)).toBe(true);
          release.open();
          await one;
          await run.after(await two, w, a);
        } finally {
          release.open();
          await dropWorld(a, w);
        }
      }),
    ),
  );
}

test.describe('two sessions on one lesson', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the same student twice at once: one place, the other is told', async () => {
    await second({
      first: (tx, w) => place(tx, w, { scope: 'remaining' }),
      then: (tx, w) => place(tx, w, { scope: 'remaining' }),
      after: async (answer, w, sql) => {
        expect(answer).toBe('P0001 already_on_lesson');
        const rows = await sql<{ n: number }[]>`select count(*)::int as n
          from public.lesson_students where student_id = ${w.added}`;
        expect(rows[0]?.n).toBe(3);
      },
    });
  });

  test('one request sent twice at once: the second answers the first', async () => {
    const requestId = 'aaaaaaaa-0000-4000-8000-000000000003';
    await second({
      first: (tx, w) => place(tx, w, { requestId }),
      then: (tx, w) => place(tx, w, { requestId }),
      after: async (answer, w) => {
        expect(answer).toEqual({ lessons: [w.lessons[0]], replayed: true });
      },
    });
  });

  test('both students leave at once: the lesson keeps one', async () => {
    await second({
      before: (tx, w) => place(tx, w),
      first: (tx, w) => place(tx, w, { action: 'remove', student: w.first }),
      then: (tx, w) => place(tx, w, { action: 'remove' }),
      after: async (answer, w, sql) => {
        expect(answer).toBe('P0001 lesson_changed');
        const on = await sql.begin((tx) => onLessons(tx, [w.lessons[0]]));
        expect(on).toEqual([[w.added]]);
      },
    });
  });

  test('a rule without a package: its first student stops while another one joins', async () => {
    await second({
      before: (tx, w) =>
        tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`,
      first: (tx, w) => place(tx, w, { scope: 'remaining' }),
      then: (tx, w) => stopCourse(tx, w, 'first'),
      after: async (answer, w, sql) => {
        expect(answer).toBe('P0001 course_unattributed');
        const on = await sql.begin((tx) => onLessons(tx, w.lessons));
        const both = [w.first, w.added].sort();
        expect(on).toEqual([both, both, both]);
      },
    });
  });
});

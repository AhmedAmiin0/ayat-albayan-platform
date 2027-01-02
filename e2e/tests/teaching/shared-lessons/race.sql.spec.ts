import { expect, test } from '@playwright/test';
import type postgres from 'postgres';
import type { Tx } from '../../../support/core/rls';
import { withSql } from '../../../support/core/schedule';
import { backendPid } from '../../../support/teaching/course-lock';
import { submitReport } from '../../../support/teaching/seat-lessons';
import {
  anotherTime,
  cancelInLeave,
  changeLesson,
  toldOf,
  twoFamilies,
} from '../../../support/teaching/shared-lessons';
import type { Families, Told } from '../../../support/teaching/shared-lessons';
import { leave } from '../../../support/teaching/stand-in';
import { failure, gate } from '../../../support/teaching/teacher-clash';

// Two real sessions on one lesson of two families: the second write waits for the row of the
// lesson, then sees the report the first one sent. The committed rows are deleted at the end.

type Sql = ReturnType<typeof postgres>;
type Write = (tx: Tx, families: Families) => Promise<unknown>;

async function waitsForRow(watch: Sql, pid: number): Promise<boolean> {
  for (let i = 0; i < 200; i += 1) {
    const [w] = await watch<{ blocked: boolean }[]>`select
      cardinality(pg_blocking_pids(${pid})) > 0 as blocked`;
    if (w?.blocked) return true;
    await new Promise((r) => setTimeout(r, 25));
  }
  return false;
}

async function dropFamilies(sql: Sql, { teacher, lesson, packages }: Families): Promise<void> {
  const reports = lesson.reports.map((r) => r.id);
  const children = lesson.reports.map((r) => r.child);
  const guardians = await sql<{ id: string }[]>`select guardian_id as id from public.students
    where id in ${sql(children)}`;
  await sql`delete from public.audit_log where entity_id in ${sql([lesson.id, ...reports])}`;
  await sql`delete from public.lesson_reports where id in ${sql(reports)}`;
  await sql`delete from public.lessons where id = ${lesson.id}`;
  await sql`delete from public.schedule_rules where teacher_id = ${teacher}`;
  await sql`delete from public.subscriptions where id in ${sql(packages)}`;
  await sql`delete from public.students where id in ${sql(children)}`;
  await sql`delete from public.guardians where id in ${sql(guardians.map((g) => g.id))}`;
  await sql`delete from public.teachers where id = ${teacher}`;
}

/** What the second write answers when it starts while the first report is not committed yet. */
async function second(write: Write): Promise<{ answer: unknown; after: Told }> {
  return withSql(async (a) =>
    withSql(async (b) =>
      withSql(async (watch) => {
        const families = await a.begin((tx) => twoFamilies(tx));
        const [sent, release] = [gate(), gate()];
        const pid = await backendPid(b);
        try {
          const one = a.begin(async (tx) => {
            await submitReport(tx, { lesson: families.lesson, of: 0, attendance: 'absent' });
            sent.open();
            await release.wait;
          });
          await sent.wait;
          const two = b.begin((tx) => write(tx, families)).then(() => 'ok', failure);
          expect(await waitsForRow(watch, pid)).toBe(true);
          release.open();
          await one;
          const answer = await two;
          return { answer, after: await a.begin((tx) => toldOf(tx, families)) };
        } finally {
          release.open();
          await dropFamilies(watch, families);
        }
      }),
    ),
  );
}

const DAY = 86_400_000;
const AWAY: Told['children'][0] = ['absent', true];
const open = { status: 'scheduled', children: [AWAY, [null, true]] };

test.describe('at the same moment as the first report', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the second report: both are stored and the lesson follows both', async () => {
    const { answer, after } = await second((tx, { lesson }) =>
      submitReport(tx, { lesson, of: 1, attendance: 'on_time' }),
    );
    expect(answer).toBe('ok');
    expect(after).toEqual({
      status: 'completed',
      pays: '70.00',
      children: [AWAY, ['on_time', true]],
    });
  });

  test('a cancellation and a move: refused, the report stays', async () => {
    for (const to_status of ['cancelled_by_admin', 'rescheduled']) {
      const { answer, after } = await second((tx, families) =>
        changeLesson(tx, families, { to_status, chargeable: false }),
      );
      expect(answer).toBe('P0001 invalid_transition');
      expect(after).toMatchObject(open);
    }
  });

  test('another time: refused, the report stays', async () => {
    const { answer, after } = await second(anotherTime);
    expect(answer).toBe('P0001 stale_time');
    expect(after).toMatchObject(open);
  });

  test('an outcome for everybody: the child of the report keeps what it says', async () => {
    const held = { to_status: 'completed', attendance: 'on_time', chargeable: true };
    const { answer, after } = await second((tx, families) => changeLesson(tx, families, held));
    expect(answer).toBe('ok');
    expect(after).toMatchObject({ status: 'completed', children: [AWAY, ['on_time', true]] });
  });

  test('a cancel out of a leave: refused as decided, the report stays', async () => {
    const { answer, after } = await second(async (tx, families) => {
      const days = { from: Date.now() - DAY, to: Date.now() + DAY };
      const off = await leave(tx, { teacher: families.teacher, ...days });
      await cancelInLeave(tx, families, off);
    });
    expect(answer).toBe('P0001 leave_decided');
    expect(after).toMatchObject(open);
  });
});

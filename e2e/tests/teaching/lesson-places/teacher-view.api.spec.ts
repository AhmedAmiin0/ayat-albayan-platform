import { randomUUID } from 'node:crypto';
import { lessonViewSchema } from '@ab/schedule';
import { expect, test } from '@playwright/test';
import { z } from 'zod';
import { seedFamily, withSql } from '../../../support/core/schedule';
import { USERS } from '../../../support/core/users';
import { apiAs, lessonIn, seedFlowTeacher, tokenOf } from '../../../support/teaching/lesson-flow';
import { outcomeOf, sendReport } from '../../../support/teaching/seat-lessons';

// R-SCH-13 against the real api and database: after the office puts a second family's student on a
// booked lesson, its teacher sees both, and reports on each of them.

const TAG = String(Date.now()).slice(-6);
const DAY = 24 * 60;

const listed = z.array(
  lessonViewSchema.pick({ id: true }).extend({ students: z.array(z.object({ id: z.string() })) }),
);

const windowOf = (lesson: string) =>
  withSql(async (sql) => {
    const [row] = await sql<{ from: Date; to: Date }[]>`
      select starts_at as from, ends_at as to from public.lessons where id = ${lesson}`;
    if (!row) throw new Error('lesson not written');
    return { from: row.from.toISOString(), to: row.to.toISOString() };
  });

test.describe('the teacher of a lesson that got a second student', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));

  test('both are on the lesson and on the report form; the free place stays free', async ({
    request,
  }) => {
    const teacher = await seedFlowTeacher(`place-${TAG}`);
    const family = await seedFamily(`أم ضيف ${TAG}`, [`ضيف ${TAG}`]);
    const [first, [second = '']] = [teacher.studentId, family.studentIds];
    const lesson = await lessonIn(teacher, DAY);
    const window = await windowOf(lesson);

    const admin = apiAs(request, await tokenOf(USERS.admin.email, USERS.admin.password));
    const body = {
      ...{ studentId: second, scope: 'one', counted: false, clientRequestId: randomUUID() },
      seen: {
        ...{ startsAt: window.from, endsAt: window.to, teacherId: teacher.teacherId },
        ...{ ruleId: null, studentIds: [first], lessons: 1 },
      },
    };
    const added = await admin('post', `/lessons/${lesson}/students`, body);
    expect(added.status(), await added.text()).toBe(200);
    const mine = apiAs(request, teacher.token);
    expect((await mine('post', `/lessons/${lesson}/students`, body)).status()).toBe(403);

    const list = await mine(
      'get',
      `/teachers/me/lessons?${new URLSearchParams(window).toString()}`,
    );
    const shown = listed.parse(await list.json());
    const on = shown.filter((l) => l.id === lesson).flatMap((l) => l.students.map((s) => s.id));
    expect(on.sort()).toEqual([first, second].sort());

    await withSql(
      (sql) => sql`update public.lessons set starts_at = now() - interval '10 minutes',
      ends_at = now() + interval '20 minutes' where id = ${lesson}`,
    );
    const running = { token: teacher.token, lesson, first, second };
    await sendReport(request, running, { child: first, attendance: 'on_time' });
    await sendReport(request, running, { child: second, attendance: 'on_time' });
    expect(await outcomeOf(lesson)).toMatchObject({
      status: 'completed',
      children: {
        [first]: { attendance: 'on_time', chargeable: true },
        [second]: { attendance: 'on_time', chargeable: false },
      },
    });
  });
});

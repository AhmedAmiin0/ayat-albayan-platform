import { expect, test, type APIRequestContext } from '@playwright/test';
import { withSql } from '../../../support/core/schedule';
import { apiAs, type FlowTeacher } from '../../../support/teaching/lesson-flow';
import { groupWorld, standIn, type GroupWorld } from '../../../support/teaching/seat-lessons';

// R-GRP-08 and R-GRP-03. A group lesson against the real api and database: its teacher has the
// child in the group only, and the private teacher's papers do not take the group's lessons for
// their own.

const TAG = String(Date.now()).slice(-6);

const statusesFor = async (
  request: APIRequestContext,
  { teacher, child }: { teacher: FlowTeacher; child: string },
) => {
  const call = apiAs(request, teacher.token);
  const status = async (path: string) => (await call('get', path)).status();
  return {
    file: await status(`/teachers/me/students/${child}`),
    attendance: await status(`/teachers/me/students/${child}/attendance`),
    reports: await status(`/students/${child}/reports`),
    recordings: await status(`/students/${child}/recordings`),
  };
};

const monthOf = (lesson: string) =>
  withSql(async (sql) => {
    const [row] = await sql<{ month: string }[]>`
      select to_char(starts_at at time zone 'Africa/Cairo', 'YYYY-MM') as month
      from public.lessons where id = ${lesson}`;
    return row?.month ?? '';
  });

/** The attendance table of the child in the month of this lesson, as this teacher reads it. */
const tableOf = async (
  request: APIRequestContext,
  { teacher, child, lesson }: { teacher: FlowTeacher; child: string; lesson: string },
) => {
  const path = `/teachers/me/students/${child}/attendance?month=${await monthOf(lesson)}`;
  const res = await apiAs(request, teacher.token)('get', path);
  expect(res.status()).toBe(200);
  return res.text();
};

const OPEN = { file: 200, attendance: 200, reports: 200, recordings: 200 };
const SHUT = { file: 404, attendance: 404, reports: 403, recordings: 403 };

test.describe('the teacher of a group and the child’s private papers', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'API only: one run'));
  let world: GroupWorld;
  test.beforeAll(async () => {
    world = await groupWorld(TAG);
  });

  test('the attendance table of the private teacher holds the private lessons only', async ({
    request,
  }) => {
    const { own, child, lessons } = world;
    const text = await tableOf(request, { teacher: own, child, lesson: lessons.imported });
    expect(text).toContain(lessons.imported);
    expect(text).toContain(lessons.onPackage);
    expect(text).not.toContain(lessons.ofGroup);
  });

  test('the report form goes on from the private lessons, not from the group’s report', async ({
    request,
  }) => {
    const { own, lessons } = world;
    const res = await apiAs(request, own.token)('get', `/lessons/${lessons.today}/report-form`);
    expect(res.status()).toBe(200);
    const [entry] = (await res.json()).entries;
    expect(entry.memory.last).toEqual({
      recited: null,
      new: { surah: 2, from: 1, to: 5 },
      revision: { surah: 3, from: 1, to: 5 },
    });
  });

  test('a seat opens nothing to the group’s teacher; one private lesson does', async ({
    request,
  }) => {
    const { own, group, stranger, child, lessons } = world;
    expect(await statusesFor(request, { teacher: own, child })).toEqual(OPEN);
    expect(await statusesFor(request, { teacher: stranger, child })).toEqual(SHUT);
    expect(await statusesFor(request, { teacher: group, child })).toEqual(SHUT);
    const lesson = await standIn(world);
    expect(await statusesFor(request, { teacher: group, child })).toEqual(OPEN);
    const text = await tableOf(request, { teacher: group, child, lesson });
    expect(text).toContain(lesson);
    expect(text).not.toContain(lessons.ofGroup);
  });
});

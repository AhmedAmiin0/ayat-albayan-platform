import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  childRow,
  lessonRow,
  lessonStatuses,
  moment,
  ruleRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// Who is whose teacher: teacher_student_ids (files, reports, schedules), channel_teacher_ids and
// teacher_channel_student_ids (the chat of a child with the teacher).

interface Pair {
  teacher: string;
  child: string;
}

async function scope(tx: Tx, o: Pair) {
  const [row] = await tx<{ file: boolean; channel: boolean; list: boolean }[]>`select
    ${o.child}::uuid in (select public.teacher_student_ids(${o.teacher})) as file,
    ${o.teacher}::uuid in (select public.channel_teacher_ids(${o.child})) as channel,
    ${o.child}::uuid in (select public.teacher_channel_student_ids(${o.teacher})) as list`;
  return row;
}

/** A child with a teacher of its own, and another teacher who holds one lesson of it. */
async function guest(tx: Tx, o: { offset: string; status?: string }) {
  const [teacher, own] = [await teacherRow(tx), await teacherRow(tx)];
  const child = await childRow(tx, { teacher: own });
  const at = await moment(tx, o.offset);
  await lessonRow(tx, { teacher, at, status: o.status ?? 'scheduled', children: [child] });
  return { teacher, child, own };
}

const NOTHING = { file: false, channel: false, list: false };
const FILE_ONLY = { file: true, channel: false, list: false };
const ALL = { file: true, channel: true, list: true };

test.describe('the teacher of a child', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the assigned teacher has the file and the chat without any lesson', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const child = await childRow(tx, { teacher });
      expect(await scope(tx, { teacher, child })).toEqual(ALL);
      expect(await scope(tx, { teacher: await teacherRow(tx), child })).toEqual(NOTHING);
    });
  });

  test('a lesson opens the file for 90 days, the chat from a day before until it ends', async () => {
    await rolledBack(async (tx) => {
      const at = async (offset: string) => scope(tx, await guest(tx, { offset }));
      expect(await at('-90 days -1 second')).toEqual(NOTHING);
      expect(await at('-90 days')).toEqual(FILE_ONLY);
      expect(await at('-45 minutes -1 second')).toEqual(FILE_ONLY);
      expect(await at('-45 minutes')).toEqual(ALL);
      expect(await at('1 day -1 second')).toEqual(ALL);
      expect(await at('1 day')).toEqual(FILE_ONLY);
      expect(await at('300 days')).toEqual(FILE_ONLY);
    });
  });

  test('any lesson opens the file, only an open one opens the chat', async () => {
    await rolledBack(async (tx) => {
      const open = ['confirmed', 'scheduled'];
      const statuses = await lessonStatuses(tx);
      expect(statuses).toEqual(expect.arrayContaining(open));
      for (const status of statuses) {
        const { own, ...pair } = await guest(tx, { offset: '1 hour', status });
        expect(await scope(tx, pair), status).toEqual(open.includes(status) ? ALL : FILE_ONLY);
        expect(await scope(tx, { ...pair, teacher: own }), status).toEqual(ALL);
      }
    });
  });

  test('a trial, a make-up and an instant lesson each open the file and the chat', async () => {
    await rolledBack(async (tx) => {
      const [teacher, own] = [await teacherRow(tx), await teacherRow(tx)];
      const child = await childRow(tx, { teacher: own });
      const children = [child];
      const past = { at: await moment(tx, '-2 days'), status: 'no_show' };
      const missed = await lessonRow(tx, { teacher: own, children, ...past });
      const kinds = [
        { rule: await ruleRow(tx, { teacher, package: 'trial' }) },
        { makeupOf: { lesson: missed, child } },
        { instant: true },
      ];
      const at = await moment(tx, '1 hour');
      for (const kind of kinds) {
        expect(await scope(tx, { teacher, child })).toEqual(NOTHING);
        const lesson = await lessonRow(tx, { teacher, at, children, ...kind });
        expect(await scope(tx, { teacher, child }), Object.keys(kind)[0]).toEqual(ALL);
        await tx`delete from public.lessons where id = ${lesson}`;
      }
    });
  });

  test('the list of chats holds only children past the trial with a teacher', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const seen = async (status: string) =>
        scope(tx, { teacher, child: await childRow(tx, { teacher, status }) });
      for (const status of ['new', 'trial', 'pending_subscription'])
        expect(await seen(status), status).toEqual({ ...ALL, list: false });
      for (const status of ['active', 'pending_renewal', 'expired', 'paused', 'churned'])
        expect(await seen(status), status).toEqual(ALL);
      const alone = await childRow(tx);
      await lessonRow(tx, { teacher, at: await moment(tx, '1 hour'), children: [alone] });
      expect(await scope(tx, { teacher, child: alone })).toEqual({ ...ALL, list: false });
    });
  });

  test('a child of many lessons is named once', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const child = await childRow(tx, { teacher });
      for (const offset of ['-2 days', '1 hour', '3 hours'])
        await lessonRow(tx, { teacher, at: await moment(tx, offset), children: [child] });
      const [row] = await tx<{ file: number; channel: number; list: number }[]>`select
        (select count(*)::int from public.teacher_student_ids(${teacher})) as file,
        (select count(*)::int from public.channel_teacher_ids(${child})) as channel,
        (select count(*)::int from public.teacher_channel_student_ids(${teacher})) as list`;
      expect(row).toEqual({ file: 1, channel: 1, list: 1 });
    });
  });
});

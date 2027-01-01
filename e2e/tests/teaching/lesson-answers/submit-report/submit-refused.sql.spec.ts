import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../../support/core/rls';
import { childRow, teacherRow } from '../../../../support/teaching/lesson-rows';
import {
  callSubmit,
  keepOld,
  reportedLesson,
  submitReport,
  withBoth,
} from '../../../../support/teaching/seat-lessons';
import { outcome } from '../../../../support/teaching/teacher-clash';

// submit_report by itself: every submit it refuses, and with which word. Asked of the text before
// 20261229000870 and of the one of now, with the same answer.

const lessonOfOne = async (tx: Tx) =>
  reportedLesson(tx, { teacher: await teacherRow(tx), children: [await childRow(tx)] });

const setStatus = (tx: Tx, { id }: { id: string }, status: string) =>
  tx`update public.lessons set status = ${status}::text::public.lesson_status where id = ${id}`;

const both = (word: string) => ({ old: `P0001 ${word}`, now: `P0001 ${word}` });

test.describe('submit_report refuses', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a report of a lesson that was cancelled or moved', async () => {
    await rolledBack(async (tx) => {
      await keepOld(tx, 'submit_report');
      for (const status of ['cancelled_by_teacher', 'cancelled_by_admin', 'rescheduled']) {
        const lesson = await lessonOfOne(tx);
        await setStatus(tx, lesson, status);
        const seen = await withBoth(tx, 'submit_report', async (sp, fn) =>
          outcome(sp, (t) => submitReport(t, { lesson, of: 0, attendance: 'on_time' }, fn)),
        );
        expect(seen, status).toEqual(both('lesson_cancelled'));
      }
    });
  });

  test('an outcome for a lesson that got another one since it was read', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOfOne(tx);
      await setStatus(tx, lesson, 'completed');
      await keepOld(tx, 'submit_report');
      const submit = { lesson, of: 0, attendance: 'absent', read: 'scheduled' } as const;
      const seen = await withBoth(tx, 'submit_report', async (sp, fn) =>
        outcome(sp, (t) => submitReport(t, submit, fn)),
      );
      expect(seen).toEqual(both('invalid_transition'));
    });
  });

  test('a report nobody wrote', async () => {
    await rolledBack(async (tx) => {
      await keepOld(tx, 'submit_report');
      const payload = { report_id: randomUUID(), expected_version: 0, actor: null, report: {} };
      const seen = await withBoth(tx, 'submit_report', async (sp, fn) =>
        outcome(sp, (t) => callSubmit(t, payload, fn)),
      );
      expect(seen).toEqual(both('report_not_found'));
    });
  });

  test('a form opened before the last submit, or one that claims a later one', async () => {
    await rolledBack(async (tx) => {
      const lesson = await lessonOfOne(tx);
      await submitReport(tx, { lesson, of: 0, attendance: 'on_time' });
      await keepOld(tx, 'submit_report');
      for (const opened of [0, 2]) {
        const seen = await withBoth(tx, 'submit_report', async (sp, fn) =>
          outcome(sp, (t) => submitReport(t, { lesson, of: 0, attendance: 'absent', opened }, fn)),
        );
        expect(seen, String(opened)).toEqual(both('version_conflict'));
      }
    });
  });
});

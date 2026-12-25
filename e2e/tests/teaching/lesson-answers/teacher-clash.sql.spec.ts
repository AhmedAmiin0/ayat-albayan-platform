import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import {
  lessonRow,
  lessonStatuses,
  moment,
  ruleRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';
import { outcome } from '../../../support/teaching/teacher-clash';

// raise_teacher_clash(slots) by itself: which lessons hold an hour of a teacher.

const CLASH = 'P0001 teacher_clash';

interface Slot {
  teacher: string;
  /** From and to, moved from now(). */
  from: string;
  to: string;
  id?: string;
  reason?: string;
}

async function ask(tx: Tx, ...slots: Slot[]): Promise<string> {
  const rows: Record<string, string | null>[] = [];
  for (const s of slots)
    rows.push({
      id: s.id ?? null,
      teacher_id: s.teacher,
      starts_at: await moment(tx, s.from),
      ends_at: await moment(tx, s.to),
      override_reason: s.reason ?? null,
    });
  return outcome(tx, (sp) => sp`select public.raise_teacher_clash(${sp.json(rows)})`);
}

/** A teacher with one lesson from ten days ahead, 45 minutes long. */
async function busy(tx: Tx, status = 'scheduled') {
  const teacher = await teacherRow(tx);
  const lesson = await lessonRow(tx, { teacher, at: await moment(tx, '10 days'), status });
  return { teacher, lesson };
}

const SAME = { from: '10 days', to: '10 days 45 minutes' };

/** A teacher with an active weekly rule for the hour of SAME, and the writer of its lessons. */
async function weekly(tx: Tx) {
  const teacher = await teacherRow(tx);
  const rule = await ruleRow(tx, { teacher, weeklyAt: await moment(tx, SAME.from) });
  const write = async (day: string, status = 'scheduled') =>
    lessonRow(tx, { teacher, rule, at: await moment(tx, day), status });
  return { teacher, write };
}

test.describe('raise_teacher_clash', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a lesson holds its hour unless it was moved, cancelled or excused', async () => {
    await rolledBack(async (tx) => {
      const holding: string[] = [];
      for (const status of await lessonStatuses(tx)) {
        const { teacher } = await busy(tx, status);
        if ((await ask(tx, { teacher, ...SAME })) === CLASH) holding.push(status);
      }
      expect(holding.sort()).toEqual(['completed', 'confirmed', 'late', 'no_show', 'scheduled']);
    });
  });

  test('one shared second is a clash, back to back is not', async () => {
    await rolledBack(async (tx) => {
      const { teacher } = await busy(tx);
      const at = (from: string, to: string) => ask(tx, { teacher, from, to });
      expect(await at('9 days', '10 days')).toBe('ok');
      expect(await at('9 days', '10 days 1 second')).toBe(CLASH);
      expect(await at('10 days 45 minutes', '10 days 90 minutes')).toBe('ok');
      expect(await at('10 days 44 minutes 59 seconds', '10 days 90 minutes')).toBe(CLASH);
      expect(await at('10 days 10 minutes', '10 days 20 minutes')).toBe(CLASH);
      expect(await at('9 days', '11 days')).toBe(CLASH);
    });
  });

  test('a lesson never clashes with itself, nor with another teacher', async () => {
    await rolledBack(async (tx) => {
      const { teacher, lesson } = await busy(tx);
      expect(await ask(tx, { teacher, id: lesson, ...SAME })).toBe('ok');
      expect(await ask(tx, { teacher: await teacherRow(tx), ...SAME })).toBe('ok');
      await lessonRow(tx, { teacher, at: await moment(tx, '10 days') });
      expect(await ask(tx, { teacher, id: lesson, ...SAME })).toBe(CLASH);
    });
  });

  test('the hours of one list are held against written lessons, never against each other', async () => {
    await rolledBack(async (tx) => {
      const { teacher, lesson } = await busy(tx);
      const free = { teacher, from: '12 days', to: '12 days 45 minutes' };
      expect(await ask(tx, free, free)).toBe('ok');
      const other = await lessonRow(tx, { teacher, at: await moment(tx, '12 days') });
      const swapped = [
        { ...free, id: lesson },
        { teacher, ...SAME, id: other },
      ];
      expect(await ask(tx, ...swapped)).toBe(CLASH);
    });
  });

  test('a written reason lets it through, an empty one does not', async () => {
    await rolledBack(async (tx) => {
      const { teacher } = await busy(tx);
      expect(await ask(tx, { teacher, ...SAME, reason: 'بموافقة الإدارة' })).toBe('ok');
      expect(await ask(tx, { teacher, ...SAME, reason: '' })).toBe(CLASH);
    });
  });

  test('one taken hour refuses the whole list; no hour at all is fine', async () => {
    await rolledBack(async (tx) => {
      const { teacher } = await busy(tx);
      const free = { teacher, from: '12 days', to: '12 days 45 minutes' };
      expect(await ask(tx, free)).toBe('ok');
      expect(await ask(tx, free, { teacher, ...SAME })).toBe(CLASH);
      expect(await ask(tx, free, { teacher, ...SAME, reason: 'بموافقة الإدارة' })).toBe('ok');
      expect(await ask(tx)).toBe('ok');
    });
  });

  // Today's behaviour: a rule is never asked, only the lessons written for it hold its hours.
  test('a weekly rule without a written lesson holds no hour', async () => {
    await rolledBack(async (tx) => {
      const { teacher, write } = await weekly(tx);
      expect(await ask(tx, { teacher, ...SAME })).toBe('ok');
      await write(SAME.from);
      expect(await ask(tx, { teacher, ...SAME })).toBe(CLASH);
    });
  });

  test('the week whose only lesson is cancelled is free, the week before it is not', async () => {
    await rolledBack(async (tx) => {
      for (const status of ['cancelled_by_teacher', 'cancelled_by_admin']) {
        const { teacher, write } = await weekly(tx);
        for (const day of ['3 days', '17 days']) await write(day);
        await write(SAME.from, status);
        expect(await ask(tx, { teacher, ...SAME }), status).toBe('ok');
        const before = { teacher, from: '3 days', to: '3 days 45 minutes' };
        expect(await ask(tx, before), status).toBe(CLASH);
      }
    });
  });
});

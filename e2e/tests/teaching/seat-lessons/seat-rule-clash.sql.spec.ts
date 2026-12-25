import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { lessonRow, teacherRow } from '../../../support/teaching/lesson-rows';
import { seatRule, undone } from '../../../support/teaching/seat-lessons';
import {
  addLesson,
  bookSlot,
  e2eTeacher,
  FAR,
  outcome,
  slotBooking,
} from '../../../support/teaching/teacher-clash';

// R-GRP-06, migration 20261229000830: a group that collects seats holds its hours before its
// lessons are written. FAR is 03:07Z, 06:07 in Riyadh.

const MIN = 60_000;
const DAY = 86_400_000;
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const TAKEN = 'P0001 teacher_clash';

test.describe('the hours of a group without lessons yet', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a private booking over them is refused, beside them or with a reason it is booked', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      await seatRule(tx, { teacher: t.id, time: '06:07' });
      const book = (at: number, reason: string | null = null) =>
        outcome(tx, (sp) => bookSlot(sp, t, slotBooking(t, at, reason)));
      expect(await book(FAR + 30 * MIN)).toBe(TAKEN);
      expect(await book(FAR - 44 * MIN)).toBe(TAKEN);
      expect(await book(FAR, '')).toBe(TAKEN);
      expect(await book(FAR + 45 * MIN)).toBe('ok');
      expect(await book(FAR - 45 * MIN)).toBe('ok');
      expect(await book(FAR, 'حلقة مزدوجة بموافقة الإدارة')).toBe('ok');
    });
  });

  test('another teacher is free at the hour of the group', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const { id } = await seatRule(tx, { teacher: await teacherRow(tx), time: '06:07' });
      const book = (db: Tx) => outcome(db, (sp) => bookSlot(sp, t, slotBooking(t, FAR)));
      expect(await undone(tx, book)).toBe('ok');
      await tx`update public.schedule_rules set teacher_id = ${t.id} where id = ${id}`;
      expect(await book(tx)).toBe(TAKEN);
    });
  });

  test('only on its days, inside its dates and while it is active', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const weekday = new Date(FAR).getUTCDay();
      const rule = {
        teacher: t.id,
        time: '06:07',
        byday: [weekday],
        startsOn: dayOf(FAR),
        endsOn: dayOf(FAR + 7 * DAY),
      };
      const { id } = await seatRule(tx, rule);
      const book = (at: number) => outcome(tx, (sp) => bookSlot(sp, t, slotBooking(t, at)));
      expect(await book(FAR)).toBe(TAKEN);
      expect(await book(FAR + 7 * DAY)).toBe(TAKEN);
      expect(await book(FAR + DAY)).toBe('ok');
      expect(await book(FAR - 7 * DAY)).toBe('ok');
      expect(await book(FAR + 14 * DAY)).toBe('ok');
      await tx`update public.schedule_rules set status = 'ended' where id = ${id}`;
      expect(await book(FAR)).toBe('ok');
    });
  });

  test('a lesson past midnight in the zone of the rule still holds its hour', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const midnight = Math.floor(FAR / DAY) * DAY + 21 * 60 * MIN;
      const weekday = new Date(midnight).getUTCDay();
      await seatRule(tx, { teacher: t.id, time: '23:40', byday: [weekday] });
      expect(await outcome(tx, (sp) => bookSlot(sp, t, slotBooking(t, midnight + 10 * MIN)))).toBe(
        TAKEN,
      );
    });
  });

  test('once its lessons are written they alone say which hours are taken', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const { id: rule } = await seatRule(tx, { teacher: t.id, time: '06:07' });
      await lessonRow(tx, { rule, teacher: t.id, at: new Date(FAR).toISOString() });
      expect(await outcome(tx, (sp) => addLesson(sp, t, { at: FAR + 10 * MIN }))).toBe(TAKEN);
      expect(await outcome(tx, (sp) => addLesson(sp, t, { at: FAR + DAY }))).toBe('ok');
    });
  });

  test('a lesson moved in from another group is not one of its own', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const { id: rule } = await seatRule(tx, { teacher: t.id, time: '06:07' });
      const at = (ms: number) => new Date(ms).toISOString();
      const from = await lessonRow(tx, { teacher: t.id, at: at(FAR), status: 'rescheduled' });
      const moved = await lessonRow(tx, { rule, teacher: t.id, at: at(FAR + DAY) });
      const next = (db: Tx) => outcome(db, (sp) => addLesson(sp, t, { at: FAR + 3 * DAY }));
      expect(await undone(tx, next)).toBe('ok');
      await tx`update public.lessons set rescheduled_from_id = ${from} where id = ${moved}`;
      expect(await next(tx)).toBe(TAKEN);
    });
  });

  test('the lessons of a group clash with another group, not with their own rule', async () => {
    await rolledBack(async (tx) => {
      const t = await e2eTeacher(tx);
      const { id } = await seatRule(tx, { teacher: t.id, time: '06:07' });
      const clash = async (rule: string | null) => {
        const slot = {
          teacher_id: t.id,
          rule_id: rule,
          starts_at: new Date(FAR).toISOString(),
          ends_at: new Date(FAR + 45 * MIN).toISOString(),
          override_reason: null,
        };
        const [row] = await tx<
          { taken: boolean }[]
        >`select public.unwritten_rule_clash(${tx.json([slot])}) as taken`;
        return row?.taken;
      };
      expect(await clash(null)).toBe(true);
      expect(await clash(id)).toBe(false);
      const { id: other } = await seatRule(tx, { teacher: t.id, time: '06:30' });
      expect(await clash(id)).toBe(true);
      expect(await clash(other)).toBe(true);
      await tx`update public.schedule_rules set status = 'ended' where id = ${other}`;
      expect(await clash(id)).toBe(false);
    });
  });
});

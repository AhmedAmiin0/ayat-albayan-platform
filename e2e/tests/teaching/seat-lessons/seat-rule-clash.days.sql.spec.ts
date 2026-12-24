import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { type SeatRuleInput, seatRule } from '../../../support/teaching/seat-lessons';
import {
  bookSlot,
  e2eTeacher,
  FAR,
  outcome,
  slotBooking,
} from '../../../support/teaching/teacher-clash';

// Migration 20261230000140: the days around the slot, in the zone of the rule. Riyadh is three
// hours ahead of UTC, New York four or five behind.

const MIN = 60_000;
const DAY = 86_400_000;
const TAKEN = 'P0001 teacher_clash';
/** 21:00Z, midnight in Riyadh; the day that begins there. */
const MIDNIGHT = Math.floor(FAR / DAY) * DAY + 21 * 60 * MIN;
const NEXT_DAY = (new Date(MIDNIGHT).getUTCDay() + 1) % 7;

const clockIn = (tz: string, at: number) =>
  new Date(at).toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' });

/** What a private booking at each of these instants answers beside this rule. */
async function bookingsBeside(tx: Tx, rule: Omit<SeatRuleInput, 'teacher'>, slots: number[]) {
  const t = await e2eTeacher(tx);
  const { id } = await seatRule(tx, { teacher: t.id, ...rule });
  const book = async () => {
    const answers: string[] = [];
    for (const at of slots)
      answers.push(await outcome(tx, (sp) => bookSlot(sp, t, slotBooking(t, at))));
    return answers;
  };
  return { id, book };
}

test.describe('the days a group without lessons holds', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a booking that runs past midnight meets the group of the next day', async () => {
    await rolledBack(async (tx) => {
      const rule = { time: '00:05', byday: [NEXT_DAY] };
      const slots = [MIDNIGHT - 20 * MIN, MIDNIGHT - 40 * MIN, MIDNIGHT - DAY - 20 * MIN];
      const { book } = await bookingsBeside(tx, rule, slots);
      expect(await book()).toEqual([TAKEN, 'ok', 'ok']);
    });
  });

  test('the hour is the one of the zone of the rule', async () => {
    await rolledBack(async (tx) => {
      const tz = 'America/New_York';
      const rule = { tz, time: clockIn(tz, FAR) };
      const slots = [FAR, FAR + 45 * MIN, FAR + 7 * 60 * MIN];
      const { book } = await bookingsBeside(tx, rule, slots);
      expect(await book()).toEqual([TAKEN, 'ok', 'ok']);
    });
  });

  test('a paused group holds nothing', async () => {
    await rolledBack(async (tx) => {
      const rule = { time: clockIn('Asia/Riyadh', FAR) };
      const { id, book } = await bookingsBeside(tx, rule, [FAR]);
      expect(await book()).toEqual([TAKEN]);
      await tx`update public.schedule_rules set status = 'paused' where id = ${id}`;
      expect(await book()).toEqual(['ok']);
    });
  });
});

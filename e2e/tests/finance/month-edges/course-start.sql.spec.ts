import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { LONG_AGO, RIYADH } from '../../../support/finance/month-edges';
import { code } from '../../../support/sales/assistant';
import { moves, riyadhDay, startsOn } from '../../../support/teaching/course-start-back';
import {
  childRow,
  dayAt,
  lessonRow,
  packageRow,
  ruleRow,
  teacherRow,
} from '../../../support/teaching/lesson-rows';

// move_course_start by itself: when a package may begin earlier. That it happens inside a booking
// is in teaching/course-start-back.sql.spec.ts. Zones with a fixed offset, so no season moves them.

const EAST = 'Pacific/Kiritimati';
const WEST = 'Pacific/Pago_Pago';
/** One hour behind Riyadh, all year. */
const BEHIND = 'Africa/Johannesburg';

interface Move {
  sub: string;
  to: string;
  from?: string;
  tz?: string;
}

const move = (tx: Tx, { sub, to, from, tz = RIYADH }: Move) =>
  code(tx, async () => {
    const start = from ?? (await startsOn(tx, sub));
    const wanted = { subscription_id: sub, from: start, to, tz, cause: 'booking' };
    await tx`select public.move_course_start(${tx.json(wanted)}, null)`;
  });

/** A package that begins in 10 days and was written down long ago. */
async function later(tx: Tx, tz = RIYADH) {
  const child = await childRow(tx, { tz });
  const sub = await packageRow(tx, { child, total: 8, startsIn: 10 });
  await tx`update public.subscriptions set created_at = ${LONG_AGO} where id = ${sub}`;
  return { child, sub };
}

const dayIn = async (tx: Tx, tz: string): Promise<string> => {
  const [row] = await tx<{ d: string }[]>`select (now() at time zone ${tz}::text)::date::text as d`;
  return row?.d ?? '';
};

test.describe('a package that begins earlier', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('today is the day of the zone it is asked with', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await later(tx);
      const to = await dayIn(tx, WEST);
      expect(await move(tx, { sub, to, tz: EAST })).toBe('starts_before_subscription');
      expect(await move(tx, { sub, to, tz: WEST })).toBe('ok');
      expect(await startsOn(tx, sub)).toBe(to);
    });
  });

  test('never before the day it was written down in Riyadh', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await later(tx);
      const to = await riyadhDay(tx, 4);
      const written = (day: number, time: string) =>
        dayAt(tx, { day, time }).then(
          (at) => tx`update public.subscriptions set created_at = ${at}::text::timestamptz
            where id = ${sub}`,
        );
      await written(5, '00:00');
      expect(await move(tx, { sub, to })).toBe('starts_before_subscription');
      await written(4, '23:59:59');
      expect(await move(tx, { sub, to })).toBe('ok');
    });
  });

  test('a lesson held in between stops it, by the day on the clock of the child', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const answer = async (day: number, time: string) => {
        const { child, sub } = await later(tx, BEHIND);
        const at = await dayAt(tx, { day, time, tz: RIYADH });
        await lessonRow(tx, { teacher, at, status: 'completed', children: [child] });
        return move(tx, { sub, to: await riyadhDay(tx, 5) });
      };
      expect(await answer(5, '00:30')).toBe('ok');
      expect(await answer(5, '01:00')).toBe('starts_before_subscription');
      expect(await answer(10, '00:30')).toBe('starts_before_subscription');
    });
  });

  test('a trial, a make-up, an instant or a free lesson does not stop it', async () => {
    await rolledBack(async (tx) => {
      const teacher = await teacherRow(tx);
      const trial = await ruleRow(tx, { teacher, package: 'trial' });
      const at = await dayAt(tx, { day: 7, time: '17:00' });
      const status = 'completed';
      const answer = async (more: (child: string) => Promise<object>) => {
        const { child, sub } = await later(tx);
        const own = { teacher, at, status, children: [child], ...(await more(child)) };
        const lesson = await lessonRow(tx, own);
        return { lesson, sub, moved: () => riyadhDay(tx, 5).then((to) => move(tx, { sub, to })) };
      };
      const plain = await answer(async () => ({}));
      expect(await plain.moved()).toBe('starts_before_subscription');
      await tx`update public.lesson_students set chargeable = false
        where lesson_id = ${plain.lesson}`;
      expect(await plain.moved()).toBe('ok');
      expect(await (await answer(async () => ({ rule: trial }))).moved()).toBe('ok');
      expect(await (await answer(async () => ({ instant: true }))).moved()).toBe('ok');
      const makeup = await answer(async (child) => {
        const missed = await dayAt(tx, { day: -20, time: '17:00' });
        const lesson = await lessonRow(tx, { teacher, at: missed, children: [child] });
        return { makeupOf: { lesson, child } };
      });
      expect(await makeup.moved()).toBe('ok');
    });
  });

  test('refused: another start meanwhile, a cancelled or unknown package, a part missing', async () => {
    await rolledBack(async (tx) => {
      const to = await riyadhDay(tx, 5);
      const from = await riyadhDay(tx, 9);
      const { child, sub } = await later(tx);
      expect(await move(tx, { sub, to, from })).toBe('start_date_changed');
      expect(await move(tx, { sub: randomUUID(), to, from })).toBe('start_date_changed');
      const gone = { status: 'cancelled', cancelKind: 'stopped', usedAtStop: 0 } as const;
      const stopped = await packageRow(tx, { child, total: 8, startsIn: 10, ...gone });
      expect(await move(tx, { sub: stopped, to })).toBe('start_date_changed');
      const part = { subscription_id: sub, from, to };
      const ask = () => tx`select public.move_course_start(${tx.json(part)}, null)`;
      expect(await code(tx, ask)).toBe('22023');
    });
  });

  test('a package that begins that day already, or before it, stays as it is', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await later(tx);
      const start = await startsOn(tx, sub);
      for (const day of [10, 12])
        expect(await move(tx, { sub, to: await riyadhDay(tx, day) })).toBe('ok');
      expect([await startsOn(tx, sub), await moves(tx, sub)]).toEqual([start, []]);
    });
  });
});

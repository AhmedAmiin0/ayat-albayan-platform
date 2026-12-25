import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../../support/core/rls';
import { code, one } from '../../../support/sales/assistant';
import { moves, riyadhDay, startsOn } from '../../../support/teaching/course-start-back';
import { BEHIND, later, move } from '../../../support/teaching/course-start-move';
import { dayAt, packageRow } from '../../../support/teaching/lesson-rows';

// move_course_start by itself: when a package may begin earlier. That it happens inside a booking
// is in teaching/course-start-back.sql.spec.ts. Zones with a fixed offset, so no season moves them.

const EAST = 'Pacific/Kiritimati';
const WEST = 'Pacific/Pago_Pago';

const dayIn = async (tx: Tx, tz: string): Promise<string> =>
  one(await tx<{ d: string }[]>`select (now() at time zone ${tz}::text)::date::text as d`).d;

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

  test('never before the day it was written down in Riyadh, whatever zone asks', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await later(tx, BEHIND);
      const to = await riyadhDay(tx, 4);
      const written = (day: number, time: string) =>
        dayAt(tx, { day, time }).then(
          (at) => tx`update public.subscriptions set created_at = ${at}::text::timestamptz
            where id = ${sub}`,
        );
      await written(5, '00:00');
      expect(await move(tx, { sub, to, tz: BEHIND })).toBe('starts_before_subscription');
      await written(4, '23:59:59');
      expect(await move(tx, { sub, to, tz: BEHIND })).toBe('ok');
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

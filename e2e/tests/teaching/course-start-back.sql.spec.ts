import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { code } from '../../support/sales/assistant';
import {
  book, change, course, dropRace, held, moveCourse, moves, raceCourse, riyadhDay, startsOn,
  tied,
} from '../../support/teaching/course-start-back';
import { failure, gate, waitForLock } from '../../support/teaching/teacher-clash';

// Migration 20261219000700 (docs/75 call 1): a first lesson before the package's start moves it
// back inside create_booking / change_course, so a refusal later in the same write moves nothing.

test.describe('the package start moves back with the booking', () => {
  test.beforeEach(() => test.skip(test.info().project.name !== 'desktop', 'database only: one run'));

  test('create_booking: starts_on becomes the first lesson’s day, one audit row with its cause', async () => {
    await rolledBack(async (tx) => {
      const c = await course(tx, 'csb-move', '+966500000941');
      const [from, to] = [await riyadhDay(tx, 10), await riyadhDay(tx, 3)];
      const payload = tied({ course: c, day: to, back: { from, to } });
      await book(tx, payload, c.actor);
      expect(await startsOn(tx, c.sub)).toBe(to);
      const requested = { client_request_id: payload.rule.client_request_id };
      const after = { starts_on: to, cause: 'booking', ...requested };
      expect(await moves(tx, c.sub)).toEqual([{ before: { starts_on: from }, after }]);
    });
  });

  test('teacher_clash after the move: the start and the audit stay as they were', async () => {
    await rolledBack(async (tx) => {
      const c = await course(tx, 'csb-clash', '+966500000942');
      const [from, to] = [await riyadhDay(tx, 10), await riyadhDay(tx, 3)];
      await book(tx, tied({ course: c, day: to, untied: true }), c.actor);
      const clash = () => book(tx, tied({ course: c, day: to, back: { from, to } }), c.actor);
      expect(await code(tx, clash)).toBe('teacher_clash');
      expect([await startsOn(tx, c.sub), await moves(tx, c.sub)]).toEqual([from, []]);
    });
  });

  test('refused: a start moved meanwhile, a passed day, a lesson used or held in [to, from)', async () => {
    await rolledBack(async (tx) => {
      const c = await course(tx, 'csb-refuse', '+966500000943');
      const from = await riyadhDay(tx, 10);
      const [today, yesterday] = [await riyadhDay(tx, 0), await riyadhDay(tx, -1)];
      const back = (to: string, at = from) => () =>
        book(tx, tied({ course: c, day: to, back: { from: at, to } }), c.actor);
      expect(await code(tx, back(today, await riyadhDay(tx, 9)))).toBe('start_date_changed');
      expect(await code(tx, back(yesterday))).toBe('starts_before_subscription');
      await held(tx, c, 0);
      expect(await code(tx, back(today))).toBe('starts_before_subscription');
      await tx`delete from public.lessons where teacher_id = ${c.teacher}`;
      await held(tx, c, 11);
      expect(await code(tx, back(today))).toBe('starts_before_subscription');
      expect([await startsOn(tx, c.sub), await moves(tx, c.sub)]).toEqual([from, []]);
    });
  });

  test('change_course moves it to the new first lesson; a mismatch after the move rolls back', async () => {
    await rolledBack(async (tx) => {
      const c = await course(tx, 'csb-change', '+966500000944');
      const from = await riyadhDay(tx, 10);
      const rule = await book(tx, tied({ course: c, day: await riyadhDay(tx, 12) }), c.actor);
      const [to, ended] = [await riyadhDay(tx, 4), await riyadhDay(tx, 3)];
      const p = moveCourse({ course: c, rule, day: to, ended, back: { from, to } });
      const foreign = (r: (typeof p.new_rules)[number]) =>
        ({ ...r, subscription_id: randomUUID() });
      const other = { ...p, new_rules: p.new_rules.map(foreign) };
      expect(await code(tx, () => change(tx, other))).toBe('course_mismatch');
      expect([await startsOn(tx, c.sub), await moves(tx, c.sub)]).toEqual([from, []]);
      await change(tx, p);
      expect(await startsOn(tx, c.sub)).toBe(to);
      const requested = { client_request_id: p.client_request_id };
      const after = { starts_on: to, cause: 'course_change', ...requested };
      expect(await moves(tx, c.sub)).toEqual([{ before: { starts_on: from }, after }]);
    });
  });

  test('two bookings of one package race: the loser gets course_exists, its start never lands', async () => {
    await withSql(async (a) => withSql(async (b) => withSql(async (watch) => {
      const c = await raceCourse(a);
      const [me] = await b<{ pid: number }[]>`select pg_backend_pid() as pid`;
      const from = await riyadhDay(a, 320);
      const [near, nearer] = [await riyadhDay(a, 310), await riyadhDay(a, 305)];
      const booked = gate();
      const release = gate();
      try {
        const first = a.begin(async (tx) => {
          await book(tx, tied({ course: c, day: near, back: { from, to: near } }), c.actor);
          booked.open();
          await release.wait;
        });
        await booked.wait;
        const loser = tied({ course: c, day: nearer, back: { from, to: nearer } });
        const second = b.begin((tx) => book(tx, loser, c.actor)).then(() => 'ok', failure);
        await waitForLock(watch, me?.pid ?? 0);
        release.open();
        await first;
        expect(await second).toBe('P0001 course_exists');
        expect(await startsOn(a, c.sub)).toBe(near);
      } finally {
        await dropRace(a, c);
      }
    })));
  });
});

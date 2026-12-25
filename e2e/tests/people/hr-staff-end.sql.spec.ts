import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { ownStaff, refusal } from '../../support/people/hr';
import { asApi, contract } from '../../support/people/hr-records';

// The end of somebody's work and taking it back (staff_end_work, staff_undo_end, docs/81-hr.md §6).
// Rolled back.

interface Read {
  member: string;
  /** The version that was read. */
  version: number;
}
interface End extends Read {
  day: string;
}

const endWork = (tx: Tx, { member, version, day }: End): Promise<boolean | undefined> =>
  asApi(tx, async () => {
    const [row] = await tx<{ done: boolean }[]>`select
      public.staff_end_work(${member}, ${version}, ${day}, 'resigned') as done`;
    return row?.done;
  });

const undo = (tx: Tx, { member, version }: Read): Promise<boolean | undefined> =>
  asApi(tx, async () => {
    const [row] = await tx<{ done: boolean }[]>`select
      public.staff_undo_end(${member}, ${version}) as done`;
    return row?.done;
  });

const lastDay = async (tx: Tx, id: string): Promise<string | null | undefined> => {
  const [row] = await tx<{ day: string | null }[]>`select until_day::text as day
    from public.staff_contracts where id = ${id}`;
  return row?.day;
};

/** Ended while the contract was open, which the office then made fixed: it needs its last day. */
const madeFixed = async (tx: Tx, name: string) => {
  const member = await ownStaff(tx, name);
  const id = await contract(tx, { member, from: '2026-01-01' });
  await endWork(tx, { member, version: 1, day: '2026-06-30' });
  await tx`update public.staff_contracts set kind = 'fixed' where id = ${id}`;
  return { member, id };
};

const personOf = async (tx: Tx, id: string) => {
  const [row] = await tx<{ day: string | null; kind: string | null; version: number }[]>`
    select ended_on::text as day, end_kind as kind, version
    from public.staff_members where id = ${id}`;
  return row;
};

test.describe('the end of work', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('closes the contract that runs over the last day, and gives it back', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'تنتهي وتعود');
      const past = await contract(tx, { member, from: '2025-01-01', until: '2025-12-31' });
      const running = await contract(tx, { member, from: '2026-01-01', until: '2026-12-31' });
      expect(await endWork(tx, { member, version: 1, day: '2026-06-30' })).toBe(true);
      expect(await personOf(tx, member)).toEqual({
        day: '2026-06-30',
        kind: 'resigned',
        version: 2,
      });
      expect([await lastDay(tx, past), await lastDay(tx, running)]).toEqual([
        '2025-12-31',
        '2026-06-30',
      ]);
      expect(await undo(tx, { member, version: 2 })).toBe(true);
      expect(await personOf(tx, member)).toEqual({ day: null, kind: null, version: 3 });
      expect(await lastDay(tx, running)).toBe('2026-12-31');
      expect(await undo(tx, { member, version: 3 })).toBe(false);
    });
  });

  test('refuses an old version and a day before the first one, and changes nothing', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'نسخة قديمة');
      await tx`update public.staff_members set started_on = '2026-01-04' where id = ${member}`;
      const open = await contract(tx, { member, from: '2026-01-04' });
      expect(await endWork(tx, { member, version: 9, day: '2026-06-30' })).toBe(false);
      const early = () => tx`select public.staff_end_work(${member}, 1, '2026-01-03', 'resigned')`;
      expect(await refusal(tx, early)).toBe('staff_members_days_check');
      expect(await personOf(tx, member)).toEqual({ day: null, kind: null, version: 1 });
      expect(await lastDay(tx, open)).toBeNull();
    });
  });

  test('another last day starts from the contract as it was, and only who read it undoes it', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'يوم آخر');
      const open = await contract(tx, { member, from: '2026-01-01' });
      await endWork(tx, { member, version: 1, day: '2026-06-30' });
      expect(await endWork(tx, { member, version: 2, day: '2026-07-31' })).toBe(true);
      expect(await undo(tx, { member, version: 2 })).toBe(false);
      expect(await lastDay(tx, open)).toBe('2026-07-31');
      expect(await personOf(tx, member)).toMatchObject({ day: '2026-07-31', version: 3 });
      await undo(tx, { member, version: 3 });
      expect(await lastDay(tx, open)).toBeNull();
    });
  });

  test('a contract changed since, or followed by another one, stays as it is', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'عادت بعقد جديد');
      const first = await contract(tx, { member, from: '2026-01-01' });
      await endWork(tx, { member, version: 1, day: '2026-06-30' });
      await contract(tx, { member, from: '2026-09-01' });
      await undo(tx, { member, version: 2 });
      expect(await lastDay(tx, first)).toBe('2026-06-30');

      const edited = await ownStaff(tx, 'عقد مصحح');
      const fixed = await contract(tx, { member: edited, from: '2026-01-01' });
      await endWork(tx, { member: edited, version: 1, day: '2026-06-30' });
      await tx`update public.staff_contracts set until_day = '2026-05-31' where id = ${fixed}`;
      await undo(tx, { member: edited, version: 2 });
      expect(await lastDay(tx, fixed)).toBe('2026-05-31');
    });
  });

  test('an open contract made fixed since keeps the day it needs when the end is undone', async () => {
    await rolledBack(async (tx) => {
      const { member, id } = await madeFixed(tx, 'صار لمدة محددة');
      expect(await undo(tx, { member, version: 2 })).toBe(true);
      expect(await personOf(tx, member)).toEqual({ day: null, kind: null, version: 3 });
      expect(await lastDay(tx, id)).toBe('2026-06-30');
    });
  });

  test('it keeps that day under a later end, and closes earlier under an earlier one', async () => {
    await rolledBack(async (tx) => {
      const { member, id } = await madeFixed(tx, 'صار لمدة محددة');
      expect(await endWork(tx, { member, version: 2, day: '2026-07-31' })).toBe(true);
      expect(await lastDay(tx, id)).toBe('2026-06-30');
      expect(await endWork(tx, { member, version: 3, day: '2026-05-31' })).toBe(true);
      expect(await lastDay(tx, id)).toBe('2026-05-31');
      await undo(tx, { member, version: 4 });
      expect(await lastDay(tx, id)).toBe('2026-06-30');
    });
  });
});

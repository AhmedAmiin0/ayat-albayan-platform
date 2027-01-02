import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import {
  closeAs,
  countLessons,
  heldPackage,
  note,
  noteOf,
  rerunMigration,
} from '../../support/finance/package-renewals';
import type { PackageCase } from '../../support/finance/package-renewals.types';

// Migration package_renewals: one row per finished package, which note_finished_packages writes.

const LEFT_OUT: { title: string; asked: PackageCase }[] = [
  { title: 'one that costs nothing', asked: { price: 0 } },
  { title: 'a trial', asked: { status: 'trial' } },
  {
    title: 'one that was stopped',
    asked: { status: 'cancelled', cancelKind: 'stopped', usedAtStop: 2 },
  },
  { title: 'one with a lesson left', asked: { total: 3 } },
];

/** The queued message of the older renewal notice, every column of it. */
const OLD_KEY = 'renewal_due:00000000-0000-4000-8000-0000000000e2';
const oldMessage = (tx: Tx) =>
  tx<{ row: string }[]>`select m::text as row from public.messages m where dedup_key = ${OLD_KEY}`;

test.describe('finished packages are noted once (migration package_renewals)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a package at 0 left gets one waiting row, and a second call adds none', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await heldPackage(tx);
      expect(await note(tx, true)).toBeGreaterThanOrEqual(1);
      const first = await noteOf(tx, sub);
      expect(first).toMatchObject({ state: 'waiting', why: null });
      await note(tx, true);
      expect(await noteOf(tx, sub)).toEqual(first);
    });
  });

  test('with the rule off it is closed at once, and a later on does not reach back', async () => {
    await rolledBack(async (tx) => {
      const { sub } = await heldPackage(tx);
      await note(tx, false);
      const closed = await noteOf(tx, sub);
      expect(closed).toMatchObject({ state: 'closed', why: 'off' });
      await note(tx, true);
      expect(await noteOf(tx, sub)).toEqual(closed);
    });
  });

  for (const { title, heldFrom, left } of [
    { title: 'two days ago', heldFrom: -4, left: { state: 'waiting', why: null } },
    { title: 'four days ago', heldFrom: -6, left: { state: 'closed', why: 'before_start' } },
    { title: 'weeks ago', heldFrom: -20, left: { state: 'closed', why: 'before_start' } },
  ]) {
    test(`with the rule on, a package whose last lesson was ${title}: ${left.state}`, async () => {
      await rolledBack(async (tx) => {
        const { sub } = await heldPackage(tx, { heldFrom });
        await note(tx, true);
        expect(await noteOf(tx, sub)).toMatchObject(left);
      });
    });
  }

  for (const { title, asked } of LEFT_OUT) {
    test(`not noted: ${title}`, async () => {
      await rolledBack(async (tx) => {
        const { sub } = await heldPackage(tx, asked);
        await note(tx, true);
        expect(await noteOf(tx, sub)).toBeNull();
      });
    });
  }

  test('a queued message of the older renewal notice stays as it is, to the byte', async () => {
    await rolledBack(async (tx) => {
      await heldPackage(tx);
      await tx`insert into public.messages
          (direction, phone_e164, template_key, template_params, status, dedup_key)
        values ('outbound', '+966500001301', 'renewal_due', ${tx.json({ 1: 'طالب', 2: 'الباقة' })},
          'queued', ${OLD_KEY})`;
      const before = await oldMessage(tx);
      expect(before).toHaveLength(1);
      await note(tx, true);
      await note(tx, false);
      await rerunMigration(tx);
      expect(await oldMessage(tx)).toEqual(before);
    });
  });
});

test.describe('a finished package gets a lesson back (migration package_renewals)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const why of ['off', 'before_start']) {
    test(`closed as ${why}: the row goes, and its real end counts as new`, async () => {
      await rolledBack(async (tx) => {
        const { child, sub } = await heldPackage(tx);
        await note(tx, false);
        await closeAs(tx, { sub, why });
        await countLessons(tx, { child, counted: false });
        await note(tx, true);
        expect(await noteOf(tx, sub)).toBeNull();
        await countLessons(tx, { child, counted: true });
        await note(tx, true);
        expect(await noteOf(tx, sub)).toMatchObject({ state: 'waiting', why: null });
      });
    });
  }

  test('an old outcome is taken back and recorded again: still nobody is written to', async () => {
    await rolledBack(async (tx) => {
      const { child, sub } = await heldPackage(tx, { heldFrom: -20 });
      await rerunMigration(tx);
      await countLessons(tx, { child, counted: false });
      await note(tx, true);
      await countLessons(tx, { child, counted: true });
      await note(tx, true);
      expect(await noteOf(tx, sub)).toMatchObject({ state: 'closed', why: 'before_start' });
    });
  });

  test('closed for another reason: the row stays, so nobody is written to twice', async () => {
    await rolledBack(async (tx) => {
      const { child, sub } = await heldPackage(tx);
      await note(tx, true);
      await closeAs(tx, { sub, why: 'paid' });
      const closed = await noteOf(tx, sub);
      await countLessons(tx, { child, counted: false });
      await note(tx, true);
      await countLessons(tx, { child, counted: true });
      await note(tx, true);
      expect(await noteOf(tx, sub)).toEqual(closed);
    });
  });
});

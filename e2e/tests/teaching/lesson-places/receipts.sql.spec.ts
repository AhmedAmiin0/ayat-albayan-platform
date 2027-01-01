import { expect, test } from '@playwright/test';
import { rolledBack } from '../../../support/core/rls';
import { childRow, siblingRow } from '../../../support/teaching/lesson-rows';
import {
  leaveRest,
  place,
  receiptFamily,
  receiptOf,
  sharedWorld,
} from '../../../support/teaching/lesson-places';

// A receipt without a family belongs to every family on its rule (20261211000100), so it gets the
// name of the one that was there before another joins (migration 20261230000110).

test.describe('the transfer receipt of a course another family joins', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('stays with the first family, also after the added one has left', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const receipt = await receiptOf(tx, w, 'first');
      await place(tx, w, { scope: 'remaining' });
      expect(await receiptFamily(tx, receipt)).toEqual([w.first]);
      await place(tx, w, leaveRest());
      expect(await receiptFamily(tx, receipt)).toEqual([w.first]);
    });
  });

  test('is left as it is for this lesson only, and for a brother or sister', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      const receipt = await receiptOf(tx, w, 'same');
      await place(tx, w);
      const student = await siblingRow(tx, w.first);
      await place(tx, w, { student, scope: 'remaining' });
      expect(await receiptFamily(tx, receipt)).toBeNull();
    });
  });

  test('of two families, one with a receipt of its own: the other gets its name', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const [receipt, own] = [await receiptOf(tx, w, 'first'), await receiptOf(tx, w, 'own')];
      await tx`update public.invoices set guardian_id = (
        select guardian_id from public.students where id = ${w.added}) where id = ${own}`;
      await place(tx, w, { student: await childRow(tx), scope: 'remaining' });
      expect(await receiptFamily(tx, receipt)).toEqual([w.first]);
      expect(await receiptFamily(tx, own)).toEqual([w.added]);
    });
  });

  test('is never given to one of two families that were there', async () => {
    await rolledBack(async (tx) => {
      const w = await sharedWorld(tx);
      await place(tx, w, { scope: 'remaining' });
      const receipt = await receiptOf(tx, w, 'two');
      await place(tx, w, { student: await childRow(tx), scope: 'remaining' });
      expect(await receiptFamily(tx, receipt)).toBeNull();
    });
  });
});

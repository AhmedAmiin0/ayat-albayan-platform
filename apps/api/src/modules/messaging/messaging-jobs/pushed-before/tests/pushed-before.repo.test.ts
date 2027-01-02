import { expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PushedBeforeRepo } from '@/modules/messaging/messaging-jobs/pushed-before';

it('which of these notices are in the bell already; none asks nothing', async () => {
  const { db, argsOf, trips } = fakeDb({ push_notifications: [{ data: [{ dedup_key: 'k1' }] }] });
  const repo = new PushedBeforeRepo(db);
  expect(await repo.told([])).toEqual(new Set());
  expect(trips).toEqual([]);
  expect(await repo.told(['k1', 'k2'])).toEqual(new Set(['k1']));
  expect(argsOf('push_notifications', 'in')).toEqual(['dedup_key', ['k1', 'k2']]);
});

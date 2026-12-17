import { describe, expect, it } from 'vitest';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { PackagesService } from '@/modules/finance/subscriptions/money/packages.service';
import { fakeDb } from '@/common/db/testing/fake-db';
import { teacherListFilter } from '@/modules/messaging/inbox/threads/threads.list';
import { readerOf } from '@/common/settings/settings.fakes';
import { InboxSettings } from '@/modules/messaging/inbox/inbox.settings';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';

// The academy's own numbers leave the list in SQL, so total and pages agree. Example numbers.
const OWN = ['+966500000009', '+966500000008'];
const page = { page: 1, pageSize: 25 };
const queriesOn = (db: ReturnType<typeof fakeDb>['db']) =>
  new ThreadsRepo(db, {} as PackagesService, {} as BalanceRepo, readerOf(InboxSettings));

describe('ThreadsQueries.list — hide', () => {
  it('one exact not-in on phone_e164 (v_threads and a chat list alike)', async () => {
    for (const [table, f] of [['v_threads', { ...page, hide: OWN }], ['v_list_threads', { ...page, hide: OWN, list: 'l1' }]] as const) {
      const { db, argsOf } = fakeDb({ [table]: [{ data: [], count: 0 }] });
      await queriesOn(db).list(f);
      expect(argsOf(table, 'not')).toEqual(['phone_e164', 'in', '("+966500000009","+966500000008")']);
    }
  });

  it('nothing to hide: no filter at all', async () => {
    const { db, calls } = fakeDb({ v_threads: [{ data: [], count: 0 }] });
    await queriesOn(db).list({ ...page, hide: [] });
    expect(calls.some((c) => c.method === 'not')).toBe(false);
  });

  it('teacher mode keeps hiding them', () => {
    expect(teacherListFilter({ ...page, hide: OWN }, ['+966501234567'])).toMatchObject({ hide: OWN, phones: ['+966501234567'] });
  });
});

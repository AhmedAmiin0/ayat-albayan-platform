import { describe, expect, it } from 'vitest';
import type { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';
import type { PackagesService } from '@/modules/finance/subscriptions/money/packages.service';
import { fakeDb } from '@/common/db/testing/fake-db';
import { teacherListFilter } from '@/modules/messaging/inbox/threads/threads.list';
import { readerOf } from '@/common/settings/settings.fakes';
import { InboxSettings } from '@/modules/messaging/inbox/inbox.settings';
import { ThreadsRepo } from '@/modules/messaging/inbox/threads/threads.repo';

const V = 'v_threads';
const queriesOn = (db: ReturnType<typeof fakeDb>['db']) =>
  new ThreadsRepo(db, {} as PackagesService, {} as BalanceRepo, readerOf(InboxSettings));

describe('ThreadsQueries.list order and filters', () => {
  const page = { page: 2, pageSize: 10 };

  it('no sort: newest message first, then the phone so ties keep their page', async () => {
    const { db, calls } = fakeDb({ [V]: [{ data: [], count: 0 }] });
    await queriesOn(db).list(page);
    expect(calls.filter((c) => c.method === 'order').map((c) => c.args)).toEqual([
      ['last_message_at', { ascending: false }],
      ['phone_e164', { ascending: true }],
    ]);
    expect(calls.find((c) => c.method === 'range')?.args).toEqual([10, 19]);
  });

  it('unread first: unread_count desc, then newest; the status filter is one .eq', async () => {
    const { db, calls } = fakeDb({ [V]: [{ data: [], count: 0 }] });
    await queriesOn(db).list({ ...page, sort: 'unread', dir: 'desc', status: 'trial_booked' });
    expect(calls.filter((c) => c.method === 'eq').map((c) => c.args)).toEqual([
      ['lead_status', 'trial_booked'],
    ]);
    expect(calls.filter((c) => c.method === 'order').map((c) => c.args)).toEqual([
      ['unread_count', { ascending: false }],
      ['last_message_at', { ascending: false }],
      ['phone_e164', { ascending: true }],
    ]);
  });

  it('by name: unnamed numbers last', async () => {
    const { db, calls } = fakeDb({ [V]: [{ data: [], count: 0 }] });
    await queriesOn(db).list({ ...page, sort: 'name' });
    expect(calls.find((c) => c.method === 'order')?.args).toEqual(['display_name', { ascending: true, nullsFirst: false }]);
  });
});

describe('teacherListFilter', () => {
  const phones = ['+966501234567'];

  it('drops the admin unread order and the lead status (a teacher sees neither)', () => {
    expect(teacherListFilter({ page: 1, pageSize: 25, unread: true, sort: 'unread', dir: 'desc', status: 'new' }, phones)).toEqual({
      page: 1,
      pageSize: 25,
      unread: false,
      phones,
    });
  });

  it('keeps search and the name order', () => {
    expect(teacherListFilter({ page: 1, pageSize: 25, search: 'هبة', sort: 'name', dir: 'desc' }, phones)).toEqual({
      page: 1,
      pageSize: 25,
      search: 'هبة',
      unread: false,
      phones,
      sort: 'name',
      dir: 'desc',
    });
  });
});

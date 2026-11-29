import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { threadQuery } from '@/features/messaging/inbox/api/thread-query';
import { CHAT_LISTS_KEY } from './api';
import { patchThreadLists } from './member-cache';

const PHONE = '+966501234567';
const PAY = { id: 'pay', name: 'بانتظار الدفع' };
const TRIAL = { id: 'trial', name: 'تجريبي' };
const key: readonly unknown[] = threadQuery(PHONE).queryKey;

function seeded(lists: unknown) {
  const client = new QueryClient();
  client.setQueryData(
    CHAT_LISTS_KEY,
    [PAY, TRIAL].map((l) => ({ ...l, count: 0 })),
  );
  const page = (extra: object) => ({ messages: [], has_more: false, ...extra });
  client.setQueryData(key, { pageParams: ['', 'x'], pages: [page({ lists }), page({})] });
  const listsAt = (i: number) =>
    client.getQueryData<{ pages: { lists?: unknown }[] }>(key)?.pages[i]?.lists;
  return { client, listsAt };
}

describe('patchThreadLists: a saved toggle shows in the open chat at once', () => {
  it('in adds the list (with its name), out removes it; older pages untouched', () => {
    const { client, listsAt } = seeded([PAY]);
    patchThreadLists(client, { id: TRIAL.id, phone: PHONE, member: true });
    expect(listsAt(0)).toEqual([PAY, TRIAL]);
    patchThreadLists(client, { id: PAY.id, phone: PHONE, member: false });
    expect(listsAt(0)).toEqual([TRIAL]);
    expect(listsAt(1)).toBeUndefined();
  });

  it('a chat without lists (teacher view) or not cached stays as it is', () => {
    const { client, listsAt } = seeded(undefined);
    patchThreadLists(client, { id: TRIAL.id, phone: PHONE, member: true });
    expect(listsAt(0)).toBeUndefined();
    patchThreadLists(client, { id: TRIAL.id, phone: '+966500000000', member: true });
    expect(client.getQueryData(threadQuery('+966500000000').queryKey)).toBeUndefined();
  });
});

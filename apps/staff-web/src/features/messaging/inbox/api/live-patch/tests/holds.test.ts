import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { listHolds } from '@/features/messaging/inbox/api/live-patch/live-patch';
import { live, PHONE, thread } from '@/features/messaging/inbox/api/patch-fixtures';

// A quiet tick re-reads no list when every cached list showing the chat has the ticked row as
// its last message (live.ts → createInboxLive's `holds`).

function client(...lists: ReturnType<typeof thread>[][]) {
  const c = new QueryClient();
  lists.forEach((items, i) => c.setQueryData(['threads', 'list', `k${i}`], { items }));
  return c;
}

describe('listHolds', () => {
  it('true when every cached list showing the chat has the row as its last message', () => {
    const c = client([thread('b', 'sent')], [thread('b', 'sent')]);
    expect(listHolds(c, PHONE, [live('b', 'delivered')])).toBe(true);
  });

  it('false for an older row, a stale list, or a chat no cached list shows', () => {
    expect(listHolds(client([thread('b', 'sent')]), PHONE, [live('a', 'delivered')])).toBe(false);
    const stale = client([thread('b', 'sent')], [thread('a', 'sent')]);
    expect(listHolds(stale, PHONE, [live('b', 'delivered')])).toBe(false);
    expect(listHolds(client(), PHONE, [live('b', 'delivered')])).toBe(false);
  });
});

it('false while a list read is in flight: its answer may predate the tick', async () => {
  const c = client([thread('b', 'sent')]);
  let answer: (v: unknown) => void = () => undefined;
  const read = c.query({
    queryKey: ['threads', 'list', 'k0'],
    queryFn: () => new Promise((resolve) => (answer = resolve)),
    staleTime: 0,
  });
  expect(listHolds(c, PHONE, [live('b', 'delivered')])).toBe(false);
  answer({ items: [thread('b', 'sent')] });
  await read;
  expect(listHolds(c, PHONE, [live('b', 'delivered')])).toBe(true);
});

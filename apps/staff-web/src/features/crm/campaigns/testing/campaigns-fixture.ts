import { aBroadcast } from '@ab/shared/testing';
import type { BroadcastList, BroadcastRow } from '@ab/shared';

// Tests only: campaigns as the list route answers them.

const AT = '2027-01-02T08:00:00.000Z';

export const aRow = (n: number, over: Partial<BroadcastRow> = {}): BroadcastRow => ({
  ...aBroadcast().build(),
  id: `b7600000-0000-4000-8000-00000000000${n}`,
  name: `حملة ${n}`,
  ...over,
});

export const aList = (items: BroadcastRow[], over: Partial<BroadcastList> = {}): BroadcastList => ({
  items,
  next_cursor: null,
  today: { rows: 12, cap: 250, room: 180 },
  server_now: AT,
  ...over,
});

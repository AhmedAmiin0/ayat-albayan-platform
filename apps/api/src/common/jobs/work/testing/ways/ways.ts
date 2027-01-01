import { TableDelivery } from '@/common/jobs/work/table';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';
import { handedOn } from './handed-on';
import type { Way } from './ways.types';

// Test helper (not a test): every way a process gets its work, for the tests of a kind of work.

const overTickets =
  (fills: boolean): Way['make'] =>
  ({ store, now = () => new Date() }) =>
    handedOn({ store, now, fills, tickets: new FakeTicketStore() });

export const WAYS: readonly Way[] = [
  { name: 'table', role: 'all', asks: 0, make: (deps) => new TableDelivery(deps) },
  { name: 'bullmq', role: 'all', asks: 1, make: overTickets(true) },
  { name: 'table, a taker', role: 'taker', asks: 0, make: (deps) => new TableDelivery(deps) },
  { name: 'bullmq, a taker', role: 'taker', asks: 1, make: overTickets(false) },
];

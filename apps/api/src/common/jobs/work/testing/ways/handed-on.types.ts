import type { WorkStore } from '@/common/jobs/work/work.types';
import type { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';

export interface HandedOnOptions {
  store: WorkStore;
  tickets: FakeTicketStore;
  fills: boolean;
  now: () => Date;
}

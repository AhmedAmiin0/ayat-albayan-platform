import { handedOn } from '@/common/jobs/work/testing/ways';
import { tableHarness } from '@/common/jobs/work/testing/table-harness';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';
import type { WorkHarnessFactory } from '@/common/jobs/work/testing/work-delivery.contract.types';
import { workLanesContract } from '@/common/jobs/work/testing/work-lanes.contract';
import { workRestsContract } from '@/common/jobs/work/testing/work-rests.contract';
import { workTriesContract } from '@/common/jobs/work/testing/work-tries.contract';

// The same contracts as the table's, in every run: contract.valkey.test.ts needs a real store.

const WAYS = { 'the worker': true, 'a taker process': false };

for (const [name, fills] of Object.entries(WAYS)) {
  const make: WorkHarnessFactory = () => {
    const table = tableHarness();
    const tickets = new FakeTicketStore();
    const now = () => new Date(table.nowMs());
    return { ...table, process: () => handedOn({ store: table.store, tickets, fills, now }) };
  };
  workTriesContract(`bullmq, ${name}`, make);
  workLanesContract(`bullmq, ${name}`, make);
  workRestsContract(`bullmq, ${name}`, make);
}

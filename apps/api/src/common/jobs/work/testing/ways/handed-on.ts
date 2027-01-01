import { BullmqDelivery } from '@/common/jobs/work/bullmq';
import type { Ticket } from '@/common/jobs/work/bullmq/ticket-store.port';
import { ticketsOf } from '@/common/jobs/work/bullmq/tickets';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import type { HandedOnOptions } from './handed-on.types';
import { FakeTicketStore } from '@/common/jobs/work/testing/ticket-store.fake';

// Test helper (not a test): a process that gets its work as tickets from a store in memory. Its
// look lasts until the work is over, as the contracts mean it.

const MOST = 500;

/** `fills: false` is a taker process: what is due is offered by the worker beside it. */
export function handedOn({ store, tickets, fills, now }: HandedOnOptions): WorkDelivery {
  const random = () => 0.5;
  const inner = new BullmqDelivery({ store, tickets, fills, now, random });
  let kinds: string[] = [];
  const offerElsewhere = async (): Promise<readonly Ticket[]> =>
    fills || kinds.length === 0 ? [] : ticketsOf(await store.due({ kinds, limit: MOST }), kinds);
  const round = async (): Promise<void> => {
    await inner.look('paper');
    tickets.put(await offerElsewhere());
    await tickets.handOn().catch(() => undefined);
  };
  return {
    start: (takers: readonly WorkTaker[]) => {
      kinds = takers.map((t) => t.spec.kind);
      inner.start(takers);
    },
    stop: (withinMs) => inner.stop(withinMs),
    /** The last round is the next poll: it tells the takers that the lane is empty. */
    look: async (lane) => {
      await round();
      await round();
      await inner.look(lane);
    },
  };
}

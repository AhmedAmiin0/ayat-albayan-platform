import type { PacedQueue, PaceLane, PaceOptions } from './wire.types';
import { createBudget } from './pace-budget';

interface Waiting {
  packet: Uint8Array;
  sent: () => void;
  failed: (error: unknown) => void;
}

/** Sends at the channel's pace; within a lane, in the order given. */
export function createPacedQueue({ send, clock }: PaceOptions): PacedQueue {
  const lanes: Record<PaceLane, Waiting[]> = { live: [], bulk: [] };
  const budget = createBudget(clock.now);
  let cancel: (() => void) | null = null;
  let closed = false;

  const nextLane = (): Waiting[] => (lanes.live.length > 0 ? lanes.live : lanes.bulk);

  const pump = () => {
    cancel?.();
    cancel = null;
    for (let [next] = nextLane(); next; [next] = nextLane()) {
      const wait = budget.waitFor(next.packet.length);
      if (wait > 0) {
        cancel = clock.later(pump, wait);
        return;
      }
      nextLane().shift();
      budget.spend(next.packet.length);
      send(next.packet).then(next.sent, next.failed);
    }
  };

  const enqueue = (packet: Uint8Array, lane: PaceLane): Promise<void> =>
    new Promise((sent, failed) => void lanes[lane].push({ packet, sent, failed }));

  return {
    push: async (packets, lane) => {
      if (closed) throw new Error('room_closed');
      const all = packets.map((packet) => enqueue(packet, lane));
      pump();
      await Promise.all(all);
    },
    stop: () => {
      closed = true;
      cancel?.();
      const waiting = [...lanes.live.splice(0), ...lanes.bulk.splice(0)];
      waiting.forEach(({ failed }) => failed(new Error('room_closed')));
    },
  };
}

import type { StopOutcome } from '@/common/jobs/shutdown';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkTaker } from '@/common/jobs/work/work.types';
import type { TicketCounts } from './settled-delivery.types';

// Test helper (not a test): a delivery whose look only offers tickets, seen as one whose look lasts
// until the work is over, as the contracts mean it.

/** A ticket nobody took for so long waits for a process that rests. */
const LEFT_MS = 300;

export class SettledDelivery implements WorkDelivery {
  private running = false;

  constructor(
    private readonly inner: WorkDelivery,
    private readonly tickets: () => Promise<TicketCounts>,
  ) {}

  start(takers: readonly WorkTaker[]): void {
    this.running = true;
    this.inner.start(takers);
  }

  stop(withinMs: number): Promise<StopOutcome> {
    this.running = false;
    return this.inner.stop(withinMs);
  }

  /** The second look is the next poll: it sees what became due and tells the takers it is empty. */
  async look(lane: WorkLane): Promise<void> {
    for (let round = 1; round <= 2; round += 1) {
      await this.inner.look(lane);
      await this.settled();
    }
  }

  private async settled(): Promise<void> {
    let last: TicketCounts = { waiting: 0, inHand: 0 };
    let since = Date.now();
    while (this.running && Date.now() - since < LEFT_MS) {
      const now = await this.tickets();
      if (now.waiting + now.inHand === 0) return;
      if (now.inHand > 0 || now.waiting !== last.waiting) since = Date.now();
      last = now;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  }
}

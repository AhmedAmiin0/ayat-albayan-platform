import type { StopOutcome } from '@/common/jobs/shutdown';
import type { WorkDelivery } from '@/common/jobs/work/work-delivery.port';
import type { WorkLane } from '@/common/jobs/work/work.schemas';
import type { WorkTaker } from '@/common/jobs/work/work.types';

// Test helper (not a test): a delivery whose look only offers tickets, seen as one whose look lasts
// until the work is over, as the contracts mean it.

export class SettledDelivery implements WorkDelivery {
  private running = false;

  constructor(
    private readonly inner: WorkDelivery,
    /** Tickets that wait or are in hand. */
    private readonly open: () => Promise<number>,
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
    while (this.running && (await this.open()) > 0)
      await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

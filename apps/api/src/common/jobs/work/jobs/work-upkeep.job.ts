import { Inject, Injectable, Logger } from '@nestjs/common';
import { TickerJob } from '@/common/jobs/shutdown';
import { Ticker } from '@/common/jobs/ticker';
import { WorkRepo } from '@/common/jobs/work/repo';
import { WorkTakers } from '@/common/jobs/work/takers';
import type { WorkHealth } from '@/common/jobs/work/work.schemas';
import type { WorkTaker, WorkUpkeep } from '@/common/jobs/work/work.types';
import { loadEnv } from '@/config/env/env';
import { BackgroundJob } from '@/config/role/background-job';

const MINUTE = 60_000;
// poll: a report without an item and a kind that nobody takes make no event.
const TIMING = { firstMs: 2 * MINUTE, everyMs: 10 * MINUTE };
/**
 * An item that may run and is still there after this long: nothing takes this kind any more. The
 * heartbeat goes stale half an hour after the last good pass, so the admins hear of it in an hour.
 */
const TOO_LONG_MS = 30 * MINUTE;

const waitsTooLong = ({ oldest_due_at: since }: WorkHealth, now: Date): boolean =>
  since !== null && now.getTime() - Date.parse(since) >= TOO_LONG_MS;

/**
 * Keeps work_items small and complete, and watches it: with a kind that is stuck the pass
 * fails, so its heartbeat goes stale and the admins get the bell of a stopped job.
 */
@BackgroundJob({ name: 'work-upkeep' })
@Injectable()
export class WorkUpkeepJob extends TickerJob {
  private readonly log = new Logger(WorkUpkeepJob.name);
  protected readonly ticker = new Ticker({
    name: WorkUpkeepJob.name,
    ...TIMING,
    run: () => this.runOnce(),
  });

  constructor(
    @Inject(WorkRepo) private readonly repo: WorkUpkeep,
    @Inject(WorkTakers) private readonly takers: WorkTakers,
  ) {
    super();
  }

  async runOnce(now = new Date()): Promise<void> {
    const off = loadEnv().WORK_OFF;
    const missing = this.takers.open(off).map((t) => this.askMissing(t));
    const steps = [this.clean(), this.watch(off, now), ...missing];
    const failed = (await Promise.allSettled(steps)).filter((s) => s.status === 'rejected');
    if (failed.length > 0) throw new Error(failed.map((f) => String(f.reason)).join('; '));
  }

  private async clean(): Promise<void> {
    const { late } = await this.repo.clean();
    if (late > 0) this.log.warn(`${String(late)} items ended: nobody could take them in time`);
  }

  private async askMissing(taker: WorkTaker): Promise<void> {
    const asked = (await taker.askMissing?.()) ?? 0;
    if (asked > 0) this.log.warn(`${taker.spec.kind}: ${String(asked)} waited without an item`);
  }

  /** Every kind that has rows, also one without a taker here: only a closed one waits by intent. */
  private async watch(off: readonly string[], now: Date): Promise<void> {
    const stuck = (await this.repo.health()).filter(
      (h) => !off.includes(h.kind) && waitsTooLong(h, now),
    );
    if (stuck.length === 0) return;
    throw new Error(`waits too long: ${stuck.map((h) => h.kind).join(', ')}`);
  }
}

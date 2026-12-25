import { Logger } from '@nestjs/common';
import { AT_ONCE } from '@/common/jobs/work/lanes';
import { restMs, runTurn, stillRests, WorkStopped } from '@/common/jobs/work/turn';
import type { WorkItem } from '@/common/jobs/work/work.schemas';
import type { WorkClaim, WorkFinish, WorkTaker } from '@/common/jobs/work/work.types';
import { Ticker } from '@/common/jobs/ticker';
import type { LaneOptions } from './table.types';

// poll: this ticker is the delivery itself; the partial due index keeps an empty look to one index
// probe. First look late: every API test boots AppModule.
const TIMING = { firstMs: 30_000, everyMs: 5_000, intervalFrom: 'first' } as const;
/** Past a turn's limit, so an item in hand never becomes anybody's while its taker still runs. */
const HOLD_SLACK_MS = 10_000;
/** The item was not tried, so whoever refused before may refuse still. */
const SAYS_NOTHING = new Set<WorkFinish['state']>(['planned', 'returned']);

/** One lane of the table delivery: look → claim → turn → finish, until nothing is due. */
export class TableLane {
  private readonly log = new Logger(TableLane.name);
  private readonly ticker: Ticker;
  private readonly takers: ReadonlyMap<string, WorkTaker>;
  private readonly cut = new AbortController();
  private refusals = 0;
  private restUntil = 0;
  /** Something was taken since the lane was last empty. */
  private warm = false;

  constructor(private readonly opts: LaneOptions) {
    this.takers = new Map(opts.takers.map((t) => [t.spec.kind, t]));
    const run = () => this.pass();
    this.ticker = new Ticker({ name: `WorkJob:${opts.lane}`, ...TIMING, run });
  }

  start(): void {
    this.ticker.start();
  }

  look(): Promise<void> {
    return this.ticker.kick();
  }

  /** The item in hand may end within `graceMs`; then it is given back. No empty look follows. */
  async stop(graceMs: number): Promise<void> {
    const timer = setTimeout(() => this.cut.abort(new WorkStopped()), graceMs);
    await this.ticker.stop();
    clearTimeout(timer);
    await this.emptied();
  }

  /** One claim. When it found something the ticker runs once more, so each round is a heartbeat. */
  private async pass(): Promise<void> {
    const items = await this.claim();
    if (items.length === 0) return this.emptied();
    this.warm = true;
    await Promise.all(items.map((item) => this.work(item)));
    void this.ticker.kick();
  }

  private claim(): Promise<WorkItem[]> {
    if (stillRests(this.restUntil, this.opts.now())) return Promise.resolve([]);
    const atOnce = AT_ONCE[this.opts.lane];
    const limits = this.opts.takers.map((t) => t.spec.limitMs);
    const claim: WorkClaim = {
      lane: this.opts.lane,
      kinds: [...this.takers.keys()],
      atOnce,
      take: atOnce,
      holdMs: Math.max(...limits) + HOLD_SLACK_MS,
    };
    return this.opts.store.claim(claim);
  }

  private async work(item: WorkItem): Promise<void> {
    const taker = this.takers.get(item.kind);
    if (!taker) return;
    const { now, random, store } = this.opts;
    const rest = restMs(this.refusals + 1);
    const stopping = this.cut.signal;
    const finish = await runTurn({ taker, item, stopping, restMs: rest, now, random });
    this.note(finish);
    if (await store.finish(item, finish)) return;
    this.log.warn(
      `${item.kind} item ${String(item.id)}: its hold was over, ${finish.state} not kept`,
    );
  }

  /** A refusal rests the whole lane: what refused one item refuses the next one too. */
  private note(finish: WorkFinish): void {
    if (SAYS_NOTHING.has(finish.state)) return;
    const refused = finish.state === 'later';
    this.refusals = refused ? this.refusals + 1 : 0;
    this.restUntil = refused ? this.opts.now().getTime() + finish.wait_ms : 0;
  }

  private async emptied(): Promise<void> {
    if (!this.warm) return;
    this.warm = false;
    await Promise.all(this.opts.takers.map(async (t) => t.idle?.()));
  }
}

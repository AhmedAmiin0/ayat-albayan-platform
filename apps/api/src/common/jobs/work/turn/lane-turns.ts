import { Logger } from '@nestjs/common';
import { AT_ONCE } from '@/common/jobs/work/lanes';
import type { WorkItem } from '@/common/jobs/work/work.schemas';
import type { WorkFinish, WorkTaker } from '@/common/jobs/work/work.types';
import type { LaneTurnsOptions } from './lane-turns.types';
import { restMs, stillRests } from './verdict';
import { WorkStopped } from './work-stopped';
import { runTurn } from './work-turn';

/** Past a turn's limit, so an item in hand never becomes anybody's while its taker still runs. */
const HOLD_SLACK_MS = 10_000;
/** The item was not tried, so whoever refused before may refuse still. */
const SAYS_NOTHING = new Set<WorkFinish['state']>(['planned', 'returned']);

/** One lane in one process, whatever delivers its items: claim → turn → finish, and its rests. */
export class LaneTurns {
  private readonly log = new Logger('WorkJob');
  private readonly takers: ReadonlyMap<string, WorkTaker>;
  private readonly stopping = new AbortController();
  private refusals = 0;
  private restUntil = 0;
  private inHand = 0;
  /** Something was taken since the lane was last empty. */
  private warm = false;

  constructor(private readonly opts: LaneTurnsOptions) {
    this.takers = new Map(opts.takers.map((t) => [t.spec.kind, t]));
  }

  /** The open kinds, the most important first. */
  get kinds(): readonly string[] {
    return [...this.takers.keys()];
  }

  /** After a refusal nobody is asked for a while: what refused one item refuses the next one. */
  get resting(): boolean {
    return stillRests(this.restUntil, this.opts.now());
  }

  /** Takes what is due, or only `item`, and works it to its end; false: there was nothing. */
  async take(item?: number): Promise<boolean> {
    const items = await this.claim(item);
    if (items.length === 0) return false;
    this.warm = true;
    await Promise.all(items.map((it) => this.work(it)));
    return true;
  }

  /** Nothing is due: the takers let go of what their turns shared, once. */
  async emptied(): Promise<void> {
    if (!this.warm || this.inHand > 0) return;
    this.warm = false;
    await Promise.all(this.opts.takers.map(async (t) => t.idle?.()));
  }

  /** What is in hand ends now and is given back, no try used. */
  cut(): void {
    this.stopping.abort(new WorkStopped());
  }

  private claim(item?: number): Promise<WorkItem[]> {
    if (this.resting) return Promise.resolve([]);
    const { lane, takers, store } = this.opts;
    const atOnce = AT_ONCE[lane];
    const holdMs = Math.max(...takers.map((t) => t.spec.limitMs)) + HOLD_SLACK_MS;
    return store.claim({ lane, kinds: this.kinds, atOnce, take: atOnce, holdMs, item });
  }

  private async work(item: WorkItem): Promise<void> {
    const taker = this.takers.get(item.kind);
    if (!taker) return;
    this.inHand += 1;
    try {
      await this.turn(taker, item);
    } finally {
      this.inHand -= 1;
    }
  }

  private async turn(taker: WorkTaker, item: WorkItem): Promise<void> {
    const { now, random, store } = this.opts;
    const rest = restMs(this.refusals + 1);
    const stopping = this.stopping.signal;
    const finish = await runTurn({ taker, item, stopping, restMs: rest, now, random });
    this.note(finish);
    if (await store.finish(item, finish)) return;
    this.log.warn(
      `${item.kind} item ${String(item.id)}: its hold was over, ${finish.state} not kept`,
    );
  }

  private note(finish: WorkFinish): void {
    if (SAYS_NOTHING.has(finish.state)) return;
    const refused = finish.state === 'later';
    this.refusals = refused ? this.refusals + 1 : 0;
    this.restUntil = refused ? this.opts.now().getTime() + finish.wait_ms : 0;
  }
}

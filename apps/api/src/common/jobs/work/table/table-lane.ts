import { Ticker } from '@/common/jobs/ticker';
import { LaneTurns, type LaneTurnsOptions } from '@/common/jobs/work/turn';

// poll: this ticker is the delivery itself; the partial due index keeps an empty look to one index
// probe. First look late: every API test boots AppModule.
const TIMING = { firstMs: 30_000, everyMs: 5_000, intervalFrom: 'first' } as const;

/** One lane of the table delivery: look → claim → turn → finish, until nothing is due. */
export class TableLane {
  private readonly turns: LaneTurns;
  private readonly ticker: Ticker;

  constructor(opts: LaneTurnsOptions) {
    this.turns = new LaneTurns(opts);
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
    const timer = setTimeout(() => this.turns.cut(), graceMs);
    await this.ticker.stop();
    clearTimeout(timer);
    await this.turns.emptied();
  }

  /** One claim. When it found something the ticker runs once more, so each round is a heartbeat. */
  private async pass(): Promise<void> {
    if (await this.turns.take()) void this.ticker.kick();
    else await this.turns.emptied();
  }
}
